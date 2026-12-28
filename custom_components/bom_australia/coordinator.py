"""Data update coordinators for the Bureau of Meteorology integration."""

from __future__ import annotations

import asyncio
from collections import Counter, defaultdict
import contextlib
from dataclasses import dataclass, replace
from datetime import date, datetime, timedelta, timezone
import logging
import time
from typing import TYPE_CHECKING, Any, Protocol, override

from bom_weather_api import (
    BomClient,
    BomError,
    BomNotFoundError,
    BomRateLimitError,
    BomResponseError,
    Coordinate,
    DailyForecast,
    DailyForecastDay,
    ForecastLocation,
    HourlyForecast,
    Observation,
    WarningDetails,
    WeatherWarning,
)
from open_meteo import (
    DailyParameters,
    HourlyParameters as Hourly,
    OpenMeteo,
    OpenMeteoError,
    OpenMeteoRateLimitError,
)

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import CALLBACK_TYPE, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import (
    TimestampDataUpdateCoordinator,
    UpdateFailed,
)
from homeassistant.util import dt as dt_util

from .const import (
    CONF_LOCATION_AAC,
    CONF_LOCATION_NAME,
    CONF_LOCATION_STATE,
    CONF_STATION_ID,
    CONF_STATION_NAME,
    CONF_TIMEZONE,
    DAILY_EXTRAS_CACHE_TTL,
    DOMAIN,
    FORECAST_INTERVAL,
    ISSUE_STATION_UNAVAILABLE,
    OBSERVATION_INTERVAL,
    OPEN_METEO_FORECAST_DAYS,
    OPEN_METEO_INTERVAL,
    OPEN_METEO_MODEL,
    WARNING_DETAIL_FAILURE_COOLDOWN,
    WARNING_DETAIL_MAX_COOLDOWN,
    WARNINGS_INTERVAL,
)

if TYPE_CHECKING:
    from collections.abc import Callable

    from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

type BomConfigEntry = ConfigEntry[BomRuntimeData]


def location_from_entry(entry: ConfigEntry) -> ForecastLocation:
    """Rebuild the forecast location stored in a config entry."""
    data = entry.data
    return ForecastLocation(
        aac=data[CONF_LOCATION_AAC],
        name=data[CONF_LOCATION_NAME],
        state=data[CONF_LOCATION_STATE],
        coordinate=Coordinate(
            latitude=data[CONF_LATITUDE], longitude=data[CONF_LONGITUDE]
        ),
        timezone=data.get(CONF_TIMEZONE),
    )


@dataclass(slots=True)
class BomRuntimeData:
    """Runtime data stored on the config entry."""

    client: BomClient
    location: ForecastLocation
    observation: BomObservationCoordinator
    daily: BomDailyForecastCoordinator
    hourly: BomHourlyForecastCoordinator
    warnings: BomWarningsCoordinator
    open_meteo: OpenMeteoCoordinator | None = None
    hourly_source: HourlySourceCoordinator | None = None


def is_fresh(coordinator: TimestampDataUpdateCoordinator[Any]) -> bool:
    """Return whether a coordinator has recent, successful data.

    Data stays usable for two update intervals, so a poll that is a little late
    does not make it disappear.
    """
    last = coordinator.last_update_success_time
    interval = coordinator.update_interval or timedelta(0)
    return (
        coordinator.last_update_success
        and coordinator.data is not None
        and last is not None
        and dt_util.utcnow() - last < 2 * interval
    )


# How long a request waits for a source's fetch that is already running.
ATTEMPT_WAIT = 60

# Cap parallel warning detail requests during severe weather outbreaks.
MAX_CONCURRENT_WARNING_FETCHES = 5


def station_unavailable_issue_id(entry_id: str) -> str:
    """Return the repair issue identifier for an unavailable station."""
    return f"{ISSUE_STATION_UNAVAILABLE}_{entry_id}"


class AttemptTrackingCoordinator[DataT](TimestampDataUpdateCoordinator[DataT]):
    """Coordinator that records update attempts, not only successes.

    A source refreshed on demand needs its last attempt, so a failing source is
    not asked again within its interval or before an honoured Retry-After, and
    a request can wait for a fetch that is already running instead of
    starting another or deciding before it finishes.
    """

    last_attempt_time: datetime | None = None
    retry_until: datetime | None = None
    _attempt_done: asyncio.Event | None = None

    def _note_attempt(self) -> None:
        self.last_attempt_time = dt_util.utcnow()
        self.retry_until = None
        # Never leave anyone waiting on an earlier attempt's event.
        self._signal_attempt_done()
        self._attempt_done = asyncio.Event()

    def _signal_attempt_done(self) -> None:
        if self._attempt_done is not None:
            self._attempt_done.set()

    async def _async_attempt_update(self) -> DataT:
        """Fetch the data; called by _async_update_data."""
        raise NotImplementedError

    @override
    async def _async_update_data(self) -> DataT:
        self._note_attempt()
        try:
            return await self._async_attempt_update()
        except asyncio.CancelledError:
            # Home Assistant does not call _async_refresh_finished for a
            # cancelled update: release waiters here.
            self._signal_attempt_done()
            raise

    def _note_retry_after(self, retry_after: float | None) -> None:
        if retry_after:
            self.retry_until = dt_util.utcnow() + timedelta(seconds=retry_after)

    @callback
    @override
    def _async_refresh_finished(self) -> None:
        # Called once the result (data or failure) has been stored.
        super()._async_refresh_finished()
        self._signal_attempt_done()

    async def async_wait_for_attempt(self) -> None:
        """Wait for an update that is already running to finish."""
        if (done := self._attempt_done) is None or done.is_set():
            return
        with contextlib.suppress(TimeoutError):
            async with asyncio.timeout(ATTEMPT_WAIT):
                await done.wait()


def is_due(coordinator: AttemptTrackingCoordinator[Any], interval: timedelta) -> bool:
    """Return whether a source may be refreshed on demand now."""
    now = dt_util.utcnow()
    if coordinator.retry_until is not None and now < coordinator.retry_until:
        return False
    last = coordinator.last_attempt_time
    return last is None or now - last >= interval


class BomCoordinator[DataT](AttemptTrackingCoordinator[DataT]):
    """Base coordinator that maps library errors to translated failures."""

    config_entry: BomConfigEntry
    translation_key: str

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        client: BomClient,
        location: ForecastLocation,
        update_interval: timedelta,
        *,
        always_update: bool = True,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(
            hass,
            _LOGGER,
            config_entry=config_entry,
            name=f"{DOMAIN} {self.translation_key} {location.name}",
            update_interval=update_interval,
            always_update=always_update,
        )
        self.client = client
        self.location = location

    async def _fetch(self) -> DataT:
        """Fetch the data from BoM."""
        raise NotImplementedError

    @override
    async def _async_attempt_update(self) -> DataT:
        try:
            return await self._fetch()
        except BomRateLimitError as err:
            self._note_retry_after(err.retry_after)
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key="rate_limited",
                retry_after=err.retry_after,
            ) from err
        except BomError as err:
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key=f"{self.translation_key}_failed",
                translation_placeholders={"error": str(err)},
            ) from err


class BomObservationCoordinator(BomCoordinator[Observation]):
    """Latest observation from the selected weather station."""

    translation_key = "observation"

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        client: BomClient,
        location: ForecastLocation,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(hass, config_entry, client, location, OBSERVATION_INTERVAL)
        self.station_id: str = config_entry.data[CONF_STATION_ID]
        self.station_name: str = config_entry.data[CONF_STATION_NAME]

    @property
    def _issue_id(self) -> str:
        return station_unavailable_issue_id(self.config_entry.entry_id)

    @override
    async def _fetch(self) -> Observation:
        try:
            observation = await self.client.get_observation(
                self.location.product_state, self.station_id
            )
        except BomNotFoundError:
            # The station stopped reporting (or was decommissioned): tell the
            # user they can pick another one.
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                self._issue_id,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=ISSUE_STATION_UNAVAILABLE,
                translation_placeholders={
                    "station": self.station_name,
                    "location": self.location.name,
                },
            )
            raise
        ir.async_delete_issue(self.hass, DOMAIN, self._issue_id)
        return observation


class _TimedEntry(Protocol):
    """Cached value stamped with a monotonic capture time."""

    @property
    def cached_at(self) -> float: ...


def _prune_extras_cache[EntryT: _TimedEntry](
    cache: dict[date, EntryT],
    current_dates: set[date],
    now: float,
    ttl: float,
) -> dict[date, EntryT]:
    """Return cached entries still present in the forecast and within TTL."""
    return {
        day_date: entry
        for day_date, entry in cache.items()
        if day_date in current_dates and now - entry.cached_at < ttl
    }


@dataclass(frozen=True, slots=True)
class _CachedUv:
    """Cached UV Forecast Extras for a single local date."""

    uv_index: float | None
    uv_category: str | None
    uv_start: datetime | None
    uv_end: datetime | None
    cached_at: float


@dataclass(frozen=True, slots=True)
class _CachedAstro:
    """Cached sunrise/sunset Forecast Extras for a single local date."""

    sunrise: datetime | None
    sunset: datetime | None
    cached_at: float


@dataclass(frozen=True, slots=True)
class _CachedText:
    """Cached extended text Forecast Extra for a single local date."""

    extended_text: str
    cached_at: float


class BomDailyForecastCoordinator(BomCoordinator[DailyForecast]):
    """Daily town forecast with TTL-bounded retention of omitted Forecast Extras."""

    translation_key = "daily_forecast"

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        client: BomClient,
        location: ForecastLocation,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(
            hass,
            config_entry,
            client,
            location,
            FORECAST_INTERVAL,
            always_update=False,
        )
        self._uv_cache: dict[date, _CachedUv] = {}
        self._astro_cache: dict[date, _CachedAstro] = {}
        self._text_cache: dict[date, _CachedText] = {}

    def _merge_cached_extras(self, forecast: DailyForecast) -> DailyForecast:
        """Carry forward recently fetched Forecast Extras on transient omissions."""
        now = time.monotonic()
        ttl = DAILY_EXTRAS_CACHE_TTL.total_seconds()
        current_dates = {day.date for day in forecast.days}
        self._uv_cache = _prune_extras_cache(self._uv_cache, current_dates, now, ttl)
        self._astro_cache = _prune_extras_cache(
            self._astro_cache, current_dates, now, ttl
        )
        self._text_cache = _prune_extras_cache(
            self._text_cache, current_dates, now, ttl
        )

        merged_days: list[DailyForecastDay] = []
        changed = False
        for day in forecast.days:
            updates: dict[str, Any] = {}
            if (
                day.uv_index is not None
                or day.uv_category is not None
                or day.uv_start is not None
                or day.uv_end is not None
            ):
                self._uv_cache[day.date] = _CachedUv(
                    uv_index=day.uv_index,
                    uv_category=day.uv_category,
                    uv_start=day.uv_start,
                    uv_end=day.uv_end,
                    cached_at=now,
                )
            elif (cached_uv := self._uv_cache.get(day.date)) is not None:
                updates.update(
                    uv_index=cached_uv.uv_index,
                    uv_category=cached_uv.uv_category,
                    uv_start=cached_uv.uv_start,
                    uv_end=cached_uv.uv_end,
                )

            if day.sunrise is not None or day.sunset is not None:
                self._astro_cache[day.date] = _CachedAstro(
                    sunrise=day.sunrise,
                    sunset=day.sunset,
                    cached_at=now,
                )
            elif (cached_astro := self._astro_cache.get(day.date)) is not None:
                updates.update(
                    sunrise=cached_astro.sunrise,
                    sunset=cached_astro.sunset,
                )

            if day.extended_text is not None:
                self._text_cache[day.date] = _CachedText(
                    extended_text=day.extended_text,
                    cached_at=now,
                )
            elif (cached_text := self._text_cache.get(day.date)) is not None:
                updates["extended_text"] = cached_text.extended_text

            if updates:
                changed = True
                merged_days.append(replace(day, **updates))
            else:
                merged_days.append(day)

        if not changed:
            return forecast
        return replace(forecast, days=tuple(merged_days))

    @override
    async def _fetch(self) -> DailyForecast:
        forecast = await self.client.get_daily_forecast(self.location)
        return self._merge_cached_extras(forecast)


class BomHourlyForecastCoordinator(BomCoordinator[HourlyForecast]):
    """Hourly forecast."""

    translation_key = "hourly_forecast"

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        client: BomClient,
        location: ForecastLocation,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(hass, config_entry, client, location, FORECAST_INTERVAL)

    @override
    async def _fetch(self) -> HourlyForecast:
        return await self.client.get_hourly_forecast(self.location.coordinate)


def _details_match_revision(warning: WeatherWarning, details: WarningDetails) -> bool:
    """Return whether fetched warning details match the list item's revision."""
    return (
        warning.issued_at is None
        or details.issued_at is None
        or details.issued_at == warning.issued_at
    )


class BomWarningsCoordinator(BomCoordinator[list[WeatherWarning]]):
    """Current warnings for the location."""

    translation_key = "warnings"

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        client: BomClient,
        location: ForecastLocation,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(
            hass,
            config_entry,
            client,
            location,
            WARNINGS_INTERVAL,
            always_update=False,
        )
        self._details: dict[tuple[str, datetime | None], WarningDetails | None] = {}
        self._failed_until: dict[tuple[str, datetime | None], float] = {}

    @override
    async def _fetch(self) -> list[WeatherWarning]:
        warnings = await self.client.get_warnings(self.location.coordinate)
        # Fetch structured details only once per warning revision, with bounded
        # concurrency and per-revision failure cooldowns.
        now = time.monotonic()
        seen_missing: set[tuple[str, datetime | None]] = set()
        missing: list[WeatherWarning] = []
        for warning in warnings:
            key = (warning.id, warning.issued_at)
            if key in self._details or key in seen_missing:
                continue
            if (until := self._failed_until.get(key)) is not None and now < until:
                continue
            seen_missing.add(key)
            missing.append(warning)
        if missing:
            semaphore = asyncio.Semaphore(MAX_CONCURRENT_WARNING_FETCHES)

            async def _fetch_detail(warning_id: str) -> WarningDetails:
                async with semaphore:
                    return await self.client.get_warning(warning_id)

            results = await asyncio.gather(
                *(_fetch_detail(warning.id) for warning in missing),
                return_exceptions=True,
            )
            finished_at = time.monotonic()
            default_cooldown = WARNING_DETAIL_FAILURE_COOLDOWN.total_seconds()
            for warning, result in zip(missing, results, strict=True):
                key = (warning.id, warning.issued_at)
                if isinstance(result, WarningDetails):
                    if _details_match_revision(warning, result):
                        self._details[key] = result
                        self._failed_until.pop(key, None)
                    else:
                        _LOGGER.debug(
                            "Skipping stale warning details for %s (list=%s, detail=%s)",
                            warning.id,
                            warning.issued_at,
                            result.issued_at,
                        )
                        self._failed_until[key] = finished_at + default_cooldown
                elif isinstance(result, ValueError):
                    _LOGGER.debug(
                        "Skipping warning detail fetch for non-standard ID %r: %s",
                        warning.id,
                        result,
                    )
                    self._details[key] = None
                    self._failed_until.pop(key, None)
                elif isinstance(result, BomError):
                    cooldown = default_cooldown
                    if (
                        isinstance(result, BomResponseError)
                        and result.retry_after is not None
                    ):
                        cooldown = max(
                            cooldown,
                            min(
                                float(result.retry_after),
                                WARNING_DETAIL_MAX_COOLDOWN,
                            ),
                        )
                    _LOGGER.debug(
                        "Deferring warning detail fetch for %s for %.0fs: %s",
                        warning.id,
                        cooldown,
                        result,
                    )
                    self._failed_until[key] = finished_at + cooldown
                else:
                    raise result
        current = {(warning.id, warning.issued_at) for warning in warnings}
        self._details = {k: v for k, v in self._details.items() if k in current}
        prune_now = time.monotonic()
        self._failed_until = {
            k: until
            for k, until in self._failed_until.items()
            if k in current and until > prune_now
        }
        return [
            replace(
                warning,
                message=details.message if details is not None else None,
                details=details,
            )
            for warning in warnings
            for details in (self._details.get((warning.id, warning.issued_at)),)
        ]


@dataclass(frozen=True, slots=True, kw_only=True)
class OpenMeteoHour:
    """One hour of the Open-Meteo forecast."""

    time: datetime
    weather_code: int | None
    is_day: bool | None
    temperature: float | None
    apparent_temperature: float | None
    dew_point: float | None
    humidity: float | None
    precipitation: float | None
    precipitation_probability: int | None
    wind_speed: float | None
    wind_gust: float | None
    wind_bearing: float | None
    uv_index: float | None


@dataclass(frozen=True, slots=True, kw_only=True)
class OpenMeteoDay:
    """One day of the Open-Meteo forecast."""

    date: date
    start: datetime
    weather_code: int | None
    temp_max: float | None
    temp_min: float | None
    precipitation: float | None
    precipitation_probability: int | None
    wind_speed: float | None
    wind_gust: float | None
    wind_bearing: float | None
    uv_index: float | None


@dataclass(frozen=True, slots=True, kw_only=True)
class OpenMeteoForecast:
    """Hourly and daily forecast from Open-Meteo, in the location's timezone."""

    model: str
    hours: list[OpenMeteoHour]
    days: list[OpenMeteoDay]


HOURLY_PARAMETERS = [
    Hourly.TEMPERATURE_2M,
    Hourly.APPARENT_TEMPERATURE,
    Hourly.DEW_POINT_2M,
    Hourly.RELATIVE_HUMIDITY_2M,
    Hourly.PRECIPITATION,
    Hourly.PRECIPITATION_PROBABILITY,
    Hourly.WEATHER_CODE,
    Hourly.WIND_SPEED_10M,
    Hourly.WIND_GUSTS_10M,
    Hourly.WIND_DIRECTION_10M,
    Hourly.UV_INDEX,
    Hourly.IS_DAY,
]
DAILY_PARAMETERS = [
    DailyParameters.WEATHER_CODE,
    DailyParameters.TEMPERATURE_2M_MAX,
    DailyParameters.TEMPERATURE_2M_MIN,
    DailyParameters.PRECIPITATION_SUM,
    DailyParameters.PRECIPITATION_PROBABILITY_MAX,
    DailyParameters.WIND_SPEED_10M_MAX,
    DailyParameters.WIND_GUSTS_10M_MAX,
    DailyParameters.WIND_DIRECTION_10M_DOMINANT,
    DailyParameters.UV_INDEX_MAX,
]


FOG_CODES = frozenset({45, 48})


def _daytime_codes_by_day(hours: list[OpenMeteoHour]) -> dict[date, int]:
    """Return the most common daytime weather code for each day."""
    counts_by_day: dict[date, Counter[int]] = defaultdict(Counter)
    for hour in hours:
        if hour.is_day and hour.weather_code is not None:
            counts_by_day[hour.time.date()][hour.weather_code] += 1
    return {
        day: max(counts.items(), key=lambda item: (item[1], item[0]))[0]
        for day, counts in counts_by_day.items()
    }


def _daily_code(
    code: int | None, daytime_codes: dict[date, int], day: date
) -> int | None:
    """Return a day's weather code.

    Open-Meteo's daily code is the most severe code of any hour, so a little
    early-morning fog labels a hot, clear day as foggy. Fog days use the most
    common daytime code instead.
    """
    if code in FOG_CODES and (daytime := daytime_codes.get(day)) is not None:
        return daytime
    return code


def _at[T](values: list[T | None] | None, index: int) -> T | None:
    """Return a value from an optional Open-Meteo series."""
    if values is None or index >= len(values):
        return None
    return values[index]


class OpenMeteoCoordinator(AttemptTrackingCoordinator[OpenMeteoForecast]):
    """Optional secondary forecast from Open-Meteo (ECMWF IFS).

    Used to extend the daily forecast past BoM's seven days and to fill the
    hourly forecast when the BoM JSON API is unavailable. It never makes the
    integration fail: errors only leave this coordinator without data.
    """

    config_entry: BomConfigEntry

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        location: ForecastLocation,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(
            hass,
            _LOGGER,
            config_entry=config_entry,
            name=f"{DOMAIN} open_meteo {location.name}",
            update_interval=OPEN_METEO_INTERVAL,
        )
        self.location = location
        self.client = OpenMeteo(session=async_get_clientsession(hass))

    @override
    async def _async_attempt_update(self) -> OpenMeteoForecast:
        coordinate = self.location.coordinate
        try:
            forecast = await self.client.forecast(
                latitude=coordinate.latitude,
                longitude=coordinate.longitude,
                timezone=self.location.timezone or "auto",
                models=[OPEN_METEO_MODEL],
                hourly=HOURLY_PARAMETERS,
                daily=DAILY_PARAMETERS,
                forecast_days=OPEN_METEO_FORECAST_DAYS,
            )
        except OpenMeteoRateLimitError as err:
            self._note_retry_after(err.retry_after)
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key="open_meteo_rate_limited",
                retry_after=err.retry_after,
            ) from err
        except OpenMeteoError as err:
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key="open_meteo_failed",
                translation_placeholders={"error": str(err)},
            ) from err

        # Open-Meteo returns times without an offset. They are UTC shifted by
        # the response's utc_offset_seconds, one fixed offset for the whole
        # response even across a daylight saving change, so they are read with
        # that offset and then converted to the location's timezone.
        offset = timezone(timedelta(seconds=forecast.utc_offset_seconds))
        tz = await dt_util.async_get_time_zone(forecast.timezone)
        if tz is None:
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key="open_meteo_failed",
                translation_placeholders={
                    "error": f"unknown timezone {forecast.timezone}"
                },
            )
        hours: list[OpenMeteoHour] = []
        if (hourly := forecast.hourly) is not None:
            hours = [
                OpenMeteoHour(
                    time=time.replace(tzinfo=offset).astimezone(tz),
                    weather_code=_at(hourly.weather_code, i),
                    is_day=_at(hourly.is_day, i),
                    temperature=_at(hourly.temperature_2m, i),
                    apparent_temperature=_at(hourly.apparent_temperature, i),
                    dew_point=_at(hourly.dew_point_2m, i),
                    humidity=_at(hourly.relative_humidity_2m, i),
                    precipitation=_at(hourly.precipitation, i),
                    precipitation_probability=_at(hourly.precipitation_probability, i),
                    wind_speed=_at(hourly.wind_speed_10m, i),
                    wind_gust=_at(hourly.wind_gusts_10m, i),
                    wind_bearing=_at(hourly.wind_direction_10m, i),
                    uv_index=_at(hourly.uv_index, i),
                )
                for i, time in enumerate(hourly.time)
            ]
        days: list[OpenMeteoDay] = []
        if (daily := forecast.daily) is not None:
            daytime_codes = _daytime_codes_by_day(hours)
            days = [
                OpenMeteoDay(
                    date=day,
                    start=datetime.combine(day, datetime.min.time(), tz),
                    weather_code=_daily_code(
                        _at(daily.weather_code, i), daytime_codes, day
                    ),
                    temp_max=_at(daily.temperature_2m_max, i),
                    temp_min=_at(daily.temperature_2m_min, i),
                    precipitation=_at(daily.precipitation_sum, i),
                    precipitation_probability=_at(
                        daily.precipitation_probability_max, i
                    ),
                    wind_speed=_at(daily.wind_speed_10m_max, i),
                    wind_gust=_at(daily.wind_gusts_10m_max, i),
                    wind_bearing=_at(daily.wind_direction_10m_dominant, i),
                    uv_index=_at(daily.uv_index_max, i),
                )
                for i, day in enumerate(daily.time)
                # The model's last day can be empty (IFS runs 15 days).
                if _at(daily.temperature_2m_max, i) is not None
            ]
        return OpenMeteoForecast(model=OPEN_METEO_MODEL, hours=hours, days=days)


@dataclass(frozen=True, slots=True)
class HourlySource:
    """The hourly forecast to show: BoM's, or Open-Meteo's when BoM has none."""

    bom: HourlyForecast | None = None
    open_meteo: list[OpenMeteoHour] | None = None


class HourlySourceCoordinator(TimestampDataUpdateCoordinator[HourlySource]):
    """Chooses the hourly forecast source when Open-Meteo is enabled.

    The weather entity uses this as its hourly coordinator, so Home Assistant's
    on-demand refresh and expiry checks apply to the fallback as well. It does
    no I/O itself: an update refreshes whichever source is due, through the
    sources' debounced refresh requests, and picks BoM's forecast when it is
    fresh, otherwise Open-Meteo's. While it has listeners it passes on updates
    of either source; without listeners it does not keep the sources polling.
    """

    config_entry: BomConfigEntry

    def __init__(
        self,
        hass: HomeAssistant,
        config_entry: BomConfigEntry,
        bom: BomHourlyForecastCoordinator,
        open_meteo: OpenMeteoCoordinator,
    ) -> None:
        """Initialise the coordinator."""
        super().__init__(
            hass,
            _LOGGER,
            config_entry=config_entry,
            name=f"{DOMAIN} hourly_source {bom.location.name}",
            update_interval=FORECAST_INTERVAL,
        )
        self.bom = bom
        self.open_meteo = open_meteo
        self._unsub_sources: list[CALLBACK_TYPE] = []
        self._refresh_sources_lock = asyncio.Lock()

    def current(self) -> HourlySource | None:
        """Return the hourly forecast to show now, judged on the sources' age.

        Checked on every read, so cached data never outlives its source.
        """
        if is_fresh(self.bom):
            return HourlySource(bom=self.bom.data)
        if is_fresh(self.open_meteo):
            return HourlySource(open_meteo=self.open_meteo.data.hours)
        return None

    @override
    async def _async_update_data(self) -> HourlySource:
        # One refresh at a time, and each source only when it is due: not while
        # its own poll is running (that counts as an attempt), not again within
        # its interval after a failure, and not before a Retry-After has passed.
        # The refresh is awaited, so the choice below sees its result.
        async with self._refresh_sources_lock:
            # A source's own poll may be running: wait for it first.
            await self.bom.async_wait_for_attempt()
            if is_due(self.bom, FORECAST_INTERVAL):
                await self.bom.async_refresh()
            if not is_fresh(self.bom):
                await self.open_meteo.async_wait_for_attempt()
                if is_due(self.open_meteo, OPEN_METEO_INTERVAL):
                    await self.open_meteo.async_refresh()
        if (source := self.current()) is None:
            raise UpdateFailed(
                translation_domain=DOMAIN,
                translation_key="hourly_forecast_unavailable",
            )
        return source

    @callback
    @override
    def async_add_listener(
        self, update_callback: CALLBACK_TYPE, context: Any = None
    ) -> Callable[[], None]:
        remove = super().async_add_listener(update_callback, context)
        if not self._unsub_sources:
            self._unsub_sources = [
                source.async_add_listener(self._async_source_updated)
                for source in (self.bom, self.open_meteo)
            ]

        @callback
        def remove_listener() -> None:
            remove()
            if not self._listeners:
                for unsub in self._unsub_sources:
                    unsub()
                self._unsub_sources = []

        return remove_listener

    @callback
    def _async_source_updated(self) -> None:
        """Pass on an update of either source."""
        if (source := self.current()) is not None:
            # async_set_updated_data does not stamp the time, and without it
            # the weather entity would refresh this coordinator again.
            self.last_update_success_time = dt_util.utcnow()
            self.async_set_updated_data(source)
        else:
            self.async_set_update_error(
                UpdateFailed(
                    translation_domain=DOMAIN,
                    translation_key="hourly_forecast_unavailable",
                )
            )


def diagnostics_data(
    coordinator: TimestampDataUpdateCoordinator[Any],
) -> dict[str, Any]:
    """Return a coordinator's state for diagnostics."""
    return {
        "last_update_success": coordinator.last_update_success,
        "last_update_success_time": coordinator.last_update_success_time,
        "last_exception": repr(coordinator.last_exception)
        if coordinator.last_exception
        else None,
    }

"""The Bureau of Meteorology (Australia) integration."""

from __future__ import annotations

import asyncio

from bom_weather_api import BomClient

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv, issue_registry as ir
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import CONF_OPEN_METEO, DOMAIN
from .coordinator import (
    BomConfigEntry,
    BomDailyForecastCoordinator,
    BomHourlyForecastCoordinator,
    BomObservationCoordinator,
    BomRuntimeData,
    BomWarningsCoordinator,
    HourlySourceCoordinator,
    OpenMeteoCoordinator,
    location_from_entry,
    station_unavailable_issue_id,
)
from .frontend import async_register_frontend, async_unregister_frontend

PLATFORMS: list[Platform] = [Platform.SENSOR, Platform.WEATHER]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup_entry(hass: HomeAssistant, entry: BomConfigEntry) -> bool:
    """Set up Bureau of Meteorology from a config entry."""
    await async_register_frontend(hass)
    client = BomClient(async_get_clientsession(hass))
    location = location_from_entry(entry)
    runtime = BomRuntimeData(
        client=client,
        location=location,
        observation=BomObservationCoordinator(hass, entry, client, location),
        daily=BomDailyForecastCoordinator(hass, entry, client, location),
        hourly=BomHourlyForecastCoordinator(hass, entry, client, location),
        warnings=BomWarningsCoordinator(hass, entry, client, location),
        open_meteo=OpenMeteoCoordinator(hass, entry, location)
        if entry.options.get(CONF_OPEN_METEO, False)
        else None,
    )

    # Observations and the daily forecast come from the official FTP products
    # and are required. Fetch both concurrently so startup does not serialise
    # two FTP round-trips. Hourly forecasts, warnings and the optional
    # Open-Meteo source are non-blocking, so a failure there only leaves those
    # entities or fallback forecasts unavailable.
    await asyncio.gather(
        runtime.observation.async_config_entry_first_refresh(),
        runtime.daily.async_config_entry_first_refresh(),
    )
    optional_refreshes = [
        runtime.hourly.async_refresh(),
        runtime.warnings.async_refresh(),
    ]
    if runtime.open_meteo is not None:
        optional_refreshes.append(runtime.open_meteo.async_refresh())
    await asyncio.gather(*optional_refreshes)
    if runtime.open_meteo is not None:
        runtime.hourly_source = HourlySourceCoordinator(
            hass, entry, runtime.hourly, runtime.open_meteo
        )

    entry.runtime_data = runtime
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: BomConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: BomConfigEntry) -> None:
    """Clean up repair issues and remove the card resource with the last entry."""
    ir.async_delete_issue(hass, DOMAIN, station_unavailable_issue_id(entry.entry_id))
    if not [
        other
        for other in hass.config_entries.async_entries(DOMAIN)
        if other.entry_id != entry.entry_id
    ]:
        await async_unregister_frontend(hass)

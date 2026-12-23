"""Tests for the weather entity."""

from __future__ import annotations

from dataclasses import replace
from unittest.mock import MagicMock, patch

import pytest
from pytest_homeassistant.common import MockConfigEntry, snapshot_platform
from syrupy.assertion import SnapshotAssertion

from custom_components.bom_australia.weather import map_condition
from homeassistant.components.weather import DOMAIN as WEATHER_DOMAIN, WeatherService
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from .conftest import setup_integration


@pytest.fixture(autouse=True)
def weather_only() -> None:
    """Only set up the weather platform."""
    with patch("custom_components.bom_australia.PLATFORMS", [Platform.WEATHER]):
        yield


async def test_weather(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    entity_registry: er.EntityRegistry,
    snapshot: SnapshotAssertion,
) -> None:
    await setup_integration(hass, mock_config_entry)
    await snapshot_platform(hass, entity_registry, snapshot, mock_config_entry.entry_id)


@pytest.mark.parametrize("forecast_type", ["daily", "hourly"])
async def test_forecasts(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    snapshot: SnapshotAssertion,
    forecast_type: str,
) -> None:
    await setup_integration(hass, mock_config_entry)
    response = await hass.services.async_call(
        WEATHER_DOMAIN,
        WeatherService.GET_FORECASTS,
        {"entity_id": "weather.brisbane", "type": forecast_type},
        blocking=True,
        return_response=True,
    )
    assert response == snapshot


async def test_hourly_forecast_full_horizon(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Weather entity passes through the full apikey/v1 (~7-day) hourly horizon."""
    await setup_integration(hass, mock_config_entry)
    response = await hass.services.async_call(
        WEATHER_DOMAIN,
        WeatherService.GET_FORECASTS,
        {"entity_id": "weather.brisbane", "type": "hourly"},
        blocking=True,
        return_response=True,
    )
    forecast = response["weather.brisbane"]["forecast"]
    bom_hours = mock_client.get_hourly_forecast.return_value.hours
    assert len(forecast) > 72
    assert len(forecast) == len(bom_hours) - 1
    assert forecast[-1]["datetime"] == bom_hours[-1].time.isoformat()


async def test_hourly_forecast_is_daytime(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """BoM hourly forecasts emit is_daytime from is_night, preserving None."""
    hourly = mock_client.get_hourly_forecast.return_value
    # Skip index 0 (before the 1-hour lookback cutoff) and craft three consecutive
    # future hours covering daytime, nighttime, and unknown astronomy.
    base = hourly.hours[1:4]
    mock_client.get_hourly_forecast.return_value = replace(
        hourly,
        hours=(
            replace(base[0], is_night=False, icon_descriptor="partly_cloudy"),
            replace(base[1], is_night=True, icon_descriptor="partly_cloudy"),
            replace(base[2], is_night=None, icon_descriptor="partly_cloudy"),
        ),
    )
    await setup_integration(hass, mock_config_entry)
    response = await hass.services.async_call(
        WEATHER_DOMAIN,
        WeatherService.GET_FORECASTS,
        {"entity_id": "weather.brisbane", "type": "hourly"},
        blocking=True,
        return_response=True,
    )
    forecast = response["weather.brisbane"]["forecast"]
    assert len(forecast) == 3
    assert forecast[0]["is_daytime"] is True
    assert forecast[1]["is_daytime"] is False
    assert "is_daytime" in forecast[2]
    assert forecast[2]["is_daytime"] is None


async def test_condition_falls_back_to_daily(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """Without a current hourly forecast the town forecast icon is used."""
    hourly = mock_client.get_hourly_forecast.return_value
    mock_client.get_hourly_forecast.return_value = replace(
        hourly, hours=hourly.hours[30:]
    )
    await setup_integration(hass, mock_config_entry)
    assert hass.states.get("weather.brisbane").state == "rainy"
    assert hass.states.get("weather.brisbane").attributes.get("uv_index") is None


async def test_condition_unknown_without_icon(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """BoM omits the day-0 icon late in the evening (upstream #259)."""
    daily = mock_client.get_daily_forecast.return_value
    today = replace(daily.days[0], icon_code=None)
    mock_client.get_daily_forecast.return_value = replace(
        daily, days=(today, *daily.days[1:])
    )
    mock_client.get_hourly_forecast.return_value = replace(
        mock_client.get_hourly_forecast.return_value, hours=()
    )
    await setup_integration(hass, mock_config_entry)
    assert hass.states.get("weather.brisbane").state == "unknown"


async def test_native_visibility_unit_converts_on_imperial(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """Explicit native_visibility_unit (km) converts to miles on US customary."""
    from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

    hass.config.units = US_CUSTOMARY_SYSTEM
    obs = mock_client.get_observation.side_effect
    assert obs is not None

    async def obs_with_visibility(state: str, station_id: str):
        return replace(await obs(state, station_id), visibility=10.0)

    mock_client.get_observation.side_effect = obs_with_visibility
    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("weather.brisbane")
    assert state.attributes["visibility_unit"] == "mi"
    assert state.attributes["visibility"] == pytest.approx(6.21, abs=0.05)


async def test_haze_dust_and_fog_conditions(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Australian haze and dust report as cloudy while fog stays fog (upstream #269)."""
    hourly = mock_client.get_hourly_forecast.return_value
    base = hourly.hours[1:6]
    descriptors = ("haze", "hazy", "dust", "dusty", "fog")
    mock_client.get_hourly_forecast.return_value = replace(
        hourly,
        hours=tuple(
            replace(hour, icon_descriptor=descriptor, is_night=False)
            for hour, descriptor in zip(base, descriptors, strict=True)
        ),
    )
    await setup_integration(hass, mock_config_entry)
    assert hass.states.get("weather.brisbane").state == "cloudy"
    response = await hass.services.async_call(
        WEATHER_DOMAIN,
        WeatherService.GET_FORECASTS,
        {"entity_id": "weather.brisbane", "type": "hourly"},
        blocking=True,
        return_response=True,
    )
    conditions = [
        entry["condition"] for entry in response["weather.brisbane"]["forecast"]
    ]
    assert conditions == ["cloudy", "cloudy", "cloudy", "cloudy", "fog"]


@pytest.mark.parametrize(
    ("descriptor", "is_night", "expected"),
    [
        ("sunny", False, "sunny"),
        ("sunny", True, "clear-night"),
        ("clear", False, "sunny"),
        ("clear", True, "clear-night"),
        ("clear", None, "clear-night"),
        ("mostly_sunny", True, "partlycloudy"),
        ("haze", False, "cloudy"),
        ("hazy", False, "cloudy"),
        ("dust", False, "cloudy"),
        ("dusty", False, "cloudy"),
        ("fog", False, "fog"),
        ("heavy_showers", False, "pouring"),
        ("storm", False, "lightning-rainy"),
        ("cyclone", False, "exceptional"),
        ("unknown_thing", False, None),
        (None, False, None),
    ],
)
def test_map_condition(
    descriptor: str | None, is_night: bool | None, expected: str | None
) -> None:
    assert map_condition(descriptor, is_night=is_night) == expected

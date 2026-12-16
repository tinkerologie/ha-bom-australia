"""Tests for the sensor platform."""

from __future__ import annotations

from dataclasses import replace
from unittest.mock import MagicMock, patch

import pytest
from pytest_homeassistant.common import MockConfigEntry, snapshot_platform
from syrupy.assertion import SnapshotAssertion
from syrupy.filters import props

from custom_components.bom_australia.const import CONF_FORECAST_DAYS
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from .conftest import setup_integration


@pytest.fixture(autouse=True)
def sensor_only() -> None:
    """Only set up the sensor platform."""
    with patch("custom_components.bom_australia.PLATFORMS", [Platform.SENSOR]):
        yield


@pytest.mark.usefixtures("entity_registry_enabled_by_default")
async def test_sensors(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    entity_registry: er.EntityRegistry,
    snapshot: SnapshotAssertion,
) -> None:
    await setup_integration(hass, mock_config_entry)
    # HA Core dev (2027.1) stamps disabled_by=INTEGRATION in snapshot_platform even
    # when entity_registry_enabled_by_default is active; test_disabled_by_default
    # asserts disabled-by-default status directly.
    await snapshot_platform(
        hass,
        entity_registry,
        snapshot.with_defaults(exclude=props("disabled_by")),
        mock_config_entry.entry_id,
    )


async def test_disabled_by_default(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    entity_registry: er.EntityRegistry,
) -> None:
    await setup_integration(hass, mock_config_entry)
    entry = entity_registry.async_get("sensor.brisbane_rain_amount_min_day_0")
    assert entry is not None
    assert entry.disabled_by is er.RegistryEntryDisabler.INTEGRATION
    assert hass.states.get("sensor.brisbane_temperature").state == "31.6"


async def test_forecast_days_option_removes_stale_entities(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    entity_registry: er.EntityRegistry,
) -> None:
    await setup_integration(hass, mock_config_entry)
    assert entity_registry.async_get("sensor.brisbane_max_temperature_day_1")

    hass.config_entries.async_update_entry(
        mock_config_entry, options={CONF_FORECAST_DAYS: 1}
    )
    await hass.config_entries.async_reload(mock_config_entry.entry_id)
    await hass.async_block_till_done()
    assert entity_registry.async_get("sensor.brisbane_max_temperature_day_1") is None
    assert entity_registry.async_get("sensor.brisbane_max_temperature_day_0")


async def test_long_text_truncated(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """States are limited to 255 characters; the full text is an attribute (#262)."""
    daily = mock_client.get_daily_forecast.return_value
    text = "Very long forecast. " * 30
    today = replace(daily.days[0], extended_text=text)
    mock_client.get_daily_forecast.return_value = replace(
        daily, days=(today, *daily.days[1:])
    )
    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_forecast_day_0")
    assert len(state.state) == 255
    assert state.state.endswith("…")
    assert state.attributes["text"] == text


async def test_missing_forecast_day(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    daily = mock_client.get_daily_forecast.return_value
    mock_client.get_daily_forecast.return_value = replace(
        daily, days=daily.days[:1], now=None
    )
    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_max_temperature_day_1")
    assert state.state == "unknown"
    assert "date" not in state.attributes


async def test_now_sensors_disabled_by_default(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    entity_registry: er.EntityRegistry,
) -> None:
    """The four now/later sensors remain registered and disabled by default."""
    await setup_integration(hass, mock_config_entry)
    for entity_id, unique_id in (
        ("sensor.brisbane_now_label", "QLD_PT001_now_label"),
        ("sensor.brisbane_now_temperature", "QLD_PT001_now_temp"),
        ("sensor.brisbane_later_label", "QLD_PT001_later_label"),
        ("sensor.brisbane_later_temperature", "QLD_PT001_later_temp"),
    ):
        entry = entity_registry.async_get(entity_id)
        assert entry is not None
        assert entry.unique_id == unique_id
        assert entry.disabled_by is er.RegistryEntryDisabler.INTEGRATION


@pytest.mark.usefixtures("entity_registry_enabled_by_default")
async def test_now_sensors_unknown_when_now_is_none(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """When enabled, now/later sensors report unknown when DailyForecast.now is None."""
    assert mock_client.get_daily_forecast.return_value.now is None
    await setup_integration(hass, mock_config_entry)
    for entity_id in (
        "sensor.brisbane_now_label",
        "sensor.brisbane_now_temperature",
        "sensor.brisbane_later_label",
        "sensor.brisbane_later_temperature",
    ):
        state = hass.states.get(entity_id)
        assert state is not None
        assert state.state == "unknown"


@pytest.mark.parametrize("group_type", ["major", "minor"])
async def test_warning_attributes(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    group_type: str,
) -> None:
    """Active warning attributes expose group_type, short_title=None, and plain text."""
    warnings = mock_client.get_warnings.return_value
    mock_client.get_warnings.return_value = [
        replace(warnings[0], group_type=group_type)
    ]
    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_warnings")
    assert state is not None
    assert state.state == "1"
    items = state.attributes["warnings"]
    assert len(items) == 1
    warning = items[0]
    assert warning["group_type"] == group_type
    assert warning["short_title"] is None
    assert warning["message"]
    assert "<" not in warning["message"]
    assert ">" not in warning["message"]

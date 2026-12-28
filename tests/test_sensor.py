"""Tests for the sensor platform."""

from __future__ import annotations

from dataclasses import replace
from datetime import UTC, datetime
from unittest.mock import MagicMock, patch

from bom_weather_api import (
    BomConnectionError,
    RiverHeight,
    WarningDetails,
    WarningImage,
)
import pytest
from pytest_homeassistant.common import MockConfigEntry, snapshot_platform
from syrupy.assertion import SnapshotAssertion
from syrupy.filters import props

from custom_components.bom_australia.const import (
    CONF_FORECAST_DAYS,
    MAX_WARNING_IMAGES,
    MAX_WARNING_LINK_LENGTH,
    MAX_WARNING_LOCATION_LENGTH,
    MAX_WARNING_MESSAGE_LENGTH,
    MAX_WARNING_REFERENCE_LINKS,
    MAX_WARNING_RIVER_HEIGHTS,
)
from custom_components.bom_australia.sensor import BomWarningsSensor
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
    """Active warning attributes expose structured details and stay unrecorded."""
    assert "warnings" in BomWarningsSensor._unrecorded_attributes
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
    assert warning["type_code"] == "WHW"
    assert warning["group_type"] == group_type
    assert warning["short_title"] == "Heatwave Warning"
    assert warning["message"]
    assert "<" not in warning["message"]
    assert ">" not in warning["message"]
    assert warning["affected_areas"]
    assert "Southeast Coast" in warning["affected_areas"]
    assert warning["safety_advice"]
    assert "keep cool" in warning["safety_advice"]
    assert warning["validity_period"] == (
        "Valid for Tuesday 15 December 2026 to Friday 18 December 2026"
    )
    assert warning["next_issue"] == (
        "The next heatwave warning will be issued by 3:00pm EST "
        "on Wednesday 16 December 2026"
    )
    assert warning["reference_links"] == [
        "https://www.qld.gov.au/health/staying-healthy/environmental/heatsafe"
    ]
    assert warning["river_heights"] == []
    assert warning["images"] == []


async def test_warning_structured_details_and_caps(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Structured warning fields enforce text, HTTPS link, and river-height caps."""
    base_warning = mock_client.get_warnings.return_value[0]
    observed = datetime(2026, 12, 15, 23, 30, tzinfo=UTC)
    river_heights = (
        RiverHeight(
            location="Brisbane City Gauge",
            height=2.45,
            tendency="rising",
            observed_at=observed,
        ),
        RiverHeight(
            location="Jindalee",
            height=1.1,
            tendency=None,
            observed_at=None,
        ),
        *(
            RiverHeight(location=f"Gauge {i}", height=float(i) / 10)
            for i in range(2, MAX_WARNING_RIVER_HEIGHTS + 5)
        ),
    )
    links = (
        "http://insecure.example.com/flood",
        "javascript:alert(1)",
        "https://bad host.example.com/path",
        "https://[invalid/path",
        "https://user:pass@example.com/secret",
        "HTTPS://www.bom.gov.au/qld/flood/",
        "https://www.bom.gov.au/qld/flood/",
        *(
            f"https://example.com/link-{i}"
            for i in range(MAX_WARNING_REFERENCE_LINKS + 5)
        ),
    )
    images = (
        WarningImage(
            id="   ",
            url="https://api.bom.gov.au/apikey/v1/products/IDQ00001",
        ),
        WarningImage(
            id="IDQ00002",
            url="http://api.bom.gov.au/apikey/v1/products/IDQ00002",
        ),
        WarningImage(
            id="IDQ00003",
            url="https://user:pass@api.bom.gov.au/apikey/v1/products/IDQ00003",
        ),
        WarningImage(
            id="IDQ21047",
            url="HTTPS://api.bom.gov.au/apikey/v1/products/IDQ21047",
        ),
        WarningImage(
            id="IDQ21047",
            url="https://api.bom.gov.au/apikey/v1/products/IDQ21047",
        ),
        WarningImage(
            id="IDQ21048",
            url="https://api.bom.gov.au/apikey/v1/products/IDQ21048",
            content_type="   ",
        ),
        *(
            WarningImage(
                id=f"IDQ210{50 + i}",
                url=f"https://api.bom.gov.au/apikey/v1/products/IDQ210{50 + i}",
            )
            for i in range(MAX_WARNING_IMAGES + 3)
        ),
    )
    mock_client.get_warning.return_value = WarningDetails(
        id=base_warning.id,
        title=base_warning.title,
        issued_at=base_warning.issued_at,
        expires_at=base_warning.expires_at,
        message="M" * (MAX_WARNING_MESSAGE_LENGTH + 250),
        affected_areas="A" * (MAX_WARNING_MESSAGE_LENGTH + 250),
        safety_advice="S" * (MAX_WARNING_MESSAGE_LENGTH + 250),
        validity_period="Valid until tomorrow",
        next_issue="Next update at 09:00",
        reference_links=links,
        river_heights=river_heights,
        images=images,
    )

    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_warnings")
    assert state is not None
    warning = state.attributes["warnings"][0]

    assert len(warning["message"]) == MAX_WARNING_MESSAGE_LENGTH
    assert len(warning["affected_areas"]) == MAX_WARNING_MESSAGE_LENGTH
    assert len(warning["safety_advice"]) == MAX_WARNING_MESSAGE_LENGTH
    assert warning["validity_period"] == "Valid until tomorrow"
    assert warning["next_issue"] == "Next update at 09:00"

    assert len(warning["reference_links"]) == MAX_WARNING_REFERENCE_LINKS
    assert all(url.startswith("https://") for url in warning["reference_links"])
    assert warning["reference_links"][0] == "https://www.bom.gov.au/qld/flood/"
    assert warning["reference_links"][1] == "https://example.com/link-0"

    assert len(warning["river_heights"]) == MAX_WARNING_RIVER_HEIGHTS
    assert warning["river_heights"][0] == {
        "location": "Brisbane City Gauge",
        "height": 2.45,
        "tendency": "rising",
        "observed_at": "2026-12-15T23:30:00+00:00",
    }
    assert warning["river_heights"][1] == {
        "location": "Jindalee",
        "height": 1.1,
        "tendency": None,
        "observed_at": None,
    }
    assert len(warning["images"]) == MAX_WARNING_IMAGES
    assert warning["images"][0] == {
        "id": "IDQ21047",
        "url": "https://api.bom.gov.au/apikey/v1/products/IDQ21047",
        "content_type": "image/png",
    }
    assert warning["images"][1] == {
        "id": "IDQ21048",
        "url": "https://api.bom.gov.au/apikey/v1/products/IDQ21048",
        "content_type": None,
    }
    assert warning["images"][2] == {
        "id": "IDQ21050",
        "url": "https://api.bom.gov.au/apikey/v1/products/IDQ21050",
        "content_type": "image/png",
    }


async def test_warning_item_length_bounds_and_blank_river_locations(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Reference links > 2048 chars are dropped and river locations are bounded/non-blank."""
    base_warning = mock_client.get_warnings.return_value[0]
    prefix = "https://example.com/"
    exact_link = prefix + "a" * (MAX_WARNING_LINK_LENGTH - len(prefix))
    overlong_link = prefix + "b" * (MAX_WARNING_LINK_LENGTH - len(prefix) + 1)
    assert len(exact_link) == MAX_WARNING_LINK_LENGTH
    assert len(overlong_link) == MAX_WARNING_LINK_LENGTH + 1

    long_location = "  " + ("L" * (MAX_WARNING_LOCATION_LENGTH + 40)) + "  "
    mock_client.get_warning.return_value = WarningDetails(
        id=base_warning.id,
        title=base_warning.title,
        issued_at=base_warning.issued_at,
        expires_at=base_warning.expires_at,
        reference_links=(overlong_link, exact_link),
        river_heights=(
            RiverHeight(location="   \t\n  ", height=1.0),
            RiverHeight(location="", height=2.0),
            RiverHeight(location=long_location, height=3.5, tendency="rising"),
            RiverHeight(location="  Brisbane City  ", height=1.25),
        ),
    )

    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_warnings")
    assert state is not None
    warning = state.attributes["warnings"][0]

    assert warning["reference_links"] == [exact_link]
    assert warning["river_heights"] == [
        {
            "location": "L" * MAX_WARNING_LOCATION_LENGTH,
            "height": 3.5,
            "tendency": "rising",
            "observed_at": None,
        },
        {
            "location": "Brisbane City",
            "height": 1.25,
            "tendency": None,
            "observed_at": None,
        },
    ]


async def test_warning_without_details_exposes_empty_structured_fields(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """When detail fetch fails, structured fields default to None / empty lists."""
    mock_client.get_warning.side_effect = BomConnectionError("down")
    await setup_integration(hass, mock_config_entry)
    state = hass.states.get("sensor.brisbane_warnings")
    assert state is not None
    assert state.state == "1"
    warning = state.attributes["warnings"][0]
    assert warning["message"] is None
    assert warning["affected_areas"] is None
    assert warning["safety_advice"] is None
    assert warning["validity_period"] is None
    assert warning["next_issue"] is None
    assert warning["reference_links"] == []
    assert warning["river_heights"] == []
    assert warning["images"] == []

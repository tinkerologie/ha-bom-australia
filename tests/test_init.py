"""Tests for setup, unload and the coordinators."""

from __future__ import annotations

from dataclasses import replace
from datetime import timedelta
from typing import Any
from unittest.mock import MagicMock

from bom_weather_api import (
    BomConnectionError,
    BomNotFoundError,
    BomRateLimitError,
    BomResponseError,
    WarningDetails,
)
import pytest
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed

from custom_components.bom_australia.const import (
    DAILY_EXTRAS_CACHE_TTL,
    DOMAIN,
    WARNING_DETAIL_MAX_COOLDOWN,
)
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util

from .conftest import setup_integration


async def test_setup_and_unload(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    await setup_integration(hass, mock_config_entry)
    assert mock_config_entry.state is ConfigEntryState.LOADED
    assert hass.states.get("weather.brisbane")

    assert await hass.config_entries.async_unload(mock_config_entry.entry_id)
    await hass.async_block_till_done()
    assert mock_config_entry.state is ConfigEntryState.NOT_LOADED


@pytest.mark.parametrize("method", ["get_observation", "get_daily_forecast"])
async def test_setup_retry_on_required_data(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    method: str,
) -> None:
    getattr(mock_client, method).side_effect = BomConnectionError("down")
    mock_config_entry.add_to_hass(hass)
    await hass.config_entries.async_setup(mock_config_entry.entry_id)
    assert mock_config_entry.state is ConfigEntryState.SETUP_RETRY


async def test_setup_without_app_api(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    """FTP data keeps working when the BoM JSON API is unavailable."""
    mock_client.get_hourly_forecast.side_effect = BomConnectionError("down")
    mock_client.get_warnings.side_effect = BomConnectionError("down")
    await setup_integration(hass, mock_config_entry)
    assert mock_config_entry.state is ConfigEntryState.LOADED
    assert hass.states.get("weather.brisbane").state == "rainy"
    assert hass.states.get("sensor.brisbane_temperature").state == "31.6"
    assert hass.states.get("sensor.brisbane_warnings").state == STATE_UNAVAILABLE


async def test_observation_failure_marks_unavailable(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    await setup_integration(hass, mock_config_entry)
    mock_client.get_observation.side_effect = BomConnectionError("down")
    async_fire_time_changed(hass, timedelta(minutes=11) + dt_util.utcnow())
    await hass.async_block_till_done()
    assert hass.states.get("sensor.brisbane_temperature").state == STATE_UNAVAILABLE
    assert hass.states.get("weather.brisbane").state == STATE_UNAVAILABLE
    # Forecast entities from other coordinators stay available.
    assert hass.states.get("sensor.brisbane_max_temperature_day_0").state == "34.0"


async def test_station_unavailable_issue(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    issue_registry: ir.IssueRegistry,
) -> None:
    await setup_integration(hass, mock_config_entry)
    side_effect = mock_client.get_observation.side_effect
    issue_id = f"station_unavailable_{mock_config_entry.entry_id}"

    mock_client.get_observation.side_effect = BomNotFoundError("gone", status=404)
    async_fire_time_changed(hass, timedelta(minutes=11) + dt_util.utcnow())
    await hass.async_block_till_done()
    issue = issue_registry.async_get_issue(DOMAIN, issue_id)
    assert issue is not None
    assert issue.translation_placeholders == {
        "station": "Brisbane",
        "location": "Brisbane",
    }

    mock_client.get_observation.side_effect = side_effect
    async_fire_time_changed(hass, timedelta(minutes=22) + dt_util.utcnow())
    await hass.async_block_till_done()
    assert issue_registry.async_get_issue(DOMAIN, issue_id) is None


async def test_waf_404_does_not_create_station_unavailable_issue(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    issue_registry: ir.IssueRegistry,
) -> None:
    """Non-JSON WAF 404 (BomResponseError) is a transient failure, not a decommissioned station."""
    await setup_integration(hass, mock_config_entry)
    issue_id = f"station_unavailable_{mock_config_entry.entry_id}"
    mock_client.get_observation.side_effect = BomResponseError("waf", status=404)
    async_fire_time_changed(hass, timedelta(minutes=11) + dt_util.utcnow())
    await hass.async_block_till_done()
    assert not mock_config_entry.runtime_data.observation.last_update_success
    assert issue_registry.async_get_issue(DOMAIN, issue_id) is None


async def test_removing_entry_deletes_station_unavailable_issue(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    issue_registry: ir.IssueRegistry,
) -> None:
    await setup_integration(hass, mock_config_entry)
    issue_id = f"station_unavailable_{mock_config_entry.entry_id}"
    mock_client.get_observation.side_effect = BomNotFoundError("gone", status=404)
    async_fire_time_changed(hass, timedelta(minutes=11) + dt_util.utcnow())
    await hass.async_block_till_done()
    assert issue_registry.async_get_issue(DOMAIN, issue_id) is not None

    await hass.config_entries.async_remove(mock_config_entry.entry_id)
    await hass.async_block_till_done()
    assert issue_registry.async_get_issue(DOMAIN, issue_id) is None


async def test_rate_limit_retry_after(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    mock_client.get_warnings.side_effect = BomRateLimitError(
        "slow down", status=429, retry_after=600
    )
    await coordinator.async_refresh()
    assert not coordinator.last_update_success
    assert coordinator.last_exception.retry_after == 600
    assert coordinator.last_exception.translation_key == "rate_limited"


async def test_warning_messages_fetched_once(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert mock_client.get_warning.await_count == 1
    assert coordinator.data[0].message is not None
    assert isinstance(coordinator.data[0].details, WarningDetails)
    assert coordinator.data[0].message == coordinator.data[0].details.message

    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 1
    assert coordinator.data[0].message is not None
    assert coordinator.data[0].details is mock_client.get_warning.return_value

    # When the warning disappears and later returns, the pruned cache re-fetches.
    original_warnings = mock_client.get_warnings.return_value
    mock_client.get_warnings.return_value = []
    await coordinator.async_refresh()
    assert coordinator.data == []

    mock_client.get_warnings.return_value = original_warnings
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].details is mock_client.get_warning.return_value


async def test_warning_message_failure_respects_cooldown(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """Failed detail fetches enter a 15-minute per-revision cooldown before retrying."""
    mock_client.get_warning.side_effect = BomNotFoundError("gone", status=404)
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.last_update_success
    assert coordinator.data[0].message is None
    assert coordinator.data[0].details is None
    assert mock_client.get_warning.await_count == 1

    mock_client.get_warning.side_effect = None
    freezer.tick(timedelta(minutes=14))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 1
    assert coordinator.data[0].details is None

    freezer.tick(timedelta(minutes=1))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].message is not None
    assert coordinator.data[0].details is mock_client.get_warning.return_value


async def test_warning_detail_revision_mismatch_rejected_and_cooled_down(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """Stale detail payloads with a mismatched issued_at are rejected and cooled down."""
    matching_detail = mock_client.get_warning.return_value
    assert matching_detail.issued_at is not None
    stale_detail = replace(
        matching_detail, issued_at=matching_detail.issued_at - timedelta(hours=1)
    )
    mock_client.get_warning.return_value = stale_detail

    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.last_update_success
    assert coordinator.data[0].details is None
    assert coordinator.data[0].message is None
    assert mock_client.get_warning.await_count == 1

    # Suppressed during the 15-minute cooldown even once upstream catches up.
    mock_client.get_warning.return_value = matching_detail
    freezer.tick(timedelta(minutes=5))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 1
    assert coordinator.data[0].details is None

    # Retried once the 15-minute cooldown expires.
    freezer.tick(timedelta(minutes=10))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].details is matching_detail
    assert coordinator.data[0].message == matching_detail.message


@pytest.mark.parametrize("missing_side", ["warning", "details"])
async def test_warning_detail_revision_accepts_none_issued_at(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    missing_side: str,
) -> None:
    """Revision matching only rejects when both warning and details have issued_at."""
    if missing_side == "warning":
        mock_client.get_warnings.return_value = [
            replace(mock_client.get_warnings.return_value[0], issued_at=None)
        ]
    else:
        mock_client.get_warning.return_value = replace(
            mock_client.get_warning.return_value, issued_at=None
        )

    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.data[0].details is mock_client.get_warning.return_value


async def test_warning_detail_retry_after_extends_cooldown(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """A longer retry_after overrides the 15-minute cooldown; shorter ones do not."""
    mock_client.get_warning.side_effect = BomRateLimitError(
        "slow down", status=429, retry_after=1800
    )
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.last_update_success
    assert coordinator.data[0].details is None
    assert mock_client.get_warning.await_count == 1

    # Still suppressed after 15 minutes because retry_after is 30 minutes.
    mock_client.get_warning.side_effect = BomResponseError(
        "busy", status=503, retry_after=60
    )
    freezer.tick(timedelta(minutes=15))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 1

    # Retries at 30 minutes; the 503 with retry_after=60 falls back to 15 minutes.
    freezer.tick(timedelta(minutes=15))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].details is None

    mock_client.get_warning.side_effect = None
    freezer.tick(timedelta(minutes=5))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2

    freezer.tick(timedelta(minutes=10))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 3
    assert coordinator.data[0].details is mock_client.get_warning.return_value


async def test_warning_detail_retry_after_is_capped(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """An oversized Retry-After cannot suppress warning detail retries beyond 6 hours."""
    mock_client.get_warning.side_effect = BomRateLimitError(
        "slow down", status=429, retry_after=7 * 24 * 60 * 60
    )
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.last_update_success
    assert coordinator.data[0].details is None
    assert mock_client.get_warning.await_count == 1

    mock_client.get_warning.side_effect = None
    freezer.tick(timedelta(seconds=WARNING_DETAIL_MAX_COOLDOWN - 60))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 1
    assert coordinator.data[0].details is None

    freezer.tick(timedelta(seconds=60))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].details is mock_client.get_warning.return_value


async def test_warning_detail_new_revision_bypasses_old_cooldown(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """A newly published issued_at revision is fetched immediately during cooldown."""
    original_warning = mock_client.get_warnings.return_value[0]
    original_detail = mock_client.get_warning.return_value
    assert original_warning.issued_at is not None

    mock_client.get_warning.side_effect = BomConnectionError("down")
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.data[0].details is None
    assert mock_client.get_warning.await_count == 1

    # One minute later BoM publishes a new revision of the same warning ID.
    new_issued = original_warning.issued_at + timedelta(minutes=10)
    new_detail = replace(original_detail, issued_at=new_issued, message="Updated text")
    mock_client.get_warnings.return_value = [
        replace(original_warning, issued_at=new_issued)
    ]
    mock_client.get_warning.side_effect = None
    mock_client.get_warning.return_value = new_detail

    freezer.tick(timedelta(minutes=1))
    await coordinator.async_refresh()
    assert mock_client.get_warning.await_count == 2
    assert coordinator.data[0].details is new_detail
    assert coordinator.data[0].message == "Updated text"


async def test_warning_message_invalid_id_degrades_and_caches(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """A non-standard upstream warning ID leaves details=None without failing warnings."""
    mock_client.get_warning.side_effect = ValueError("Invalid warning product ID")
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.warnings
    assert coordinator.last_update_success
    assert len(coordinator.data) == 1
    assert coordinator.data[0].message is None
    assert coordinator.data[0].details is None
    assert mock_client.get_warning.await_count == 1

    # Cached as None so an invalid ID is not retried even past the failure cooldown.
    freezer.tick(timedelta(minutes=20))
    await coordinator.async_refresh()
    assert coordinator.last_update_success
    assert mock_client.get_warning.await_count == 1


async def test_warning_message_unexpected_error(
    hass: HomeAssistant, mock_client: MagicMock, mock_config_entry: MockConfigEntry
) -> None:
    mock_client.get_warning.side_effect = RuntimeError("boom")
    await setup_integration(hass, mock_config_entry)
    assert not mock_config_entry.runtime_data.warnings.last_update_success


async def test_daily_forecast_retains_extras_within_ttl_and_expires(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """Omitted daily Forecast Extras are retained for 1 hour without extending TTL."""
    full_forecast = mock_client.get_daily_forecast.return_value
    day0 = full_forecast.days[0]
    assert day0.extended_text is not None
    assert day0.uv_index is not None
    assert day0.uv_start is not None
    assert day0.sunrise is not None
    assert day0.sunset is not None

    # Ensure fire_danger is populated initially so we prove it is never carried forward.
    day0_with_fire = replace(day0, fire_danger="Moderate")
    mock_client.get_daily_forecast.return_value = replace(
        full_forecast,
        days=(day0_with_fire, *full_forecast.days[1:]),
    )
    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.daily
    assert coordinator.data.days[0].fire_danger == "Moderate"

    # Transient outage drops all optional API extras.
    stripped_day0 = replace(
        day0_with_fire,
        extended_text=None,
        uv_index=None,
        uv_category=None,
        uv_start=None,
        uv_end=None,
        fire_danger=None,
        sunrise=None,
        sunset=None,
    )
    mock_client.get_daily_forecast.return_value = replace(
        full_forecast,
        days=(stripped_day0, *full_forecast.days[1:]),
    )

    # Within TTL (30m): UV, astro, and extended_text are retained; fire_danger is not.
    freezer.tick(timedelta(minutes=30))
    await coordinator.async_refresh()
    retained = coordinator.data.days[0]
    assert retained.extended_text == day0.extended_text
    assert retained.uv_index == day0.uv_index
    assert retained.uv_category == day0.uv_category
    assert retained.uv_start == day0.uv_start
    assert retained.uv_end == day0.uv_end
    assert retained.sunrise == day0.sunrise
    assert retained.sunset == day0.sunset
    assert retained.fire_danger is None

    # Still within original 1-hour TTL (50m total): retained, TTL not extended.
    freezer.tick(timedelta(minutes=20))
    await coordinator.async_refresh()
    assert coordinator.data.days[0].extended_text == day0.extended_text
    assert coordinator.data.days[0].uv_index == day0.uv_index
    assert coordinator.data.days[0].sunrise == day0.sunrise

    # Past original 1-hour TTL (65m total, only 15m since last carry-forward): expired.
    freezer.tick(DAILY_EXTRAS_CACHE_TTL - timedelta(minutes=45))
    await coordinator.async_refresh()
    expired = coordinator.data.days[0]
    assert expired.extended_text is None
    assert expired.uv_index is None
    assert expired.uv_category is None
    assert expired.uv_start is None
    assert expired.uv_end is None
    assert expired.sunrise is None
    assert expired.sunset is None


async def test_daily_forecast_extras_group_atomicity_and_pruning(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
    freezer: Any,
) -> None:
    """Partial group updates replace the whole group, and absent dates are pruned."""
    full_forecast = mock_client.get_daily_forecast.return_value
    day0, day1 = full_forecast.days[0], full_forecast.days[1]
    assert day0.uv_start is not None
    assert day0.uv_end is not None
    assert day1.sunrise is not None

    await setup_integration(hass, mock_config_entry)
    coordinator = mock_config_entry.runtime_data.daily

    # Poll 2: day0 switches to Low UV (no sun-protection window), day1 drops out.
    low_uv_day0 = replace(
        day0,
        uv_index=2,
        uv_category="low",
        uv_start=None,
        uv_end=None,
    )
    mock_client.get_daily_forecast.return_value = replace(
        full_forecast,
        days=(low_uv_day0,),
    )
    freezer.tick(timedelta(minutes=10))
    await coordinator.async_refresh()
    updated = coordinator.data.days[0]
    assert updated.uv_index == 2
    assert updated.uv_category == "low"
    assert updated.uv_start is None
    assert updated.uv_end is None

    # Poll 3: day1 returns without astro; because day1 was pruned, old sunrise is gone.
    stripped_day1 = replace(day1, sunrise=None, sunset=None)
    mock_client.get_daily_forecast.return_value = replace(
        full_forecast,
        days=(low_uv_day0, stripped_day1),
    )
    freezer.tick(timedelta(minutes=10))
    await coordinator.async_refresh()
    assert coordinator.data.days[1].sunrise is None
    assert coordinator.data.days[1].sunset is None


async def test_coordinator_always_update_suppresses_unchanged_writes(
    hass: HomeAssistant,
    mock_client: MagicMock,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Daily and warnings coordinators suppress unchanged updates; obs/hourly do not."""
    await setup_integration(hass, mock_config_entry)
    runtime = mock_config_entry.runtime_data

    assert runtime.daily.always_update is False
    assert runtime.warnings.always_update is False
    assert runtime.observation.always_update is True
    assert runtime.hourly.always_update is True

    daily_calls = 0
    warnings_calls = 0
    obs_calls = 0
    hourly_calls = 0

    def on_daily() -> None:
        nonlocal daily_calls
        daily_calls += 1

    def on_warnings() -> None:
        nonlocal warnings_calls
        warnings_calls += 1

    def on_obs() -> None:
        nonlocal obs_calls
        obs_calls += 1

    def on_hourly() -> None:
        nonlocal hourly_calls
        hourly_calls += 1

    runtime.daily.async_add_listener(on_daily)
    runtime.warnings.async_add_listener(on_warnings)
    runtime.observation.async_add_listener(on_obs)
    runtime.hourly.async_add_listener(on_hourly)

    # Unchanged polls suppress daily & warnings notifications, keep obs & hourly.
    await runtime.daily.async_refresh()
    await runtime.warnings.async_refresh()
    await runtime.observation.async_refresh()
    await runtime.hourly.async_refresh()
    assert daily_calls == 0
    assert warnings_calls == 0
    assert obs_calls == 1
    assert hourly_calls == 1

    # Changed payloads notify daily & warnings listeners.
    full_forecast = mock_client.get_daily_forecast.return_value
    mock_client.get_daily_forecast.return_value = replace(
        full_forecast,
        days=(
            replace(full_forecast.days[0], short_text="Changed."),
            *full_forecast.days[1:],
        ),
    )
    mock_client.get_warnings.return_value = []
    await runtime.daily.async_refresh()
    await runtime.warnings.async_refresh()
    assert daily_calls == 1
    assert warnings_calls == 1

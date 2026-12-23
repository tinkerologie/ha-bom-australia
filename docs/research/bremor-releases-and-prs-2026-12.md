# Upstream Audit: `bremor/bureau_of_meteorology` Releases (`v2.0.1`–`v2.3.0`) & Open PRs

> **Research date:** 2026-12-23
> **Upstream baseline:** [`bremor/bureau_of_meteorology`](https://github.com/bremor/bureau_of_meteorology) `v2.0.1` (2026-12-15) through `v2.3.0` (2026-12-22, `main` HEAD `4df37d1`; `0` commits ahead of `v2.3.0`).
> **Local baselines verified directly from source:**
> - `bom-weather-api`: `v0.3.0` (released 2026-12-16, `main` HEAD `0d18631`)
> - `ha-bom-australia`: `v2026.12.1` (released 2026-12-16, `main` HEAD `d623c27`)
>
> **Architecture baseline:** `bom-weather-api` [ADR-0001](../../../bom-weather-api/docs/adr/0001-hybrid-ftp-and-apikey-v1.md) (Hybrid anonymous FTP for Forecast Locations, Observation Stations, observations, and base Précis Forecasts; `https://api.bom.gov.au/apikey/v1` with honest `bom-weather-api/{version}` User-Agent for hourly forecasts, Weather Warnings, and daily Forecast Extras) and [`bom-apikey-v1-api.md`](../../../bom-weather-api/docs/research/bom-apikey-v1-api.md).
> **Status:** Research note (input to `/grill-with-docs`).

---

## 1. Executive Summary

Between `2026-12-15` and `2026-12-22`, `bremor/bureau_of_meteorology` shipped six releases (`v2.0.1`, `v2.0.2`, `v2.0.3`, `v2.1.0`/`v2.1.1`, `v2.2.0`, `v2.3.0`) containing **14 substantive merged PRs** and **10 maintenance/release PRs**, with **0 post-release commits** on `main` and **5 open PRs** (`#496`, `#484`, `#471`, `#384`, `#265`).

Because `ha-bom-australia` was built as a modern Platinum-scale integration on top of `bom-weather-api`, several major upstream additions are **already implemented** in our codebase (all 5 native `WeatherEntity` properties from `#440`, consolidated daily+hourly `BomWeather` from `#484`/`#265`, proper `native_value` forecast sensors from `#481`, `CoordinatorWeatherEntity.async_update` from `#499`, deduplicated station-outage reporting + Repairs from `#495`, mixed-`CAN` warning lifecycle handling from `#494`, and silent `None` pre-window astronomy handling from `#459`).

However, inspecting the actual upstream diffs against our source files surfaced **concrete bugs/gaps in our code** and **well-scoped feature candidates** worth evaluating:

1. **Missing 8 of 16 official BoM warning families (`#494`)** — `bom-weather-api` (`const.py:90-101`) only maps 8 warning families (`WST`/`WSW`/`WFL`/`WHW`/`WMS`/`WOW`/`WFW`/`WSG`). Unmapped codes (`WTC` Tropical Cyclone, `WTW` Tsunami, `WFT` Flood Watch, `WHS` Hazardous Surf, `WFR` Frost, `WCH` Coastal Hazard, `WRW` Road Weather, `WBU` Bushwalkers) pass through raw (`"WTC"`, etc.), breaking `warningIcon()` substring matching in `ha-bom-australia/frontend/src/model/weather.ts:106-118` so even cyclone/tsunami/flood-watch warnings fall back to generic `mdi:alert-outline`.
2. **Missing `is_daytime` on hourly `Forecast` entries (`#480`)** — `bom-weather-api` already preserves `HourlyForecastPoint.is_night: bool | None`, and our own frontend `ForecastCard` (`frontend/src/cards/forecast.ts:345`, `frontend/src/model/weather.ts:27-35`) explicitly checks `hour.is_daytime === false` to render `mdi:weather-night-partly-cloudy`, **yet `ha-bom-australia/custom_components/bom_australia/weather.py:339-357` and `95-115` never emit `is_daytime`**! Adding `is_daytime=None if hour.is_night is None else not hour.is_night` (and `is_daytime=hour.is_day` for Open-Meteo) fixes nighttime partly-cloudy icons while preserving `None` when astronomy is unavailable.
3. **Haze & dust still mapped to `fog` (`#488` / upstream `#269`)** — `ha-bom-australia/custom_components/bom_australia/const.py:84-87` maps `"hazy"`, `"haze"`, `"dusty"`, `"dust"` to `ATTR_CONDITION_FOG`, matching the exact bug upstream fixed to `ATTR_CONDITION_CLOUDY`.
4. **Warning HTML/text edge cases, `"alert"` phase badge, and detail-fetch resilience (`#433`, `#494`, `#496`)**:
   - `strip_html()` (`bom-weather-api/src/bom_weather_api/models.py:26-89`) does not skip `<template>`/`<noscript>`, does not collapse multi-paragraph warning `title` onto a single line, does not preserve `<ul>`/`<ol>` bullet/number markers, and does not guard `HTMLParser.feed()` against `AssertionError` (which `_parse()` does not catch).
   - `ha-bom-australia/frontend/src/cards/warnings.ts:34` & `frontend/src/localize/en.ts:53-58` do not include `"alert"` in `PHASES` even though `apikey/v1` returns `issue_type: "Alert"` → `phase: "alert"`.
   - `BomWarningsCoordinator` (`coordinator.py:303-336`) has no per-revision failure cooldown or `Retry-After` HTTP-date handling (`client.py:591-595` only parses integer seconds), and does not verify `details.issued_at == warning.issued_at` before caching.
5. **Defensive timestamp/date parsing (`#481`, `#483`, `#459`)**:
   - `bom-weather-api/src/bom_weather_api/parsers.py:76-82` (`_datetime`) allows naive `datetime` results from date-only strings (Python 3.12 `fromisoformat("2026-12-15")`), which would crash HA `SensorDeviceClass.TIMESTAMP` entities if BoM ever emits a naive timestamp in `uv_period_start`/`uv_period_end`/warning timestamps; conversely, `_daily_entries_by_date` (`parsers.py:401-403`) and `parse_astro` (`parsers.py:597-599`) drop date-only `date_utc` values (`"2026-12-15"`), which upstream `#483` explicitly supports.
   - In half-hour timezones (Adelaide/Darwin/Broken Hill), post-midnight trailing previous-day hours (`#459`) have `is_night=None`, causing `map_condition("sunny", is_night=None)` to return `"sunny"` instead of `"clear-night"` for the `23:30` local hour between `00:00` and `00:30`.
6. **Feature / Enhancement Candidates (`#494`, `#497`)**:
   - Extended warning details (`details`/`area_summary`, `safety_advice`, `next_issue`, `validity_period`, `reference_links`, `short_title` fallback) — currently discarded by `bom-weather-api/src/bom_weather_api/parsers.py:893-921` whenever `summary` or `situation` is present (proven by our own `IDQ21013` fixture!).
   - Structured flood river height observations (`river_heights` from `WFL` `river_site_obs`).
   - Warning graphic metadata (`link_image` → `/products/ID[A-Z][0-9]{5}`) and optional image serving/caching (with strict ADR-0001 / no-I/O-in-integration design review).

### Classification Summary Table

| Upstream Ref | Release / Status | Summary | Classification | Target Repo(s) |
|---|---|---|---|---|
| [#476](https://github.com/bremor/bureau_of_meteorology/pull/476) | `v2.0.1` | Round API forecast temps to odd only on exact `.5` ties | **Not Applicable under ADR-0001 / Architecture** | None (FTP précis XML is already integer-rounded; hourly keeps 1 d.p.) |
| [#477](https://github.com/bremor/bureau_of_meteorology/pull/477) | `v2.0.1` | Retry unusable API observation responses & log rejection reason/age | **Not Applicable under ADR-0001 / Architecture** | None (FTP XML observations; missing fields → `None`) |
| [#480](https://github.com/bremor/bureau_of_meteorology/pull/480) | `v2.0.2` | Preserve `None` for `is_daytime` in hourly forecast | **Actionable Bug Fix / Edge Case** | `ha-bom-australia` (`weather.py` omits `is_daytime` altogether, breaking `ForecastCard` night partly-cloudy icons) |
| [#481](https://github.com/bremor/bureau_of_meteorology/pull/481) | `v2.0.2` | Compute forecast sensor `native_value`; handle malformed UV timestamps | **Already Handled in Our Code** *(+ minor defensive hardening)* | `ha-bom-australia` already clean; `bom-weather-api` `_datetime()` should reject naive datetimes for HA timestamp sensors |
| [#483](https://github.com/bremor/bureau_of_meteorology/pull/483) | `v2.0.2` | Restore Day 0 daily forecast icon fallback from hourly | **Not Applicable under ADR-0001 / Architecture** *(+ minor date-only `date_utc` edge case)* | Deliberate divergence (never synthesize missing daily fields; `BomWeather.condition` already prefers hourly); `bom-weather-api` could accept date-only `date_utc` |
| [#488](https://github.com/bremor/bureau_of_meteorology/pull/488) | `v2.0.3` | Map `haze`/`hazy`/`dust`/`dusty` to `cloudy` instead of `fog` | **Actionable Bug Fix / Edge Case** | `ha-bom-australia` (`const.py:84-87` has identical bug) |
| [#489](https://github.com/bremor/bureau_of_meteorology/pull/489) | `v2.0.3` | Allow observation timestamps up to 12 min ahead of clock | **Already Handled in Our Code** / **N/A under ADR-0001** | None (FTP observations & frontend `relativeTime` do not reject future timestamps) |
| [#440](https://github.com/bremor/bureau_of_meteorology/pull/440) | `v2.1.1` | Add 5 native `WeatherEntity` observation properties | **Already Handled in Our Code** | None (`BomWeather` already implements all 5 + `wind_bearing` + `uv_index`) |
| [#433](https://github.com/bremor/bureau_of_meteorology/pull/433) | `v2.1.1` | Warning HTML/text normalisation + revision-aware detail caching & hardening | **Actionable Bug Fix / Edge Case** *(partial)* + **Already Handled** *(core caching)* | Both (`bom-weather-api`: `strip_html` hardening, single-line title, HTTP-date `Retry-After`, revision check; `ha-bom-australia`: detail failure cooldown) |
| [#494](https://github.com/bremor/bureau_of_meteorology/pull/494) | `v2.2.0` | 16 warning families, mixed-`CAN` fix, extended warning details, flood river heights | **Actionable Bug Fix / Edge Case** *(8 missing warning codes)* + **Already Handled** *(mixed `CAN`)* + **Feature / Enhancement Candidate** *(extended details, `short_title`, `river_heights`)* | Both (`bom-weather-api` + `ha-bom-australia` + Lovelace `WarningsCard`) |
| [#495](https://github.com/bremor/bureau_of_meteorology/pull/495) | `v2.2.0` | Log missing observation station 404 once per outage | **Already Handled in Our Code** | None (`DataUpdateCoordinator` deduplication + idempotent Repair issue) |
| [#499](https://github.com/bremor/bureau_of_meteorology/pull/499) | `v2.2.0` | Fix `WeatherBase.async_update()` calling `coordinator.async_refresh()` | **Already Handled in Our Code** | None (`CoordinatorWeatherEntity` uses `async_request_refresh()`) |
| [#459](https://github.com/bremor/bureau_of_meteorology/pull/459) | `v2.3.0` | Avoid `WARNING` log on post-midnight pre-window hourly dates | **Already Handled in Our Code** *(+ minor half-hour TZ edge case)* | `bom-weather-api` logs no warning; note half-hour TZ (`ACDT`/`ACST`) `is_night=None` nuance |
| [#497](https://github.com/bremor/bureau_of_meteorology/pull/497) | `v2.3.0` | Warning image metadata (`/products/ID...`) & optional local PNG caching | **Feature / Enhancement Candidate** | Both (`bom-weather-api` for metadata/fetch; `ha-bom-australia` for display/caching decision) |
| `#472, #478, #485, #491, #492, #493, #500, #501, #502, #504` | `v2.0.1`–`v2.3.0` | Release prep, ruff/release-drafter bumps, README markdownlint | **Maintenance / Deps / Unrelated** | None (`ha-bom-australia` already on `ruff 0.17.8` in `d623c27`) |
| **Open [#496](https://github.com/bremor/bureau_of_meteorology/pull/496)** | Open (Ready) | Optional CAP `binary_sensor` & `active_warnings` sensor for Platinum Weather Card | **Not Applicable / Low Priority** *(exposes `"alert"` phase badge gap in our `WarningsCard`)* | `ha-bom-australia` (`frontend/src/cards/warnings.ts:34` missing `"alert"` phase) |
| **Open [#484](https://github.com/bremor/bureau_of_meteorology/pull/484)** | Open (Draft) | Consolidate daily & hourly weather entities with Repairs deprecation | **Already Handled in Our Code** | None (`BomWeather` has always been consolidated) |
| **Open [#471](https://github.com/bremor/bureau_of_meteorology/pull/471)** | Open (Ready) | Guard non-mapping JSON payloads in `autocomplete_places` | **Already Handled in Our Code** / **N/A under ADR-0001** | None (`_api_get` enforces `isinstance(data, Mapping)` globally; we don't call autocomplete) |
| **Open [#384](https://github.com/bremor/bureau_of_meteorology/pull/384)** | Open (Ready) | README walkthrough for manual install & config flow | **Maintenance / Deps / Unrelated** | None |
| **Open [#265](https://github.com/bremor/bureau_of_meteorology/pull/265)** | Open (Ready) | Breaking consolidation of daily & hourly weather entities | **Already Handled in Our Code** | None (superseded by `#484`; `BomWeather` already consolidated) |

---

## 2. Detailed Release-by-Release & PR-by-PR Analysis (`v2.0.1` → `v2.3.0` + `main`)

### Release `v2.0.1` (2026-12-15)

#### PR #476 — `fix: round forecast temperatures at exact ties`
- **Source:** [PR #476](https://github.com/bremor/bureau_of_meteorology/pull/476) · Merge commit `611c808` (2026-12-15) · Author: `@flcdrg`
- **What upstream changed:** In `PyBoM/api_client.py` (`_round_forecast_temperature`), replaced `decimals.startswith("5")` (which wrongly rounded `1.59` → `1` and `-1.59` → `-1`) with `Decimal` arithmetic that rounds to the odd integer only when `value - floor(value) == Decimal("0.5")`, and uses `ROUND_HALF_UP` otherwise.
- **Comparison to our code:**
  - Under ADR-0001, `bom-weather-api` reads daily `temp_max` and `temp_min` from BoM's official FTP Précis XML (`bom-weather-api/src/bom_weather_api/parsers.py:201-202`), which BoM publishes pre-rounded as integers (e.g. `34`, `23`). We never read `temp_max_cel`/`temp_min_cel` from `/forecasts/daily/{x}/{y}` (`merge_daily_extras` in `parsers.py:428-457` only extracts UV from `daily`).
  - Hourly temperatures (`1hourly`) are preserved to 1 decimal place (`_float(..., 1)` in `parsers.py:782-784`) rather than rounded to integers.
- **Verdict:** **Not Applicable under ADR-0001 / Architecture.** Scope: None.

#### PR #477 — `fix: retry unusable observation responses`
- **Source:** [PR #477](https://github.com/bremor/bureau_of_meteorology/pull/477) · Merge commit `8ca1e7a` (2026-12-15) · Author: `@flcdrg`
- **What upstream changed:** Added `observation_rejection()` in `PyBoM/observation_stations.py` returning a safe reason string and observation age without logging payload values; updated `NewApiCollector._request_observations()` (`PyBoM/new_collector.py`) to retry the primary station up to `MAX_RETRIES` on stale/malformed/null-temperature responses before falling back to nearby stations, and added candidate-summary logging when no alternatives exist.
- **Comparison to our code:**
  - Under ADR-0001, `bom-weather-api` fetches observations from state FTP XML products (`ID{prefix}60920.xml`, `client.py:299-309`, `parsers.py:268-329`), not `/observations/latest/{station_id}`.
  - FTP observations intentionally do **not** reject an observation if `temperature` is `None` or older than 30 min — per `AGENTS.md`, missing fields map cleanly to `None`, and HA `DataUpdateCoordinator` handles transient FTP errors cleanly.
- **Verdict:** **Not Applicable under ADR-0001 / Architecture.** Scope: None.

*Maintenance PRs in `v2.0.1`:* `#472` (`ruff` 0.17.6→0.17.7), `#478` (release prep).

---

### Release `v2.0.2` (2026-12-16)

#### PR #480 — `fix: Preserve unknown daytime in hourly forecast`
- **Source:** [PR #480](https://github.com/bremor/bureau_of_meteorology/pull/480) · Merge commit `1909e66` (2026-12-15) · Author: `@Astute4185` (Fixes `#466`)
- **What upstream changed:** In `weather.py:137`, changed `is_daytime=not data["is_night"]` to `is_daytime=None if data["is_night"] is None else not data["is_night"]` so that when astronomy or timezone data is missing (`is_night is None`), HA does not falsely receive `is_daytime: True`.
- **Comparison to our code:**
  - `bom-weather-api` already preserves `is_night: bool | None = None` cleanly when astronomy or timezone is missing (`parsers.py:739-747`, `_is_night`).
  - **Bug uncovered in `ha-bom-australia`:** Neither `BomWeather._async_forecast_hourly()` (`ha-bom-australia/custom_components/bom_australia/weather.py:339-357`) nor `open_meteo_hourly()` (`weather.py:95-115`) emits `is_daytime` in the returned `Forecast` dicts!
  - Yet HA's `Forecast` TypedDict explicitly defines `is_daytime: bool | None`, and **our own Lovelace `ForecastCard` already depends on it**:
    - `ha-bom-australia/frontend/src/types.ts:104`: `is_daytime?: boolean | null;`
    - `ha-bom-australia/frontend/src/cards/forecast.ts:345`: `<ha-icon .icon=${conditionIcon(hour.condition, hour.is_daytime)} aria-hidden="true"></ha-icon>`
    - `ha-bom-australia/frontend/src/model/weather.ts:27-35`: `NIGHT_ICONS = { partlycloudy: "mdi:weather-night-partly-cloudy", sunny: "mdi:weather-night" }` is only activated when `isDaytime === false`.
  - Consequence: `partlycloudy` (`mostly_sunny`) hourly forecast items after sunset currently show the **daytime** partly-cloudy icon in our own `ForecastCard` (and in any user template/card reading `is_daytime`), because `map_condition` only swaps `sunny ↔ clear-night` (`weather.py:61-68`).
- **Verdict:** **Actionable Bug Fix / Edge Case.**
- **Recommended scope:** `ha-bom-australia` (`weather.py` — emit `is_daytime=None if hour.is_night is None else not hour.is_night` in `_async_forecast_hourly` and `is_daytime=hour.is_day` in `open_meteo_hourly`, plus snapshot/unit test updates).

#### PR #481 — `fix: return computed native values for forecast sensors`
- **Source:** [PR #481](https://github.com/bremor/bureau_of_meteorology/pull/481) · Merge commit `806fddb` (2026-12-15) · Author: `@Astute4185` (Fixes `#468`)
- **What upstream changed:** Consolidated `ForecastSensor.state` logic into `ForecastSensor.native_value` in `sensor.py`, returning timezone-aware `datetime` objects for `SensorDeviceClass.TIMESTAMP` sensors (instead of raw ISO strings), guarding `datetime.strptime` against malformed UV period strings/types, and returning computed `uv_forecast` strings from `native_value`.
- **Comparison to our code:**
  - `ha-bom-australia` already implements `native_value` exclusively (never overrides `state`) in `BomForecastSensor` (`sensor.py:517-522`), returns `datetime | None` directly for `uv_start`, `uv_end`, `sunrise`, `sunset` (`sensor.py:341-379`), truncates `long_text` in `native_value`, and does not synthesize a string `uv_forecast` sensor.
  - **Minor defensive edge case spotted in `bom-weather-api`:** `_datetime()` (`bom-weather-api/src/bom_weather_api/parsers.py:76-82`) returns `datetime.fromisoformat(value)` without verifying `tzinfo is not None`. In Python 3.12+, `datetime.fromisoformat("2026-12-15")` succeeds and returns a **naive** `datetime`. While `date_utc`/`time_utc`/`start_time_utc`/`sunrise`/`sunset` (in `_valid_sun_windows`) explicitly guard `tzinfo is None`, `uv_start`/`uv_end` (`parsers.py:442-443`), `AstroDay.sunrise`/`sunset` (`parsers.py:603-604`), `issued_at`/`expires_at` (`parsers.py:875-876, 919-920`), and `observed_at` (`parsers.py:307`) do not. Passing a naive `datetime` to a Home Assistant `SensorDeviceClass.TIMESTAMP` sensor raises `ValueError` in HA core.
- **Verdict:** **Already Handled in Our Code** *(plus minor defensive hardening candidate in `bom-weather-api`: require `parsed.utcoffset() is not None` in `_datetime()` or a dedicated `_aware_datetime()`)*.

#### PR #483 — `fix: Restore Day 0 hourly forecast icon fallback`
- **Source:** [PR #483](https://github.com/bremor/bureau_of_meteorology/pull/483) · Merge commit `04445d7` (2026-12-16) · Author: `@Astute4185` (Fixes `#479`)
- **What upstream changed:** Added `NewApiPayloadMapper._fill_day_zero_icon()` (`PyBoM/api_client.py:656-696`) so when BoM omits Day 0's daily `icon_code` late at night, Day 0's `icon_descriptor` and `mdi_icon` are filled from the matching current hour (`stamp <= now < stamp + 1h`) in `hourly_forecasts_data`, while setting `current_icon_descriptor = None` so `resolve_condition()` still checks hourly cache freshness. Also explicitly handled **date-only** `date_utc` values (`"2026-12-15"` in addition to `"2026-12-14T16:00:00Z"`).
- **Comparison to our code:**
  - `BomWeather.condition` (`ha-bom-australia/custom_components/bom_australia/weather.py:217-231`) **already** prefers `_current_hour(now)` first and only falls back to `_today` when hourly is unavailable — so the weather entity stays populated late at night.
  - For `DailyForecastDay.icon_code` (from FTP Précis XML, `parsers.py:203`), both `ha-bom-australia/AGENTS.md` (*"a missing value means `None` (unknown), never a guessed value"*) and `bom-weather-api` ADR-0001 (*"`bom-weather-api` never synthesizes missing BoM data"*) explicitly prohibit synthesizing missing BoM fields. Not copying hourly icons onto the daily forecast is therefore **intentional** (and covered by `test_weather.py:86-97` and `docs/upstream-issues.md:9`).
  - **Minor defensive edge case spotted:** `bom-weather-api/src/bom_weather_api/parsers.py:401-403` (`_daily_entries_by_date`) and `parsers.py:597-599` (`parse_astro`) reject date-only `date_utc` strings (e.g. `"2026-12-15"`) because `date_utc.tzinfo is None`. If BoM ever emits date-only `date_utc` values on `/forecasts/daily`, `/forecasts/texts`, or `/forecasts/astro` (as upstream `#483`'s comment notes: *"Date-only API values represent local dates, not UTC midnight"*), our parser would silently skip those days.
- **Verdict:** **Not Applicable under ADR-0001 / Architecture** (deliberate no-synthesis rule for Day 0 daily icon; confirm in `/grill-with-docs` whether date-only `date_utc` fallback should be added in `bom-weather-api`).

*Maintenance PR in `v2.0.2`:* `#485` (release prep).

---

### Release `v2.0.3` (2026-12-17)

#### PR #488 — `fix: don't report haze or dust as fog`
- **Source:** [PR #488](https://github.com/bremor/bureau_of_meteorology/pull/488) · Merge commit `ce04e6a` (2026-12-16) · Author: `@snw-dev` (Fixes `#269`)
- **What upstream changed:** In `const.py:44-55` (`MAP_CONDITION`), changed `"dust"`, `"dusty"`, `"haze"`, and `"hazy"` from `"fog"` to `"cloudy"`, keeping `"fog": "fog"`. In `#269`, users noted Australian prescribed-burn smoke/haze and dust conditions displaying as `"Fog"` in Home Assistant.
- **Comparison to our code:**
  - `ha-bom-australia/custom_components/bom_australia/const.py:84-88` has the exact old mapping:
    ```python
    "hazy": ATTR_CONDITION_FOG,
    "haze": ATTR_CONDITION_FOG,
    "dusty": ATTR_CONDITION_FOG,
    "dust": ATTR_CONDITION_FOG,
    "fog": ATTR_CONDITION_FOG,
    ```
  - `ha-bom-australia/frontend/src/localize/en.ts:91` renders `condition.fog` as `"Fog"` and `condition.cloudy` as `"Cloudy"`. Notably, `docs/upstream-issues.md:19` already listed `#269` under condition mapping fixes, yet left `hazy`/`dusty` mapped to `fog`.
- **Verdict:** **Actionable Bug Fix / Edge Case** (correctness parity decision for `/grill-with-docs`).
- **Recommended scope:** `ha-bom-australia` (`const.py:84-87` + `tests/test_weather.py` + `docs/upstream-issues.md`).

#### PR #489 — `fix: allow observations stamped ahead of the clock`
- **Source:** [PR #489](https://github.com/bremor/bureau_of_meteorology/pull/489) · Merge commit `5df0423` (2026-12-17) · Author: `@snw-dev` (Fixes `#486`)
- **What upstream changed:** In `PyBoM/observation_stations.py:13-53`, raised allowed future timestamp skew (`MAX_FUTURE_OBSERVATION_SKEW`) from `0` seconds to `12 * 60` (`720` s), because some BoM stations stamp `obs.datetime_utc` at the next 10-minute boundary (observed up to ~8m47s ahead of wall clock).
- **Comparison to our code:**
  - Under ADR-0001, `bom-weather-api` uses FTP XML observations (`parsers.py:268-329`) and **never** rejects observations based on `observed_at` age or future skew.
  - Verified `ha-bom-australia` frontend `relativeTime()` (`frontend/src/ha/format.ts:69-79`): uses `Intl.RelativeTimeFormat` on signed `seconds` without throwing (formats future stamps gracefully as `"in N minutes"`).
- **Verdict:** **Already Handled in Our Code / Not Applicable under ADR-0001.** Scope: None.

*Maintenance PR in `v2.0.3`:* `#491` (release prep).

---

### Release `v2.1.0` / `v2.1.1` (2026-12-18)

*(Note: `v2.1.0` had a broken release artifact; `v2.1.1` re-released the exact same two feature PRs plus `#492`.)*

#### PR #440 — `feat: extend native weather entity properties`
- **Source:** [PR #440](https://github.com/bremor/bureau_of_meteorology/pull/440) · Merge commit `6bdb65e` (2026-12-18) · Author: `@Astute4185` (Relates to `#417`)
- **What upstream changed:** Exposed 5 observation properties on `WeatherBase` (`weather.py:176-211`): `native_apparent_temperature`, `native_dew_point`, `native_pressure` (+ `UnitOfPressure.HPA`), `native_visibility` (+ `UnitOfLength.KILOMETERS`), and `native_wind_gust_speed` (strictly current gust, not daily max gust fallback).
- **Comparison to our code:**
  - **100% Already Implemented in `ha-bom-australia`!** `BomWeather` (`ha-bom-australia/custom_components/bom_australia/weather.py:139-145, 233-286`) already exposes all five properties with matching units (plus `wind_bearing` and `uv_index`), and `native_wind_gust_speed` (`weather.py:265-266`) already returns `self._observation.wind_gust` strictly (separate from `obs.wind_gust_max`), with imperial visibility conversion tested in `tests/test_weather.py:100-118`.
- **Verdict:** **Already Handled in Our Code.** Scope: None.

#### PR #433 — `Add optional V2 warning enrichment and improve warning attribute formatting`
- **Source:** [PR #433](https://github.com/bremor/bureau_of_meteorology/pull/433) · Merge commit `c07dc43` (2026-12-18) · Author: `@Astute4185` (19 files, +2,004 / −59)
- **What upstream changed:**
  1. **HTML/text sanitisation & normalisation** (`PyBoM/warning_parser.py`, `PyBoM/warning_mapper.py`):
     - Applies HTML stripping and entity decoding to base warning list fields (`title`, `sub_title`, `area_summary`, `phenomena_summary`) and detail fields (`summary`, `weather_situation`).
     - Collapses `title`/`sub_title` onto a single line (`" ".join(cleaned.split())`), fixing multi-paragraph titles like `<p>Severe Thunderstorm Warning</p> <p>for HEAVY RAINFALL</p>`.
     - Ignores `<script>`, `<style>`, `<template>`, `<noscript>`, `<svg>`.
     - Preserves `<ul>`/`<ol>` bullet points (`• `), numbered lists (`1. `, `start`, `value`, `reversed`), and nested indentation (capped at depth 32).
     - Catches `AssertionError` from `HTMLParser` on malformed declarations and drops fields where raw `<tag` markup survives.
  2. **Revision-aware warning enrichment & transport hardening** (`PyBoM/warning_enrichment.py`, `PyBoM/warning_details_api.py`):
     - Validates that the detail payload's `ref.product.number`, `warning.id`, and `meta.issue_datetime_utc` match the list item's `(id, issued_at)` revision before caching (`details_match_revision`).
     - Caches parsed details per `(product_id, issued_at)` with `MAX_REVISIONS = 128`, `MAX_REQUESTS = 4` per refresh (round-robin cursor), `REFRESH_TIMEOUT = 20s`, `MAX_TEXT_CHARS = 32_768`, and `FAILURE_COOLDOWN = 900s`.
     - Suspends enrichment on HTTP `401`/`403` (sticky) and `429`/`503` (honouring numeric AND HTTP-date `Retry-After`).
     - Sets `Accept-Encoding: identity` and `auto_decompress=False` on warning detail requests.
     - Exposes `enrichment_status` (`complete` / `unavailable` / `not_applicable`) and makes detail fetching opt-in via config flow (`warning_enrichment`, default `False`).
- **Comparison to our code:**
  - **Already handled:**
    - `ha-bom-australia` `BomWarningsCoordinator` (`coordinator.py:303-336`) already caches warning messages per `(warning.id, warning.issued_at)`, prunes obsolete revisions on each refresh, caps concurrency at `MAX_CONCURRENT_WARNING_FETCHES = 5`, and isolates detail `BomError`s from the base list.
    - `bom-weather-api` `BomClient._api_get` (`client.py:194-226`) already sets `allow_redirects=False`, bounds response bytes (`MAX_API_RESPONSE_BYTES = 2 MiB` via `_read_bounded` over streamed chunks), rejects `NaN`/`Infinity`, and validates `^ID[A-Z][0-9]{5}$` (`client.py:72, 543`).
    - `bom-weather-api` `strip_html()` (`models.py:26-89`) already strips HTML from `title`, `summary`, `situation`, `advice`, `instruction` and skips `script`/`style`/`svg`.
  - **Concrete gaps uncovered in our code:**
    1. **`strip_html()` gaps (`bom-weather-api/src/bom_weather_api/models.py:26-89`):**
       - Does not skip `<template>` or `<noscript>`.
       - Multi-paragraph warning `title` (e.g. `<p>Severe Thunderstorm Warning</p><p>for HEAVY RAINFALL</p>`) becomes `"Severe Thunderstorm Warning\n\nfor HEAVY RAINFALL"` instead of a single line (rendered directly in `WarningsCard` `<h3 class="title">`, `frontend/src/cards/warnings.ts:165`).
       - `<ul>`/`<ol>`/`<li>` items lose bullet/number markers and become blank-line-separated paragraphs (`models.py:38` treats `li` as a block tag adding `\n\n`).
       - Does not catch `AssertionError` from `HTMLParser.feed()`, and `_parse()` (`client.py:598-602`) only catches `(KeyError, TypeError, AttributeError, ValueError)`.
    2. **Detail-fetch failure cooldown & revision verification (`bom-weather-api` + `ha-bom-australia`):**
       - `BomWarningsCoordinator._fetch()` (`coordinator.py:322-331`) does not record a failure cooldown when `get_warning()` raises `BomError` — a single failing warning ID will be re-requested on every 5-minute poll indefinitely.
       - Neither `BomClient.get_warnings(details=True)` (`client.py:517-540`) nor `BomWarningsCoordinator` checks that `WarningDetails.issued_at == warning.issued_at` before caching under `(warning.id, warning.issued_at)` (risking caching a stale CDN detail response under a newer revision key).
       - `bom-weather-api` `_retry_after()` (`client.py:591-595`) only parses integer seconds (`int(headers["Retry-After"])`), ignoring RFC 9110 HTTP-date `Retry-After` headers, and only reads `Retry-After` on HTTP `429` (not `503`).
- **Verdict:** **Actionable Bug Fix / Edge Case** (for `strip_html` hardening, single-line title, revision check, `Retry-After` HTTP-date, and detail failure cooldown); core caching is **Already Handled**. (We do *not* need an opt-in config toggle for warning details because `ha-bom-australia` ships `WarningsCard` expecting messages and already fetches details once per revision.)
- **Recommended scope:** Both `bom-weather-api` (`models.py`, `parsers.py`, `client.py`) and `ha-bom-australia` (`coordinator.py`).

*Maintenance PRs in `v2.1.1`:* `#492` (4 lines README markdownlint fix), `#493` (release prep).

---

### Release `v2.2.0` (2026-12-21)

#### PR #494 — `Warning Extended Details, Flood Table Mapping and Expanded Warning Classification`
- **Source:** [PR #494](https://github.com/bremor/bureau_of_meteorology/pull/494) · Merge commit `9203709` (2026-12-20) · Author: `@Astute4185` (10 files, +1,243 / −99)
- **What upstream changed:**
  1. **Expanded warning classification to 16 official BoM warning families** (`PyBoM/warning_mapper.py:11-88`), sourced from the BoM Warning Products User Guide & Spatial Data User Guide, adding `short_title`, `icon` (`mdi:*`), and `warning_url` (currently only for verified routes `severe_thunderstorm_warning` and `marine_wind_warning`):
     - `WBU` (`bushwalkers_weather_alert`), `WCH` (`coastal_hazard_warning`), `WFW` (`fire_weather_warning`), `WFL` (`flood_warning`), `WFT` (`flood_watch`), `WFR` (`frost_warning`), `WHS` (`hazardous_surf_warning`), `WHW` (`heatwave_warning`), `WMS` (`marine_wind_warning`), `WOW` (`ocean_wind_warning`), `WRW` (`road_weather_alert`), `WST`/`STW` (`severe_thunderstorm_warning`), `WSW`/`SWW` (`severe_weather_warning`), `WSG` (`sheep_graziers_warning`), `WTC` (`tropical_cyclone_warning`), `WTW` (`tsunami_warning`).
  2. **Mixed-cancellation lifecycle fix** (`warning_mapper.py:182-192`): Stopped classifying a warning as `"cancelled"` when `severity_code` contains both active codes and `"CAN"` (e.g. `["SEV", "CAN"]`); now requires `all(code == "CAN" for code in severity)` (or `severity == "CAN"`).
  3. **Extended warning detail extraction** (`PyBoM/warning_parser.py:290-367`): Extracts `summary`, `weather_situation`, `details` (from per-section `for_text`, `area_summary`, `flood_status`, `prediction`), `safety_advice` (from `warning.advice` stripping redundant `"Safety Advice:"` heading + `advice_contact` + `instruction`), `next_issue`, `validity_period` (`validity_text`), and `reference_links` (bounded HTTPS links from `<a href>` and text).
  4. **Structured flood river heights** (`PyBoM/warning_river_heights.py`, +107 lines): For `WFL` warnings, parses sections with `section.type == "WFL"`, single `river_site_obs` row, and single `aac:river_obs_site` geocode into `{location, height, unit: "m", tendency?, observation_time?}`.
- **Comparison to our code:**
  1. **8 missing warning families — REAL BUG in `bom-weather-api` + `ha-bom-australia`:**
     - `bom-weather-api/src/bom_weather_api/const.py:90-101` only maps **8** families (`WST`/`STW`, `WSW`/`SWW`, `WFL`, `WHW`, `WMS`, `WOW`, `WFW`, `WSG`).
     - The remaining 8 (`WBU`, `WCH`, `WFT`, `WFR`, `WHS`, `WRW`, `WTC`, `WTW`) pass through unmapped as raw 3-letter codes (`parsers.py:844`).
     - In `ha-bom-australia/frontend/src/model/weather.ts:106-118`, `warningIcon(type)` checks `value.includes("flood")`, `"cyclone"`, `"surf"`, `"tsunami"`, `"frost"`, etc. Because `"WTC"`, `"WTW"`, `"WFT"`, `"WHS"`, `"WFR"` do not contain those English substrings, **Tropical Cyclone, Tsunami, Flood Watch, Hazardous Surf, and Frost warnings all fail to match their icons** and fall back to generic `mdi:alert-outline`! (And `WBU`/`WRW`/`WCH` also lack icon branches in `warningIcon()`.)
     - Additionally, `parse_warnings` (`parsers.py:871`) always sets `short_title=None`, even though `WeatherWarning.short_title` exists (`models.py:322`), `BomWarningsSensor` exports it (`sensor.py:610`), and `WarningsCard` uses it (`frontend/src/cards/warnings.ts:154, 160`).
  2. **Mixed-`CAN` lifecycle — Already Handled!**
     - `bom-weather-api/src/bom_weather_api/parsers.py:863-866` already checks `bool(severity_codes) and all(code == "CAN" for code in severity_codes)`! (Minor hardening: line `854-860` only handles `isinstance(raw_severities, list)`; accepting a bare `str` `"CAN"` too is a 2-line safeguard.)
  3. **Extended warning details — Feature Candidate (verified against our own live fixture!):**
     - `bom-weather-api/src/bom_weather_api/parsers.py:893-921` (`parse_warning_details`) currently reads ONLY `section.summary` and `section.situation`, falling back to `warning.advice`/`instruction` **only** `if not parts:`.
     - Verified on our own live fixture `bom-weather-api/tests/fixtures/api/warning_detail.json` (`IDQ21013` Brisbane Heatwave Warning): it contains `advice` (4 paragraphs of safety advice), `instruction` (QLD Health HTTPS link), `validity_text`, `next_issue`, and `info[0].for_text` + `area_summary` — **all of which are currently discarded** because `info[2].summary` is non-empty!
     - Also note `ha-bom-australia/custom_components/bom_australia/const.py:73` truncates `message` to `MAX_WARNING_MESSAGE_LENGTH = 4000` (`sensor.py:619`), and `BomWarningsSensor._unrecorded_attributes = frozenset({"warnings"})` (`sensor.py:589`) keeps warning payloads out of Recorder.
  4. **Flood river heights (`river_heights`) — Feature Candidate:**
     - Not currently parsed in `bom-weather-api` or rendered in `WarningsCard`.
- **Verdict:**
  - **Actionable Bug Fix / Edge Case:** Add the 8 missing BoM warning type mappings in `bom-weather-api` `const.py` (+ `warningIcon()` updates in `ha-bom-australia` frontend if needed).
  - **Already Handled:** Mixed-`CAN` cancellation logic.
  - **Feature / Enhancement Candidate:** Canonical `short_title`, structured extended warning fields (`safety_advice`, `details`/affected areas, `next_issue`, `validity_period`, `reference_links`, `warning_url`), and `river_heights` flood table.
- **Recommended scope:** Both `bom-weather-api` and `ha-bom-australia` (plus Lovelace `WarningsCard`).

#### PR #495 — `fix: log a missing observation station's 404 once per outage`
- **Source:** [PR #495](https://github.com/bremor/bureau_of_meteorology/pull/495) · Merge commit `afb3786` (2026-12-21) · Author: `@olliemaller` (Fixes `#490`)
- **What upstream changed:** Added `self._missing_station` tracking in `NewApiCollector` (`PyBoM/new_collector.py:92, 183-195`) so repeated 404s for the same station log at `WARNING` once per outage and `DEBUG` thereafter, resetting once the station responds again.
- **Comparison to our code:**
  - `ha-bom-australia` `BomObservationCoordinator` (`coordinator.py:210-247`) subclasses HA's `TimestampDataUpdateCoordinator`: HA core natively logs `Error fetching ...` **once** on failure transition and once on recovery, and `ir.async_create_issue(..., self._issue_id)` (`coordinator.py:231-243`) is idempotent and automatically cleared on recovery (`coordinator.py:245`).
- **Verdict:** **Already Handled in Our Code.** Scope: None.

#### PR #499 — `fix: refresh weather coordinator on manual update`
- **Source:** [PR #499](https://github.com/bremor/bureau_of_meteorology/pull/499) · Merge commit `0011053` (2026-12-21) · Author: `@flcdrg` (Fixes `#498`)
- **What upstream changed:** Fixed a 1-line bug in `weather.py:273` where `WeatherBase.async_update()` called `await self.coordinator.async_update()` (non-existent method → `AttributeError` on `homeassistant.update_entity`) instead of `await self.coordinator.async_refresh()`.
- **Comparison to our code:**
  - `BomWeather` (`ha-bom-australia/custom_components/bom_australia/weather.py:127-135`) inherits from HA's `CoordinatorWeatherEntity`, whose `async_update()` (verified in `.venv`) calls `await self.coordinator.async_request_refresh()` (and skips disabled entities).
- **Verdict:** **Already Handled in Our Code.** Scope: None.

*Maintenance PR in `v2.2.0`:* `#500` (release prep).

---

### Release `v2.3.0` (2026-12-22)

#### PR #459 — `fix(api_client): avoid warning on pre-window post-midnight hourly dates`
- **Source:** [PR #459](https://github.com/bremor/bureau_of_meteorology/pull/459) · Merge commit `aeeb5d6` (2026-12-22) · Author: `@inanitynoupcase` (Fixes `#453`)
- **What upstream changed:** Right after local midnight, BoM's `/forecasts/1hourly` feed still includes trailing hour(s) for the previous local date after `/forecasts/astro` has already rolled over to the new day. Upstream previously logged a `WARNING` on every refresh during the rollover; `#459` downgrades `local_date < first_astro_date` to `DEBUG` while keeping `is_night = None`.
- **Comparison to our code:**
  - `bom-weather-api` `_is_night()` (`parsers.py:739-747`) returns `None` silently when `when.astimezone(tz).date()` is not in `sun_windows` — **zero log spam**.
  - **Subtle half-hour timezone edge case (`ACDT`/`ACST` — Adelaide, Darwin, Broken Hill):**
    - In `weather.py:224-226` (`BomWeather.condition`), when `hour.is_night is None`, we fall back to `not sun.is_up(self.hass, now)` — handled properly.
    - In `weather.py:322` (`_async_forecast_hourly`), `start = dt_util.utcnow() - timedelta(hours=1)` drops a 23:00 hour at `00:00` in whole-hour timezones (`AEST`/`AEDT`/`AWST`), **but** in `+09:30`/`+10:30` timezones BoM's UTC-aligned hourly points fall at `:30` local (`23:30`), so between `00:00` and `00:30` local time the `23:30` previous-day point is still emitted with `is_night=None`. Calling `map_condition("sunny", is_night=None)` returns `"sunny"` (not `"clear-night"`), because `map_condition` (`weather.py:64`) only swaps when `is_night` is truthy. Minor edge case (affects only 30 minutes/night in SA/NT/Broken Hill when astro rolls over ahead of 1hourly).
- **Verdict:** **Already Handled in Our Code** (no log spam; minor half-hour TZ edge case noted for completeness). Scope: None unless desired.

#### PR #497 — `Add Warning Image Metadata and Optional Local Image Caching`
- **Source:** [PR #497](https://github.com/bremor/bureau_of_meteorology/pull/497) · Merge commit `0b9bee7` (2026-12-22) · Author: `@Astute4185` (19 files, +1,246 / −3)
- **What upstream changed:**
  - **Metadata extraction** (`PyBoM/warning_parser.py:369-390`): Reads `section.link_image` matching `^/products/ID[A-Z][0-9]{5}$` (max 8 per warning, deduplicated) and emits `images: [{"sequence": 1, "url": "https://api.bom.gov.au/apikey/v1/products/ID...", "content_type": "image/png"}]`.
  - **Image transport** (`PyBoM/warning_details_api.py:92-129`): Fetches validated `/products/ID...` URLs with `Accept-Encoding: identity`, `allow_redirects=False`, `auto_decompress=False`, `image/png` check, 5s timeout, 2 MiB max.
  - **Optional local image cache** (`PyBoM/warning_images.py`, `__init__.py`, `config_flow.py`): Opt-in (`warning_image_cache`, default `False`, gated behind `warning_enrichment`). Saves SHA-256 content-addressed PNGs (magic header `\x89PNG\r\n\x1a\n` checked) under `<media_dir>/bureau_of_meteorology/<sha256(entry_id)>/<sha256(body)>.png` with atomic writes, 64 MiB / 128-file limits, 8 downloads/refresh, 900s cooldown, and cleanup on disable/unload/remove; adds `local_url: "/media/..."` and `cache_status` to each image entry.
  - **Caveats explicitly noted in PR #497's own description:** Cache index is in-memory only (not persisted across restarts), no conditional HTTP requests (`ETag`/`If-None-Match`), and `/media/...` URLs require HA authentication/signed URLs in frontend cards.
- **Comparison to our code:**
  - Neither `bom-weather-api` nor `ha-bom-australia` currently extracts `link_image` or fetches `/products/ID...` graphics.
  - **Important architectural constraints in our repos:**
    - `ha-bom-australia/AGENTS.md`: **Never do I/O in the integration** — any HTTP fetch of `/products/ID...` MUST live in `bom-weather-api` (e.g., `BomClient.get_product_image(product_id)` with honest `bom-weather-api/{version}` UA, never browser spoofing).
    - Direct browser `<img src="https://api.bom.gov.au/apikey/v1/products/...">` from a Lovelace card may hit CORS/WAF issues depending on browser headers, whereas local disk caching into `/media/` has lifecycle, disk-management, and signed-URL complexity (alternatively, an authenticated HA HTTP view or `ImageEntity` avoids raw `/media/` paths).
- **Verdict:** **Feature / Enhancement Candidate** (metadata extraction in `bom-weather-api` is trivial; local caching / rendering in `ha-bom-australia` needs an explicit `/grill-with-docs` tradeoff decision).
- **Recommended scope:** Both (`bom-weather-api` for metadata/fetch; `ha-bom-australia` + `WarningsCard` if adopted).

*Maintenance PRs in `v2.3.0`:* `#501` (`release-drafter` 7→8), `#502` (`ruff` 0.17.7→0.17.8 — already done in `ha-bom-australia` `d623c27`), `#504` (release prep).

### Post-`v2.3.0` Commits on `main`
- Checked via `gh api 'repos/bremor/bureau_of_meteorology/compare/v2.3.0...main'`: **`ahead_by: 0`** — no commits on `main` after `v2.3.0` (`4df37d1`).

---

## 3. Complete Open Pull Requests Audit (`bremor/bureau_of_meteorology/pulls`)

Paginated query (`state=open&per_page=100`) returned **5 open pull requests** total as of 2026-12-23:

| PR | Title | Author | Status | Created | Updated | Verdict |
|---|---|---|---|---|---|---|
| [#496](https://github.com/bremor/bureau_of_meteorology/pull/496) | Add CAP warning sensors to support Platinum Weather Card | `@BJReplay` | Ready | 2026-12-20 | 2026-12-21 | **Not Applicable / Low Priority** *(surfaces `"alert"` phase badge gap in our `WarningsCard`)* |
| [#484](https://github.com/bremor/bureau_of_meteorology/pull/484) | feat: consolidate weather entities with staged hourly deprecation | `@Astute4185` | **Draft** | 2026-12-16 | 2026-12-22 | **Already Handled in Our Code** |
| [#471](https://github.com/bremor/bureau_of_meteorology/pull/471) | fix: handle non-mapping autocomplete responses in place search | `@bycorekci` | Ready | 2026-12-14 | 2026-12-14 | **Already Handled / N/A under ADR-0001** |
| [#384](https://github.com/bremor/bureau_of_meteorology/pull/384) | Walk through installing the integration and adding a forecast location | `@felix-windsor` | Ready | 2026-12-09 | 2026-12-22 | **Maintenance / Docs / Unrelated** |
| [#265](https://github.com/bremor/bureau_of_meteorology/pull/265) | Combine Daily and Hourly Forecast into one entity | `@sh-nguyen` | Ready | 2025-11-24 | 2026-12-11 | **Already Handled in Our Code** |

### Detailed Open PR Analysis

#### Open PR #496 — `Add CAP warning sensors to support Platinum Weather Card`
- **URL:** https://github.com/bremor/bureau_of_meteorology/pull/496 · Author: `@BJReplay` · 13 files (+492 / −14)
- **What it changes:** Adds optional `CapWarningsBinarySensor` (`binary_sensor.py`, `BinarySensorDeviceClass.SAFETY`) and `ActiveWarningsSensor` (`sensor.py`), plus `cap_warnings.py` which filters active non-expired warnings (`ACTIVE_PHASES = {"alert", "active", "new", "renewal", "update"}`), ranks them by `SEVERITY_RANK = {"EXT": 4, "SEV": 3, "MOD": 2, "MIN": 1}`, and emits CAP attributes (`awareness_type`, `awareness_level`, `event`, `headline`, `expires`, `description`, `warning_count`, `active_warnings`) for Platinum Weather Card.
- **Review findings & caveats:**
  - `cap_warnings.py` only maps 3 of 16 warning types (`heatwave_warning`, `fire_weather_warning`, `marine_wind_warning` — all others become `"0; unknown"`), omits `"upgrade"`/`"downgrade"`/`"final"` from `ACTIVE_PHASES`, and duplicates the full `active_warnings` list onto two extra entities without `_unrecorded_attributes`.
  - In PR comments (2026-12-21), both `@Astute4185` and the author (`@BJReplay`) noted it should not be merged as-is because regional BoM warnings can have mixed active/cancelled sub-areas and duplicating warning lists bloats Recorder.
- **Comparison to our code:**
  - `ha-bom-australia` already excludes cancelled warnings in `bom-weather-api` (`parsers.py:878-879`), ships its own native `WarningsCard` (`custom:bom-australia-warnings-card`), and excludes `warnings` from Recorder (`sensor.py:589`).
  - **Real gap surfaced in our `WarningsCard`:** Seeing `ACTIVE_PHASES` include `"alert"` highlighted that `bom-weather-api`'s `parse_warnings()` maps `apikey/v1`'s `"issue_type": "Alert"` (confirmed in our live fixture `bom-weather-api/tests/fixtures/api/warnings_list.json`) to `phase="alert"`, **yet `ha-bom-australia/frontend/src/cards/warnings.ts:34` (`PHASES`) and `frontend/src/localize/en.ts:53-58` only recognize legacy phases (`new`, `update`, `renewal`, `upgrade`, `downgrade`, `final`) — NOT `"alert"`!** As a result, `apikey/v1` `"Alert"` warnings currently render no phase badge in `WarningsCard`.
  - Also worth checking in `/grill-with-docs`: whether `parse_warnings()` should filter already-expired warnings (`expires_at <= now`) or continue trusting BoM's `/warnings/list` membership (remembering `parsers.py` is pure/synchronous — any expiry check would belong in `ha-bom-australia` or take an explicit `now`).
- **Verdict:** **Not Applicable / Low Priority** for CAP entities; **Actionable Bug Fix / Edge Case** for `"alert"` phase support in `ha-bom-australia` `WarningsCard`.

#### Open PR #484 — `feat: consolidate weather entities with staged hourly deprecation` (Draft)
- **URL:** https://github.com/bremor/bureau_of_meteorology/pull/484 · Author: `@Astute4185` · 8 files (+425 / −24)
- **What it changes:** Enables `FORECAST_DAILY | FORECAST_HOURLY` on upstream's `WeatherDaily`, stops creating `WeatherHourly` for new entries, retains existing registered `WeatherHourly` entities during a ≥6-month deprecation window, and creates entry-scoped Repairs issues (`weather_deprecation.py`).
- **Comparison to our code:** `ha-bom-australia` (`weather.py:145-147`) has always exposed a single consolidated `BomWeather` entity supporting both `FORECAST_DAILY` and `FORECAST_HOURLY`.
- **Verdict:** **Already Handled in Our Code.** Scope: None.

#### Open PR #471 — `fix: handle non-mapping autocomplete responses in place search`
- **URL:** https://github.com/bremor/bureau_of_meteorology/pull/471 · Author: `@bycorekci` · 2 files (+11 / −0) (Fixes `#465`)
- **What it changes:** Adds `if not isinstance(response, dict): return []` in `PyBoM/places.py:search_places()` so a `null` or `list` JSON response from `/locations/places/autocomplete` doesn't raise `AttributeError`.
- **Comparison to our code:**
  - Under ADR-0001, `bom-weather-api` never calls `/locations/places/autocomplete` (town discovery uses FTP `IDM00013.dbf`).
  - Furthermore, `BomClient._api_get()` (`bom-weather-api/src/bom_weather_api/client.py:224-225`) enforces `if not isinstance(data, Mapping): raise BomParseError(...)` on **every** `apikey/v1` response globally, so non-mapping JSON payloads can never cause `AttributeError`.
- **Verdict:** **Already Handled in Our Code / Not Applicable under ADR-0001.** Scope: None.

#### Open PR #384 — `Walk through installing the integration and adding a forecast location`
- **URL:** https://github.com/bremor/bureau_of_meteorology/pull/384 · Author: `@felix-windsor` · 1 file (`README.md`, +13 / −7)
- **What it changes:** Updates upstream `README.md` manual install and config-flow walkthrough steps.
- **Verdict:** **Maintenance / Docs / Unrelated.** Scope: None.

#### Open PR #265 — `Combine Daily and Hourly Forecast into one entity`
- **URL:** https://github.com/bremor/bureau_of_meteorology/pull/265 · Author: `@sh-nguyen` · 1 file (`weather.py`, +23 / −56)
- **What it changes:** Earlier un-staged consolidation replacing `WeatherDaily`/`WeatherHourly` with `BoMWeather` and immediately deleting `*_hourly` from the entity registry (superseded in approach by draft PR `#484`).
- **Comparison to our code:** `ha-bom-australia` already has a single consolidated `BomWeather` entity (`weather.py:127-147`).
- **Verdict:** **Already Handled in Our Code.** Scope: None.

---

## 4. Recommended Discussion Agenda for `/grill-with-docs`

### A. Clear Bug Fixes & Correctness Parity Items (High Confidence)

1. **Map all 16 official BoM warning families (`bom-weather-api` + `ha-bom-australia`)** *(from `#494`)*
   - Add the 8 missing codes (`WBU`, `WCH`, `WFT`, `WFR`, `WHS`, `WRW`, `WTC`, `WTW`) to `WARNING_TYPES` (`bom-weather-api/src/bom_weather_api/const.py:90-101`).
   - Verify `warningIcon()` in `ha-bom-australia/frontend/src/model/weather.ts:106-118` covers all 16 canonical types (currently missing explicit mappings for `bushwalkers_weather_alert`, `coastal_hazard_warning`, `road_weather_alert`, `severe_weather_warning`).
   - Decide whether `WeatherWarning.short_title` should be populated from canonical family titles (e.g. `"Tropical Cyclone Watch/Warning"`) rather than always `None` (`parsers.py:871`), noting `WarningsCard` renders a `short_title` badge whenever `short_title !== title`.
2. **Emit `is_daytime` on hourly `Forecast` entries (`ha-bom-australia`)** *(from `#480`)*
   - Add `is_daytime=None if hour.is_night is None else not hour.is_night` in `BomWeather._async_forecast_hourly()` (`weather.py:339-357`) and `is_daytime=hour.is_day` in `open_meteo_hourly()` (`weather.py:95-115`).
   - Fixes `ForecastCard` nighttime `partlycloudy` icons (`mdi:weather-night-partly-cloudy`) and preserves `None` when astronomy data is missing.
3. **Remap `haze`/`hazy`/`dust`/`dusty` from `fog` to `cloudy` (`ha-bom-australia`)** *(from `#488` / `#269`)*
   - Update `CONDITION_MAP` (`const.py:84-87`) so Australian haze/smoke/dust forecasts do not report `"Fog"` (keeping `"fog": ATTR_CONDITION_FOG`).
4. **Add `"alert"` warning phase to `WarningsCard` (`ha-bom-australia`)** *(surfaced by `#496`)*
   - Add `"alert"` to `PHASES` (`frontend/src/cards/warnings.ts:34`) and `"warnings.phase.alert": "Alert"` to `frontend/src/localize/en.ts` so `apikey/v1` `"Alert"` warnings show a phase badge.
5. **Harden `strip_html()`, timestamp parsing, and warning detail caching (`bom-weather-api` + `ha-bom-australia`)** *(from `#433`, `#481`, `#483`)*
   - `bom-weather-api`:
     - Skip `<template>`/`<noscript>`, guard `HTMLParser.feed()` against `AssertionError`, collapse warning `title` to single line, and preserve `<ul>`/`<ol>` bullet/number formatting in `strip_html()`.
     - Reject naive datetimes in `_datetime()` (protecting HA `TIMESTAMP` sensors) while optionally accepting date-only `date_utc` (`YYYY-MM-DD`) in `_daily_entries_by_date()` and `parse_astro()`.
     - Support bare string `severity_code` (`"CAN"`) in `parse_warnings()`.
     - Parse RFC 9110 HTTP-date `Retry-After` headers (in addition to integer seconds) and read `Retry-After` on HTTP `503` as well as `429`.
     - Verify `WarningDetails.issued_at == warning.issued_at` (when both present) before caching details under `(id, issued_at)`.
   - `ha-bom-australia`:
     - Add per-revision failure cooldown in `BomWarningsCoordinator` (`coordinator.py:303-336`) so a broken warning detail endpoint is not re-polled every 5 minutes.

### B. Feature & Enhancement Decisions (Require Product / Architecture Tradeoffs)

1. **Extended warning details (`safety_advice`, `details`/affected areas, `next_issue`, `validity_period`, `reference_links`, `warning_url`)** *(from `#494`)*
   - *Tradeoff:* Our own live `IDQ21013` fixture proves BoM sends valuable `advice`, `instruction`, `area_summary`, `validity_text`, and `next_issue` that `parse_warning_details` currently drops whenever `summary`/`situation` exists. Should `bom-weather-api` expose these as structured optional fields on `WarningDetails`/`WeatherWarning` (cleanest API) or append them into `message` (risks hitting `MAX_WARNING_MESSAGE_LENGTH = 4000`)? Note: `WarningsCard` would also need thoughtful collapsible UI so cards stay compact.
2. **Structured flood river heights (`river_heights`)** *(from `#494`)*
   - *Tradeoff:* High real-world value for Australian flood warnings (`WFL`), clean frozen dataclass (`RiverHeight`) in `bom-weather-api`, zero extra HTTP requests (already inside `/warnings/warning/{id}`). Requires verifying real `WFL` payload fixtures and designing a compact table in `WarningsCard`.
3. **Warning image metadata & optional graphic display/caching** *(from `#497`)*
   - *Tradeoff:*
     - *Option 1 (Skip):* Keep warnings text-only; zero storage/auth complexity.
     - *Option 2 (Metadata only in `bom-weather-api`):* Parse `link_image` (`/products/ID...`) into `WarningDetails.image_ids` / `images` without downloading binaries.
     - *Option 3 (Full image support):* Add `BomClient.get_product_image(product_id)` in `bom-weather-api` (strictly adhering to ADR-0001 honest UA + no-I/O-in-integration) and decide between an authenticated HA HTTP proxy view / `ImageEntity` vs `/media/` disk caching (avoiding PR `#497`'s unpersisted-index and `/media/` auth pitfalls).
4. **Confirm deliberate non-adoption items**
   - Day-0 daily icon fallback from hourly (`#483`): confirm keeping strict no-synthesis policy (`BomWeather.condition` already uses hourly first).
   - CAP `binary_sensor` / `active_warnings` (`#496`): confirm declining Platinum Weather Card CAP duplication since `ha-bom-australia` ships native Lovelace cards and maintains strict Recorder hygiene.

### C. Cross-Repo Split & Release Coordination

| Repo | Proposed Scope | Notes |
|---|---|---|
| **`bom-weather-api`** (`v0.3.1` or `v0.4.0` depending on additive model fields) | 16 warning families (+ optional canonical `short_title`), `strip_html` hardening & list formatting, aware `_datetime` + date-only `date_utc`, HTTP-date `Retry-After`, detail revision check; optionally extended `WarningDetails` fields, `RiverHeight`, and `image_ids`/`get_product_image()`. | Must keep `mypy --strict` and **100% coverage** (`fail_under = 100`). Export any new public models from `__init__.py`. |
| **`ha-bom-australia`** (`v2026.12.2` / `v2027.1.0`) | Bump `bom-weather-api` pin identically in `manifest.json` and `pyproject.toml`; emit `is_daytime` in `weather.py`; remap `haze`/`dust` → `cloudy` in `const.py`; add warning detail failure cooldown in `coordinator.py`; update `WarningsCard` (`"alert"` phase, 16 warning icons, plus any chosen extended-detail/river-height/image UI). | Rebuild frontend bundle (`script/check-frontend`), update syrupy snapshots (`script/test --snapshot-update`), keep coverage ≥ 95%, test locally via `BOM_API_PATH=../bom-weather-api script/test`. |

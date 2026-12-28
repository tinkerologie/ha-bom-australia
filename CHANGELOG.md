# Changelog

All notable changes to this project are documented in this file. The format
is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project uses Home Assistant style versions (`YYYY.M.PATCH`).

## [Unreleased]

## [2026.12.3] - 2026-12-28

### Added

- Exposed BoM's original warning `type_code` (such as `"WCH"` or legacy `"STW"`)
  and HTTPS-validated, bounded Warning Graphic `images` metadata (`id`, `url`,
  `content_type`) on each item in the warnings sensor's unrecorded `warnings`
  attribute.
- Added `"country": "AU"` metadata to `hacs.json`.

### Changed

- Updated `bom-weather-api` to `0.5.0` (preserving raw warning `type_code`,
  capping FTP downloads at 16 MiB, and bounding DBF location parsing by file
  size).
- `BomDailyForecastCoordinator` now retains recently fetched optional Forecast
  Extras (UV, sunrise/sunset, and extended text — excluding fire danger) in
  atomic source groups for up to 1 hour (non-extending TTL) when transient API
  errors or partial responses omit them.
- Set `always_update = False` on `BomDailyForecastCoordinator` and
  `BomWarningsCoordinator` to suppress redundant Home Assistant state writes on
  unchanged polls.

## [2026.12.2] - 2026-12-23

Adds rich structured BoM weather warning details (including Flood River Heights
and safe HTTPS reference links), expands warning phase and icon support,
improves hourly daytime and haze/dust weather conditions, and prepares the
integration for Home Assistant 2027.1+
([#59](https://github.com/tinkerologie/ha-bom-australia/issues/59)).

### Added

- `WarningsCard` now renders structured warning details inside the expandable
  disclosure section (affected areas, validity period, warning message, a
  compact Flood River Heights table, safety advice, next-issue notice, and
  validated clickable `https://` reference links) while keeping collapsed
  warning rows compact
  ([#63](https://github.com/tinkerologie/ha-bom-australia/issues/63)).
- Exposed structured warning details (`affected_areas`, `safety_advice`,
  `validity_period`, `next_issue`, bounded `https://` `reference_links`, and
  Flood Warning `river_heights`) in the unrecorded `warnings` attribute of the
  warnings sensor
  ([#62](https://github.com/tinkerologie/ha-bom-australia/issues/62)).
- `WarningsCard` now recognises BoM `"alert"` phase warnings (case-insensitively)
  with an `"Alert"` badge and explicitly maps icons for all 16 official BoM
  Warning Families (including Bushwalkers, Coastal Hazard, Road Weather, and
  Severe Weather)
  ([#61](https://github.com/tinkerologie/ha-bom-australia/issues/61)).

### Changed

- Updated `bom-weather-api` to `0.4.0` and hardened `BomWarningsCoordinator` to
  cache full `WarningDetails` per `(id, issued_at)` revision, reject stale
  mismatched revisions, and apply a 15-minute per-revision failure cooldown
  (honouring `Retry-After` delays up to 6 hours) while fetching newly published
  revisions immediately
  ([#62](https://github.com/tinkerologie/ha-bom-australia/issues/62)).
- Ready for Home Assistant 2027.1+: raised the minimum Home Assistant version in
  `hacs.json` to `2026.12.0` and migrated deprecated
  `homeassistant.components.weather.SERVICE_GET_FORECASTS` usage in the test
  suite to `WeatherService.GET_FORECASTS`
  ([#57](https://github.com/tinkerologie/ha-bom-australia/issues/57),
  [#52](https://github.com/tinkerologie/ha-bom-australia/issues/52)).

### Fixed

- Emitted `is_daytime` on BoM and Open-Meteo hourly forecast entries (preserving
  `None` when daytime status is unknown) so nighttime partly-cloudy icons render
  accurately ([#60](https://github.com/tinkerologie/ha-bom-australia/issues/60)).
- Remapped `haze`, `hazy`, `dust`, and `dusty` weather conditions from `fog` to
  `cloudy` while keeping `fog` mapped to `fog`
  ([#60](https://github.com/tinkerologie/ha-bom-australia/issues/60)).

## [2026.12.1] - 2026-12-16

Restores BoM hourly forecasts, weather warnings, and daily forecast extras
following the December 2026 shutdown (`HTTP 403`) of BoM's legacy app API.
Existing config entries and entity unique IDs continue working without
reconfiguration.

### Fixed

- Updated `bom-weather-api` to `0.3.0`, migrating hourly forecasts, weather
  warnings (and warning details), and daily forecast extras (extended text, UV
  index and protection window, fire danger rating, and sunrise/sunset times)
  from the defunct `api.weather.bom.gov.au/v1` API to
  `https://api.bom.gov.au/apikey/v1` using an honest non-browser User-Agent,
  while retaining BoM's official anonymous FTP feeds for forecast locations,
  observation stations, observations, and base 7-day précis forecasts.
- Restored native BoM hourly forecasts across the full ~168-hour (7-day)
  horizon.
- Preserved warning severity cues on the Lovelace warnings card (`major` /
  `minor` derived from active BoM severity codes) and prevented partial district
  cancellations from suppressing active warnings.
- Left the disabled-by-default `now` / `later` sensors reporting `unknown`
  rather than synthesising values no longer provided by BoM.

## [2026.12.0] - 2026-12-13

Ready for Home Assistant 2026.12, with Platinum strict typing, faster startup
and additional hardening. Home Assistant 2026.9 and later are still supported.

### Changed

- Ready for Home Assistant 2026.12: updated the test suite and Hassfest pin to
  Home Assistant 2026.12.2 (including `WeatherEntity` capability attributes in
  the entity registry) and added a frontend lint guard for list components
  removed in 2026.11–2026.12.
- Enabled `mypy --strict` across the integration, moved `EntityCategory` to
  `homeassistant.const`, and marked `strict-typing` complete on the quality
  scale (`platinum`).
- Parallelised initial coordinator refreshes during setup (required FTP feeds
  together, then optional feeds together) to reduce startup latency.
- Bounded concurrent warning detail requests and optimised Open-Meteo daily
  condition resolution and current-hour lookup.

### Fixed

- Explicitly declared `native_visibility_unit` (`km`) on the weather entity so
  visibility converts accurately on imperial Home Assistant systems.
- Cleaned up any pending `station_unavailable` repair issue when a config entry
  is removed.
- Hardened config flow, diagnostics, frontend resource registration and card
  entity-registry indexing against empty or malformed inputs.

## [2026.11.0] - 2026-11-05

Ready for Home Assistant 2026.11, with an optional Open-Meteo forecast and
verifiable release downloads. Home Assistant 2026.9 and later are still
supported.

### Added

- Optional Open-Meteo forecast (ECMWF IFS), off by default: extends the weather
  entity's daily forecast to 15 days and fills the hourly forecast when BoM's
  is unavailable. BoM data is always preferred; the forecast card shows up to
  15 days.
- Releases ship `bom_australia.zip` with a `SHA256SUMS` file and a signed
  build provenance attestation. HACS and the Marketplace install the zip and
  show how often the latest release was downloaded
  ([#7](https://github.com/tinkerologie/ha-bom-australia/issues/7)).
- CI catches Home Assistant deprecations: tests fail on deprecated use, and
  weekly workflows test the next Home Assistant release and Core `dev` and watch
  the developer blog
  ([#8](https://github.com/tinkerologie/ha-bom-australia/issues/8)).

### Changed

- Ready for Home Assistant 2026.11: removed the dashboard cards' use of
  `ha-md-list-item` (removed in 2026.11), added the manifest `categories` and
  `connectivity` keys, described every config flow field, and documented
  installing from the Marketplace.
- Tests run on Home Assistant's official test plugin, `pytest-homeassistant`,
  instead of `pytest-homeassistant-custom-component`, which is being retired.
  The HA Next workflow now also runs the full test suite against Core `dev`.

### Fixed

- Reconfiguring the observation station shows the integration's own success
  message again instead of Home Assistant's generic one.

## [2026.10.0] - 2026-10-28

First release: a rewrite of the Bureau of Meteorology integration for Home
Assistant 2026.9 and later, built on the
[`bom-weather-api`](https://pypi.org/project/bom-weather-api/) library.

### Added

- Data from BoM's official anonymous FTP feeds (town forecasts and station
  observations), with hourly forecasts, warnings and forecast extras from the
  BoM app API. If the app API is unavailable, current conditions and the daily
  forecast keep working.
- Config flow that finds the nearest BoM forecast towns and observation
  stations. Stations with complete observations are offered first; partial
  ones (beacons, portable units) are listed last with what they do not report.
- Reconfigure flow to change the observation station, and an option for the
  number of days of forecast sensors.
- Weather entity with current conditions, a 7-day daily forecast and an hourly
  forecast.
- Observation, daily forecast, "now and later" and warnings sensors with
  translated names, icons and device classes; less common sensors are disabled
  by default.
- Dashboard cards, registered automatically: BoM weather (all-in-one), BoM now,
  BoM forecast, BoM warnings and BoM observations, each with a visual editor,
  sections view sizing and light and dark themes. The card picker suggests the
  BoM weather card for the integration's weather entity.
- Diagnostics, and a repair issue when the observation station stops
  reporting.

See [docs/upstream-issues.md](docs/upstream-issues.md) for the upstream issues
this release addresses.

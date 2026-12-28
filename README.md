# Bureau of Meteorology (Australia) for Home Assistant

<!-- ha-marketplace:exclude-start -->
[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.12%2B-41BDF5?style=for-the-badge)
![Quality scale](https://img.shields.io/badge/quality%20scale-gold-FFD700?style=for-the-badge)
<!-- ha-marketplace:exclude-end -->

Weather observations, forecasts and warnings for Australian locations from the
[Bureau of Meteorology](https://www.bom.gov.au/) (BoM).

**This integration only supports locations in Australia.**

## What you get

For each forecast town you add:

- A **weather entity** (`weather.<town>`) with:
  - current conditions from the nearest BoM weather station
  - a 7-day daily forecast and a ~7-day (up to 168-hour) hourly forecast, for the default weather card and `weather.get_forecasts`
- **Observation sensors**: temperature, feels like, dew point, humidity,
  pressure, wind speed, gust and direction, and rain since 9am. Max gust, the
  day's observed max/min temperature, rain to 9am, delta-T, visibility and
  cloud cover are also available, but disabled by default.
- **Daily forecast sensors** for today, tomorrow and up to 7 days:
  - enabled by default: max/min temperature, summary, extended forecast, chance of rain, rain amount, UV index and fire danger
  - disabled by default: UV category and sun-protection times, sunrise/sunset, icon descriptor, and min/max rain amounts
- **Now and later** sensors (disabled by default; retained for existing setups, currently unknown because BoM's API no longer provides this summary).
- A **warnings** sensor: the number of current BoM warnings for the location,
  with each warning's title, type, original BoM `type_code`, phase,
  issue/expiry times, full message and structured details (affected areas,
  safety advice, validity period, next issue, HTTPS reference links, Flood
  River Heights and Warning Graphic metadata) in its `warnings` attribute.

## Data sources

The integration uses the [`bom-weather-api`](https://github.com/tinkerologie/bom-weather-api)
library, which combines:

| Data | Source |
|---|---|
| Forecast towns, daily town forecast, station observations | BoM's official [anonymous FTP data feeds](https://www.bom.gov.au/catalogue/data-feeds.shtml) (`ftp.bom.gov.au`) |
| Hourly forecast, warnings, and the extended text, UV, fire danger and sun times in the daily forecast | BoM's JSON API (`api.bom.gov.au/apikey/v1`) |

The anonymous FTP products are published by BoM as free to access for
non-commercial use. The `api.bom.gov.au/apikey/v1` JSON API is undocumented and
not intended for public use. If it changes or becomes unavailable, hourly
forecasts, warnings and the daily extras become unavailable, but current
conditions and the core daily forecast keep working.

The integration identifies itself honestly to BoM with a non-browser
`User-Agent` and polls conservatively (see [Data updates](#data-updates)). It
never impersonates a browser or spoofs `Origin`/`Referer` headers.

<!-- ha-marketplace:exclude-start -->
## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

Home Assistant 2026.11 built HACS in as the **Marketplace**; on older versions
use HACS.

1. Add `https://github.com/tinkerologie/ha-bom-australia` as a custom repository
   of type **Integration**. The Marketplace asks you to connect a GitHub account
   before you can add custom repositories.
2. Install **Bureau of Meteorology (Australia)** and restart Home Assistant.

### Manual

1. Download `bom_australia.zip` from the latest release on the
   [Releases page](https://github.com/tinkerologie/ha-bom-australia/releases).
2. Create the folder `config/custom_components/bom_australia/` and extract the
   zip into it. `manifest.json` must end up directly in that folder.
3. Restart Home Assistant.

Each release carries the zip, a `SHA256SUMS` file and a signed build provenance
attestation, and HACS and the Marketplace install the same zip. To check that a
zip you downloaded is the one the release workflow built:

```bash
gh attestation verify bom_australia.zip -R tinkerologie/ha-bom-australia
sha256sum -c SHA256SUMS
```
<!-- ha-marketplace:exclude-end -->

## Configuration

1. Go to **Settings > Devices & services > Add integration** and search for
   **Bureau of Meteorology (Australia)**.
2. **Location**: pick a point on the map (defaults to your home location).
3. **Forecast town**: choose one of the nearest BoM forecast towns. BoM issues
   town forecasts for about 680 places.
4. **Observation station**: choose the weather station that supplies current
   conditions. Stations are listed nearest first, and the integration checks
   that the station you pick is reporting.

Add the integration again to set up more towns.

### Options

| Option | Description | Default |
|---|---|---|
| Forecast days | Number of days to create daily forecast sensors for. 0 creates none, 1 is today only. The weather entity always has the full forecast. | 2 |
| Extend forecasts with Open-Meteo | Adds days 8 to 15 to the weather entity's daily forecast and uses Open-Meteo's hourly forecast when BoM's is unavailable. See [Open-Meteo](#open-meteo-optional). | Off |

Reducing the number of days removes the sensors for the days you no longer use.

### Open-Meteo (optional)

[Open-Meteo](https://open-meteo.com/) is an optional second source, off by
default. When you turn it on, the integration requests the
[ECMWF IFS](https://open-meteo.com/en/docs/ecmwf-api) model (9 km, the most
accurate free global model for Australia) once an hour and uses it to:

- **extend the daily forecast** on the weather entity from BoM's 7 days to 15
  days. BoM's days always come first; Open-Meteo only adds the days after them;
- **fill the hourly forecast** when BoM's JSON API is unavailable. While BoM's
  hourly forecast works, it is always used.

Sensors and warnings stay BoM-only. The forecast card shows up to 15 days when
you set its `days` option.

Keep in mind:

- Open-Meteo's data is **raw model output**. BoM's forecasts blend several
  models, correct their known biases and are checked by meteorologists, so for
  the first few days BoM is more accurate, especially for sea breezes, terrain,
  storm timing and rain chance. That is why BoM's data is always preferred.
- Rain chance comes from ECMWF's ensemble and the rain amount from a single
  model run, so the two can disagree. Days and hours have no BoM forecast text
  or rain ranges.
- BoM's own ACCESS models are no longer published to Open-Meteo, so they are
  not offered.
- The free Open-Meteo API is for **non-commercial use** and has no uptime
  guarantee. Data is licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the weather
  entity's attribution credits Open-Meteo.com when the option is on.

### Changing the observation station

Open the entry's menu under **Settings > Devices & services** and choose
**Reconfigure**. To use a different forecast town, add a new entry.

## Data updates

| Data | Interval |
|---|---|
| Observations | 10 minutes (BoM updates stations every 10 minutes) |
| Daily and hourly forecasts | 30 minutes (BoM issues town forecasts a few times a day) |
| Warnings | 5 minutes; each warning's structured details are fetched once per issue, with a per-revision failure cooldown if a detail request fails |
| Open-Meteo (optional) | 60 minutes (ECMWF runs every 6 hours) |

Each data set updates independently, so a problem with one source only makes
its own entities unavailable. If BoM or Open-Meteo asks the integration to slow
down, it waits for the time requested. A failing Open-Meteo request never
affects BoM data.

## Dashboard cards

The integration includes dashboard cards. They are registered automatically:
there is nothing to install or add under **Dashboard resources**. In a
dashboard, choose **Add card** and search for **BoM**, or edit the integration's
weather entity and accept the suggested card.

| Card | Type | Shows |
|---|---|---|
| BoM weather | `custom:bom-australia-card` | All of the cards below in one card |
| BoM now | `custom:bom-australia-now-card` | Current temperature and condition; today's summary and max/min; rain, UV, wind and humidity; fire danger and active warnings |
| BoM forecast | `custom:bom-australia-forecast-card` | 7-day (or with Open-Meteo, up to 15-day) forecast with temperature range bars, rain chance and amount, and expandable BoM forecast text; hourly forecast |
| BoM warnings | `custom:bom-australia-warnings-card` | Current warnings with expandable structured details (affected areas, validity period, message, Flood River Heights, safety advice, next issue and HTTPS reference links) |
| BoM observations | `custom:bom-australia-observations-card` | Latest station readings |

Every card has a visual editor. Options:

| Option | Cards | Description |
|---|---|---|
| `device` | All | Forecast town to show. Defaults to the first one. |
| `title` | All | Card title. |
| `sections` | BoM weather | Which cards to stack, in order: `now`, `forecast`, `warnings`, `observations`. |
| `forecast_type` | BoM forecast | `daily` (default) or `hourly`. |
| `days` / `hours` | BoM forecast | Days (1–7, default 7) and hours (1–72, default 24) to show. |
| `show_text` | BoM forecast | Show the BoM forecast text under each day (default `true`). |
| `max_items` | BoM warnings | Warnings shown before the list collapses (default 5). |

```yaml
type: custom:bom-australia-card
sections: [now, forecast, warnings]
```

The cards use your theme's colours, work in light and dark mode, and size
themselves in the sections view. Fire danger uses the Australian Fire Danger
Rating System colours and UV uses the WHO UV scale, always together with text.
Readings from sensors that are disabled by default (for example max gust or
rain to 9am) appear in the observations card once you enable them.

## Examples

Notify when a new warning is issued:

```yaml
automation:
  - alias: BoM warning issued
    triggers:
      - trigger: state
        entity_id: sensor.brisbane_warnings
    conditions:
      - condition: template
        value_template: "{{ trigger.to_state.state | int(0) > trigger.from_state.state | int(0) }}"
    actions:
      - action: notify.mobile_app_phone
        data:
          title: "{{ state_attr('sensor.brisbane_warnings', 'warnings')[0].title }}"
          message: "{{ state_attr('sensor.brisbane_warnings', 'warnings')[0].message | default('', true) | truncate(200) }}"
```

Skip the irrigation when rain is likely:

```yaml
conditions:
  - condition: numeric_state
    entity_id: sensor.brisbane_chance_of_rain_day_0
    below: 60
```

Get tomorrow's forecast in a template:

```yaml
actions:
  - action: weather.get_forecasts
    target:
      entity_id: weather.brisbane
    data:
      type: daily
    response_variable: forecast
  - action: notify.mobile_app_phone
    data:
      message: >
        Tomorrow: {{ forecast['weather.brisbane'].forecast[1].condition }},
        max {{ forecast['weather.brisbane'].forecast[1].temperature }}°C
```

## Use cases

- Show BoM forecasts on the default weather card or a custom card.
- Automate irrigation, blinds or pool covers from rain chance, wind and UV.
- Get notifications for severe weather, flood, fire and heatwave warnings.
- Record local station observations in long-term statistics.

## Known limitations

- **FTP access is required.** Current conditions and daily forecasts are
  downloaded from `ftp.bom.gov.au` on port 21. Networks that block outbound FTP
  stop the integration from setting up.
- Forecasts are only available for BoM forecast towns, not for any
  coordinate. Pick the nearest town.
- Hourly forecasts, warnings and the daily extras (extended text, UV, fire
  danger, sunrise and sunset) depend on BoM's undocumented JSON API
  (`api.bom.gov.au/apikey/v1`).
- BoM sometimes omits values, for example today's minimum temperature after
  the morning or today's icon late in the evening. Those entities then show as
  unknown rather than a made-up value.
- Rain radar is not included.
- Entries from the older `bureau_of_meteorology` custom integration are not
  migrated. It uses a different domain, and both can be installed side by side
  while you move across.

## Troubleshooting

- **"Unable to reach the Bureau of Meteorology"** during setup: check that
  Home Assistant can reach `ftp.bom.gov.au` on port 21.
- **A "weather station is not reporting" repair** appears: the station has
  stopped reporting. Use **Reconfigure** to pick another one.
- **Hourly forecast or warnings unavailable**: BoM's JSON API is down or has
  changed. Check the logs and open an issue if it persists.

Enable debug logging:

```yaml
logger:
  logs:
    custom_components.bom_australia: debug
    bom_weather_api: debug
```

Diagnostics can be downloaded from the integration's device page. Coordinates
are redacted.

<!-- ha-marketplace:exclude-start -->
## Removal

1. Go to **Settings > Devices & services > Bureau of Meteorology (Australia)**.
2. For each entry, open the menu and choose **Delete**.
3. Remove the integration from the Marketplace (or HACS), or delete
   `custom_components/bom_australia`, and restart.

## Credits

Inspired by [bremor/bureau_of_meteorology](https://github.com/bremor/bureau_of_meteorology),
whose open issues and pull requests shaped this rewrite.

Data © Commonwealth of Australia, Bureau of Meteorology. This project is not
affiliated with or endorsed by the Bureau of Meteorology.
<!-- ha-marketplace:exclude-end -->

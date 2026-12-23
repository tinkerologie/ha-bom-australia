# Coding Standards (Review Checklist)

Judgement-level rules enforced during `/code-review` (not loaded during implementation; deterministic checks live in `ruff`, `mypy --strict`, `script/check-frontend`, and Hassfest).

## Upstream Contract Resilience

- **Per-item degradation across list/detail calls:** When a coordinator fetches a list from `bom_weather_api` and then fetches details per item, catch validation failures (such as `ValueError` on unexpected upstream IDs) per item, cache `None`, and log at debug level so one unusual upstream record never fails the coordinator or hides valid items.
- **Bound per-item attribute sizes & upstream backoff ceilings:** Cap both collection counts and per-item string lengths on unrecorded attributes (such as `reference_links` and `river_heights.location`) to protect Home Assistant's WebSocket payload, and bound honoured upstream `Retry-After` durations so a malformed header cannot silence polling for days.
- **WAF 404 vs missing resource:** Only `BomNotFoundError` indicates a missing station (`station_unavailable` repair issue); `BomResponseError(status=404)` is a transient upstream block and must surface as an ordinary `UpdateFailed`.

## Cross-Layer Precision Parity

- **Match rounding boundaries between backend and cards:** When `bom_weather_api` supplies fractional values (such as 1-decimal UV index), compute category labels and colour tones in `frontend/` on the same rounded value displayed to the user so number, label, and tone always agree.
- **Case-insensitive enum matching in cards:** Normalise upstream string enums (`.toLowerCase()`) before `Set`/`Map` lookups in `frontend/` so mixed-case state attributes never silently drop badges or icons.
- **Omit empty UI containers:** Do not render empty wrapper elements (such as `<div class="badges">`) when optional attributes from `bom_weather_api` (such as `short_title` or unrecognized `phase`) produce no child badges.

## Documentation & Templates

- **Nullable HA attributes in Jinja2:** Documented Home Assistant templates reading attributes that can be `None` (not merely `Undefined`) must pass boolean mode: `default('', true)`.
- **Keep docs synchronized with ADRs:** When data sources or upstream behavior change, update `docs/upstream-issues.md` and code docstrings alongside `AGENTS.md` and `README.md`.

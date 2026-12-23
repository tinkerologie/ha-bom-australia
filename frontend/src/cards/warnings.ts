/**
 * `custom:bom-australia-warnings-card`: current BoM warnings for the town.
 *
 * The count is the warnings sensor's state; the items come from its `warnings`
 * attribute, each with structured details in an expandable disclosure section.
 */
import { css, html, nothing, type TemplateResult } from "lit";
import { KEY, type EntityKey } from "../const";
import { stateFor } from "../ha/entities";
import { formatDateTime, formatNumber, isUnavailable, listAttr, numberAttr, relativeTime, stringAttr } from "../ha/format";
import { t, tCount, type TranslationKey } from "../localize/localize";
import { alert, badge, bubble, empty, header, showAll } from "../components/render";
import { warningIcon, warningTone } from "../model/weather";
import { cardStyles } from "../styles";
import type { BaseCardConfig, HomeAssistant, LovelaceConfigForm } from "../types";
import { BomCard, assertPositiveInt, baseSchema, computeHelper, computeLabel, stubConfig } from "./base";

export interface WarningsCardConfig extends BaseCardConfig {
  max_items?: number;
}

interface RawRiverHeight {
  location?: unknown;
  height?: unknown;
  tendency?: unknown;
  observed_at?: unknown;
}

interface ParsedRiverHeight {
  location?: string;
  height?: number;
  tendency?: string;
  observedAt?: string;
}

interface Warning {
  id?: string;
  type?: string;
  title?: string;
  short_title?: string;
  phase?: string;
  group_type?: string;
  issued?: string;
  expires?: string;
  message?: string | null;
  affected_areas?: string | null;
  safety_advice?: string | null;
  validity_period?: string | null;
  next_issue?: string | null;
  reference_links?: unknown;
  river_heights?: unknown;
}

const DEFAULT_MAX_ITEMS = 5;
const PHASES = new Set(["alert", "new", "update", "renewal", "upgrade", "downgrade", "final"]);
const TENDENCIES = new Set(["rising", "falling", "steady"]);
// Reject whitespace, ASCII control chars, DEL, and backslashes before URL parsing.
const UNSAFE_URL_CHARS = /[\s\u0000-\u001f\u007f\\]/;

/** Return deduplicated, strictly validated `https://` URLs from a raw attribute list. */
function safeHttpsLinks(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const links = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || UNSAFE_URL_CHARS.test(trimmed)) continue;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) continue;
    links.add(parsed.href);
  }
  return [...links];
}

function parseRiverHeights(value: unknown): ParsedRiverHeight[] {
  const rows: ParsedRiverHeight[] = [];
  for (const raw of listAttr<RawRiverHeight>(value)) {
    const location = stringAttr(raw.location);
    const height = numberAttr(raw.height);
    if (location === undefined && height === undefined) continue;
    rows.push({
      location,
      height,
      tendency: stringAttr(raw.tendency),
      observedAt: stringAttr(raw.observed_at),
    });
  }
  return rows;
}

function tendencyLabel(hass: HomeAssistant, tendency: string | undefined): string {
  if (!tendency) return "–";
  const key = tendency.toLowerCase();
  if (TENDENCIES.has(key)) return t(hass, `warnings.tendency.${key}` as TranslationKey);
  return tendency;
}

export class WarningsCard extends BomCard<WarningsCardConfig> {
  static override properties = { ...BomCard.properties, _expanded: { state: true } };

  static override styles = [
    cardStyles,
    css`
      .warnings {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
      }
      .warning {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: var(--ha-space-1) var(--ha-space-3);
        padding-top: var(--ha-space-3);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .warning:first-child {
        padding-top: 0;
        border-top: none;
      }
      .warning .body {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        min-width: 0;
      }
      .warning .title {
        margin: 0;
        font-size: var(--ha-font-size-m);
        font-weight: var(--ha-font-weight-medium);
        line-height: var(--ha-line-height-normal);
      }
      .warning .badges {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-1);
      }
      details {
        min-width: 0;
      }
      details summary {
        cursor: pointer;
        width: fit-content;
        color: var(--primary-color);
        font-size: var(--ha-font-size-s);
      }
      details summary:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .details-body {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-3);
        margin-top: var(--ha-space-2);
        min-width: 0;
        font-size: var(--ha-font-size-s);
        line-height: var(--ha-line-height-normal);
      }
      .detail-meta {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        margin: 0;
      }
      .detail-meta .meta-row {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ha-space-1);
      }
      .detail-meta dt {
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-medium);
      }
      .detail-meta dt::after {
        content: ":";
      }
      .detail-meta dd {
        margin: 0;
        min-width: 0;
        white-space: pre-line;
      }
      details .message {
        margin: 0;
        white-space: pre-line;
        max-height: 24rem;
        overflow-y: auto;
      }
      .detail-section {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        min-width: 0;
      }
      .detail-heading {
        margin: 0;
        font-size: var(--ha-font-size-s);
        font-weight: var(--ha-font-weight-medium);
        color: var(--secondary-text-color);
      }
      .table-wrapper {
        overflow: auto;
        max-inline-size: 100%;
        max-block-size: 16rem;
        border: var(--ha-border-width-sm) solid var(--divider-color);
        border-radius: var(--ha-border-radius-md);
      }
      .table-wrapper:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
      .river-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: var(--ha-font-size-s);
        line-height: var(--ha-line-height-condensed);
      }
      .river-table thead th {
        position: sticky;
        inset-block-start: 0;
        z-index: 1;
        background: var(--ha-color-fill-neutral-quiet-resting, var(--card-background-color));
        color: var(--secondary-text-color);
        font-weight: var(--ha-font-weight-medium);
        text-align: start;
        white-space: nowrap;
        padding: var(--ha-space-1) var(--ha-space-2);
        border-bottom: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .river-table tbody th,
      .river-table tbody td {
        padding: var(--ha-space-1) var(--ha-space-2);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
        vertical-align: top;
        text-align: start;
      }
      .river-table tbody tr:first-child th,
      .river-table tbody tr:first-child td {
        border-top: none;
      }
      .river-table tbody th {
        font-weight: var(--ha-font-weight-medium);
      }
      .river-table .num {
        text-align: end;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .river-table .observed {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        color: var(--secondary-text-color);
      }
      .safety-advice {
        padding: var(--ha-space-2) var(--ha-space-3);
        border-inline-start: var(--ha-border-width-md) solid var(--ha-color-border-warning-normal, var(--amber-color));
        border-radius: var(--ha-border-radius-sm);
        background: var(--ha-color-fill-neutral-quiet-resting, var(--primary-background-color));
      }
      .safety-advice .detail-text {
        margin: 0;
        white-space: pre-line;
      }
      .detail-footer {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-2);
        min-width: 0;
      }
      .detail-footer:not(:first-child) {
        padding-top: var(--ha-space-2);
        border-top: var(--ha-border-width-sm) solid var(--divider-color);
      }
      .next-issue {
        margin: 0;
        color: var(--secondary-text-color);
      }
      .next-issue .detail-label {
        font-weight: var(--ha-font-weight-medium);
      }
      .links {
        display: flex;
        flex-direction: column;
        gap: var(--ha-space-1);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .links a {
        display: inline-flex;
        align-items: flex-start;
        gap: var(--ha-space-1);
        max-width: 100%;
        color: var(--primary-color);
        text-decoration: underline;
        overflow-wrap: anywhere;
      }
      .links a ha-icon {
        flex: none;
        --mdc-icon-size: var(--ha-space-4);
        margin-top: var(--ha-border-width-md);
      }
      .links a:focus-visible {
        outline: var(--ha-border-width-md) solid var(--ha-color-focus, var(--primary-color));
      }
    `,
  ];

  declare private _expanded: boolean;
  protected readonly titleKey = "title.warnings";

  constructor() {
    super();
    this._expanded = false;
  }

  protected override entityKeys(): readonly EntityKey[] {
    return [KEY.warnings];
  }

  static override validateConfig(config: WarningsCardConfig): void {
    super.validateConfig(config);
    assertPositiveInt(config as unknown as Record<string, unknown>, "max_items", 1, 50);
  }

  static getConfigForm(): LovelaceConfigForm {
    return {
      schema: [
        ...baseSchema(),
        { name: "max_items", default: DEFAULT_MAX_ITEMS, selector: { number: { min: 1, max: 50, mode: "box" } } },
      ],
      computeLabel,
      computeHelper,
      assertConfig: (c) => this.validateConfig(c as WarningsCardConfig),
    };
  }

  static getStubConfig(hass?: HomeAssistant): Record<string, unknown> {
    return stubConfig(hass);
  }

  override getCardSize(): number {
    return 4;
  }

  protected renderBody(hass: HomeAssistant, config: WarningsCardConfig): TemplateResult {
    const sensor = stateFor(hass, this.deviceId, KEY.warnings);
    const count = numberAttr(sensor?.state) ?? 0;
    const warnings = listAttr<Warning>(sensor?.attributes.warnings);
    const max = config.max_items ?? DEFAULT_MAX_ITEMS;
    const shown = this._expanded ? warnings : warnings.slice(0, max);

    let body: TemplateResult;
    if (isUnavailable(sensor)) {
      body = alert("warning", t(hass, "state.unavailable"));
    } else if (warnings.length === 0) {
      body = empty("mdi:check-circle-outline", t(hass, "warnings.none", { location: this.townName ?? "" }));
    } else {
      body = html`<div class="warnings" role="list">${shown.map((warning) => this.renderWarning(hass, warning))}</div>
        ${warnings.length > max ? showAll(hass, this._expanded, warnings.length, () => (this._expanded = !this._expanded)) : nothing}`;
    }

    return html`
      ${header({
        title: this.cardTitle(),
        icon: count ? "mdi:alert" : "mdi:alert-outline",
        count: count ? tCount(hass, "warnings.count", count) : undefined,
        subtitle: this.townName,
        detailsLabel: this.cardTitle(),
        onDetails: sensor ? () => this.moreInfo(sensor.entity_id) : undefined,
      })}
      <div class="content">${body}</div>
    `;
  }

  private renderWarning(hass: HomeAssistant, warning: Warning): TemplateResult {
    const title = stringAttr(warning.title) ?? stringAttr(warning.short_title) ?? "";
    const tone = warningTone(warning.group_type);
    const phase = stringAttr(warning.phase);
    const times = [
      warning.issued ? t(hass, "warnings.issued", { time: relativeTime(hass, warning.issued) ?? "" }) : undefined,
      warning.expires ? t(hass, "warnings.expires", { time: formatDateTime(hass, warning.expires) ?? "" }) : undefined,
    ].filter(Boolean);
    const shortTitleBadge =
      warning.short_title && warning.short_title !== title ? badge(warning.short_title, tone, "mdi:alert") : nothing;
    const phaseBadge =
      phase && PHASES.has(phase) ? badge(t(hass, `warnings.phase.${phase}` as TranslationKey), "grey") : nothing;
    const hasBadges = shortTitleBadge !== nothing || phaseBadge !== nothing;
    const details = this.renderDetails(hass, warning);
    return html`<div class="warning" role="listitem">
      ${bubble(warningIcon(warning.type), tone)}
      <div class="body">
        <h3 class="title">${title}</h3>
        ${
          hasBadges
            ? html`<div class="badges">
                ${shortTitleBadge}
                ${phaseBadge}
              </div>`
            : nothing
        }
        ${times.length ? html`<span class="secondary">${times.join(" · ")}</span>` : nothing}
        ${details}
      </div>
    </div>`;
  }

  private renderDetails(hass: HomeAssistant, warning: Warning): TemplateResult | typeof nothing {
    const affectedAreas = stringAttr(warning.affected_areas);
    const validityPeriod = stringAttr(warning.validity_period);
    const message = stringAttr(warning.message);
    const riverHeights = parseRiverHeights(warning.river_heights);
    const safetyAdvice = stringAttr(warning.safety_advice);
    const nextIssue = stringAttr(warning.next_issue);
    const referenceLinks = safeHttpsLinks(warning.reference_links);

    const hasDetails = Boolean(
      affectedAreas ||
        validityPeriod ||
        message ||
        riverHeights.length ||
        safetyAdvice ||
        nextIssue ||
        referenceLinks.length,
    );
    if (!hasDetails) return nothing;

    const riverHeading = t(hass, "warnings.river_heights");
    return html`<details>
      <summary>${t(hass, "warnings.show_message")}</summary>
      <div class="details-body">
        ${
          affectedAreas || validityPeriod
            ? html`<dl class="detail-meta">
                ${
                  affectedAreas
                    ? html`<div class="meta-row">
                        <dt>${t(hass, "warnings.affected_areas")}</dt>
                        <dd>${affectedAreas}</dd>
                      </div>`
                    : nothing
                }
                ${
                  validityPeriod
                    ? html`<div class="meta-row">
                        <dt>${t(hass, "warnings.validity_period")}</dt>
                        <dd>${validityPeriod}</dd>
                      </div>`
                    : nothing
                }
              </dl>`
            : nothing
        }
        ${message ? html`<p class="message">${message}</p>` : nothing}
        ${
          riverHeights.length
            ? html`<section class="detail-section river-heights" aria-label=${riverHeading}>
                <h4 class="detail-heading">${riverHeading}</h4>
                <div class="table-wrapper" tabindex="0" role="region" aria-label=${riverHeading}>
                  <table class="river-table">
                    <caption class="sr-only">${riverHeading}</caption>
                    <thead>
                      <tr>
                        <th scope="col">${t(hass, "warnings.river_heights.location")}</th>
                        <th scope="col" class="num">${t(hass, "warnings.river_heights.height")}</th>
                        <th scope="col">${t(hass, "warnings.river_heights.tendency")}</th>
                        <th scope="col">${t(hass, "warnings.river_heights.observed")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${riverHeights.map(
                        (row) => html`<tr>
                          <th scope="row">${row.location ?? "–"}</th>
                          <td class="num">
                            ${
                              row.height !== undefined
                                ? `${formatNumber(hass, row.height, { maximumFractionDigits: 2 })} m`
                                : "–"
                            }
                          </td>
                          <td>${tendencyLabel(hass, row.tendency)}</td>
                          <td class="observed">
                            ${
                              row.observedAt
                                ? (formatDateTime(hass, row.observedAt, { dateStyle: "short", timeStyle: "short" }) ??
                                  "–")
                                : "–"
                            }
                          </td>
                        </tr>`,
                      )}
                    </tbody>
                  </table>
                </div>
              </section>`
            : nothing
        }
        ${
          safetyAdvice
            ? html`<section class="detail-section safety-advice">
                <h4 class="detail-heading">${t(hass, "warnings.safety_advice")}</h4>
                <p class="detail-text">${safetyAdvice}</p>
              </section>`
            : nothing
        }
        ${
          nextIssue || referenceLinks.length
            ? html`<div class="detail-footer">
                ${
                  nextIssue
                    ? html`<p class="next-issue">
                        <span class="detail-label">${t(hass, "warnings.next_issue")}:</span> ${nextIssue}
                      </p>`
                    : nothing
                }
                ${
                  referenceLinks.length
                    ? html`<section class="detail-section reference-links">
                        <h4 class="detail-heading">${t(hass, "warnings.reference_links")}</h4>
                        <ul class="links">
                          ${referenceLinks.map(
                            (href) => html`<li>
                              <a href=${href} target="_blank" rel="noopener noreferrer">
                                <span>${href}</span>
                                <ha-icon icon="mdi:open-in-new" aria-hidden="true"></ha-icon>
                              </a>
                            </li>`,
                          )}
                        </ul>
                      </section>`
                    : nothing
                }
              </div>`
            : nothing
        }
      </div>
    </details>`;
  }
}

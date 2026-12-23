/**
 * Browser tests for the card suite: the committed bundle, loaded the way Home Assistant
 * serves it, against a fixture captured from a live HA 2026.10 instance (town renamed).
 * Screenshots of every card in light and dark mode are written to test-results/.
 */
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/hass.json", import.meta.url), "utf8"));
const DEVICE: string = fixture.device_id;

const CARDS: { tag: string; text: string }[] = [
  { tag: "bom-australia-now-card", text: "Feels like" },
  { tag: "bom-australia-forecast-card", text: "Today" },
  { tag: "bom-australia-warnings-card", text: "No warnings for Brisbane" },
  { tag: "bom-australia-observations-card", text: "Pressure" },
  { tag: "bom-australia-card", text: "Feels like" },
];

/** A real BoM flood warning (Condamine River, 2026-10-27), as the warnings sensor exposes it. */
const WARNING = {
  id: "QLD_RC170_IDQ20829",
  type: "flood_warning",
  title: "Flood Warning for Condamine River downstream of Oakey Creek to Cotswold",
  short_title: "Flood Warning",
  phase: "new",
  group_type: "major",
  issued: "2026-10-27T04:29:27+00:00",
  expires: "2026-10-30T07:29:27+00:00",
  message: "Initial Minor Flood Warning for the Lower Condamine River\n\nMinor flooding is possible at Cotswold from Wednesday.",
};

async function setup(page: Page, { dark = false } = {}) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
  await page.goto("/");
  await page.evaluate(
    async ({ dark, fixture }) => {
      if (dark) document.documentElement.dataset.theme = "dark";
      (window as unknown as { fixture: unknown }).fixture = fixture;
      // Served by tests/browser/server.mjs, as Home Assistant serves it.
      const bundle = "/bom_australia/bom-australia-cards.js";
      await import(/* @vite-ignore */ bundle);
    },
    { dark, fixture },
  );
  return errors;
}

async function mount(
  page: Page,
  tag: string,
  config: Record<string, unknown> = { device: DEVICE },
  opts: { dark?: boolean; states?: object; forecast?: unknown; fixture?: unknown } = {},
) {
  await page.evaluate(
    async ({ tag, config, opts }) => {
      const w = window as unknown as {
        fixture: unknown;
        makeHass: (f: unknown, o: unknown) => unknown;
        mountCard: (t: string, c: unknown, h: unknown) => Promise<HTMLElement>;
      };
      const hassOptions: Record<string, unknown> = { darkMode: !!opts.dark, states: opts.states ?? {} };
      if (opts.forecast !== undefined) hassOptions.forecast = opts.forecast;
      await w.mountCard(tag, config, w.makeHass(opts.fixture ?? w.fixture, hassOptions));
    },
    { tag, config, opts },
  );
  return page.locator(tag);
}

for (const dark of [false, true]) {
  for (const { tag, text } of CARDS) {
    test(`${tag} renders (${dark ? "dark" : "light"})`, async ({ page }) => {
      const errors = await setup(page, { dark });
      const card = await mount(page, tag, { device: DEVICE }, { dark });
      await expect(card).toContainText(text);
      await card.screenshot({ path: `test-results/screenshots/${tag}-${dark ? "dark" : "light"}.png` });
      expect(errors).toEqual([]);
    });
  }
}

test("now card shows today's forecast, rain, UV and fire danger", async ({ page }) => {
  await setup(page);
  const card = await mount(page, "bom-australia-now-card");
  await expect(card).toContainText("Shower or two.");
  await expect(card).toContainText("Fire danger: Moderate");
  await expect(card).toContainText("UV");
  await expect(card).toContainText("Max");
  await expect(card).toContainText("Brisbane");
});

test("warnings card lists a warning and expands its text", async ({ page }) => {
  await setup(page);
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const card = await mount(page, "bom-australia-warnings-card", { device: DEVICE }, {
    states: { "sensor.brisbane_warnings": { ...sensor, state: "1", attributes: { ...sensor.attributes, warnings: [WARNING] } } },
  });
  await expect(card).toContainText(WARNING.title);
  await expect(card).toContainText("1 current");
  await expect(card).toContainText("New");
  const message = card.locator("details .message");
  await expect(message).toBeHidden();
  await card.locator("details summary").click();
  await expect(message).toBeVisible();
  await expect(message).toContainText("Minor flooding is possible");
  await card.screenshot({ path: "test-results/screenshots/warnings-active-light.png" });
});

test("warnings card renders structured details, river heights table, and safe HTTPS links in order", async ({ page }) => {
  await setup(page);
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const floodWarning = {
    ...WARNING,
    affected_areas: "Condamine River downstream of Oakey Creek to Cotswold",
    validity_period: "Valid until 10:00 AM Wednesday",
    safety_advice: "Do not drive through floodwater.\nKeep clear of swollen creeks.",
    next_issue: "Next update expected by 11:00 AM Tuesday",
    reference_links: [
      "https://www.bom.gov.au/qld/flood/",
      "https://www.disaster.qld.gov.au/",
      "http://insecure.example.com/flood",
      "javascript:alert(1)",
      "data:text/html,<h1>xss</h1>",
      "https://user:pass@example.com/secret",
      "not a url",
    ],
    river_heights: [
      {
        location: "Brisbane City Gauge",
        height: 2.45,
        tendency: "rising",
        observed_at: "2026-12-15T23:30:00+00:00",
      },
      {
        location: "Jindalee",
        height: 0,
        tendency: null,
        observed_at: null,
      },
    ],
  };

  const card = await mount(page, "bom-australia-warnings-card", { device: DEVICE }, {
    states: {
      "sensor.brisbane_warnings": {
        ...sensor,
        state: "1",
        attributes: { ...sensor.attributes, warnings: [floodWarning] },
      },
    },
  });

  // Collapsed row stays compact: title, badges, times visible; details hidden.
  const row = card.locator(".warning");
  await expect(row).toHaveCount(1);
  await expect(row.locator(".title")).toHaveText(floodWarning.title);
  await expect(row.locator(".badges .badge")).toHaveText(["Flood Warning", "New"]);
  await expect(row.locator(".secondary")).toContainText("Issued");
  await expect(row.locator(".secondary")).toContainText("Expires");
  await expect(row.locator("details")).not.toHaveAttribute("open", "");
  await expect(row.locator("details .details-body")).toBeHidden();

  // Expand disclosure and verify section ordering.
  await row.locator("details summary").click();
  await expect(row.locator("details")).toHaveAttribute("open", "");
  await expect(row.locator("details .details-body")).toBeVisible();

  const sectionOrder = await row
    .locator("details .details-body > *")
    .evaluateAll((els) => els.map((el) => el.className));
  expect(sectionOrder).toEqual([
    "detail-meta",
    "message",
    "detail-section river-heights",
    "detail-section safety-advice",
    "detail-footer",
  ]);

  // 1. Affected areas & validity period
  const meta = row.locator("details .detail-meta");
  await expect(meta).toContainText("Affected areas");
  await expect(meta).toContainText(floodWarning.affected_areas);
  await expect(meta).toContainText("Valid");
  await expect(meta).toContainText(floodWarning.validity_period);

  // 2. Warning message
  await expect(row.locator("details .message")).toContainText("Minor flooding is possible");

  // 3. Compact Flood River Heights table
  const table = row.locator("details table.river-table");
  await expect(table.locator("thead th")).toHaveText(["Location", "Height", "Tendency", "Observed"]);
  const bodyRows = table.locator("tbody tr");
  await expect(bodyRows).toHaveCount(2);
  await expect(bodyRows.nth(0).locator("th")).toHaveText("Brisbane City Gauge");
  await expect(bodyRows.nth(0).locator("td").nth(0)).toHaveText("2.45 m");
  await expect(bodyRows.nth(0).locator("td").nth(1)).toHaveText("Rising");
  await expect(bodyRows.nth(0).locator("td").nth(2)).not.toHaveText("–");
  await expect(bodyRows.nth(1).locator("th")).toHaveText("Jindalee");
  await expect(bodyRows.nth(1).locator("td").nth(0)).toHaveText("0 m");
  await expect(bodyRows.nth(1).locator("td").nth(1)).toHaveText("–");
  await expect(bodyRows.nth(1).locator("td").nth(2)).toHaveText("–");

  // 4. Safety advice
  const advice = row.locator("details .safety-advice");
  await expect(advice).toContainText("Safety advice");
  await expect(advice).toContainText("Do not drive through floodwater.");

  // 5. Next issue & strictly validated https:// reference links
  const footer = row.locator("details .detail-footer");
  await expect(footer).toContainText("Next issue");
  await expect(footer).toContainText(floodWarning.next_issue);
  const links = footer.locator("a");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", "https://www.bom.gov.au/qld/flood/");
  await expect(links.nth(0)).toHaveAttribute("target", "_blank");
  await expect(links.nth(0)).toHaveAttribute("rel", "noopener noreferrer");
  await expect(links.nth(1)).toHaveAttribute("href", "https://www.disaster.qld.gov.au/");
  await expect(links.nth(1)).toHaveAttribute("target", "_blank");
  await expect(links.nth(1)).toHaveAttribute("rel", "noopener noreferrer");

  await card.screenshot({ path: "test-results/screenshots/warnings-structured-light.png" });
});

test("warnings card shows disclosure for any single detail field and omits empty disclosures", async ({ page }) => {
  await setup(page);
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const base = {
    type: "flood_warning",
    title: "Flood Warning",
    group_type: "major",
    issued: "2026-10-27T04:29:27+00:00",
  };
  const warnings = [
    { ...base, id: "W1", title: "Affected areas only", affected_areas: "Lower Condamine" },
    { ...base, id: "W2", title: "Validity only", validity_period: "Until Friday" },
    {
      ...base,
      id: "W3",
      title: "River heights only",
      river_heights: [
        { location: "Oakey", height: 1.5, tendency: "falling", observed_at: "2026-12-15T23:30:00+00:00" },
        { location: "Dalby", height: 0.75, tendency: "steady", observed_at: null },
        { location: "Warra", height: 3, tendency: "peaking", observed_at: "invalid-date" },
      ],
    },
    { ...base, id: "W4", title: "Safety advice only", safety_advice: "Move livestock to higher ground." },
    { ...base, id: "W5", title: "Next issue only", next_issue: "Next update at 18:00" },
    {
      ...base,
      id: "W6",
      title: "Reference links only",
      reference_links: ["https://www.bom.gov.au/qld/flood/", "HTTPS://WWW.BOM.GOV.AU/qld/flood/"],
    },
    {
      ...base,
      id: "W7",
      title: "No valid details",
      message: "   ",
      affected_areas: null,
      validity_period: "",
      safety_advice: null,
      next_issue: null,
      reference_links: [
        "http://www.bom.gov.au/qld/flood/",
        "javascript:alert(1)",
        "data:text/plain,hi",
        "ftp://ftp.bom.gov.au/anon/",
        "https://example.com/has space",
        "https://example.com/bad\\slash",
        "",
      ],
      river_heights: [null, {}, { location: "   ", height: null }],
    },
  ];

  const card = await mount(page, "bom-australia-warnings-card", { device: DEVICE, max_items: 10 }, {
    states: {
      "sensor.brisbane_warnings": {
        ...sensor,
        state: String(warnings.length),
        attributes: { ...sensor.attributes, warnings },
      },
    },
  });

  const rows = card.locator(".warning");
  await expect(rows).toHaveCount(7);

  // First six rows each have exactly one detail field and render <details>.
  for (let i = 0; i < 6; i++) {
    await expect(rows.nth(i).locator("details")).toHaveCount(1);
    await rows.nth(i).locator("details summary").click();
  }

  // W1: only affected_areas (no validity row, no other sections)
  await expect(rows.nth(0).locator(".detail-meta .meta-row")).toHaveCount(1);
  await expect(rows.nth(0).locator(".detail-meta")).toContainText("Lower Condamine");
  await expect(rows.nth(0).locator(".message, .river-heights, .safety-advice, .detail-footer")).toHaveCount(0);

  // W2: only validity_period
  await expect(rows.nth(1).locator(".detail-meta .meta-row")).toHaveCount(1);
  await expect(rows.nth(1).locator(".detail-meta")).toContainText("Until Friday");

  // W3: only river_heights (falling, steady, unknown tendency preserved, invalid date -> en-dash)
  const w3Rows = rows.nth(2).locator("table.river-table tbody tr");
  await expect(w3Rows).toHaveCount(3);
  await expect(w3Rows.nth(0).locator("td").nth(1)).toHaveText("Falling");
  await expect(w3Rows.nth(1).locator("td").nth(1)).toHaveText("Steady");
  await expect(w3Rows.nth(2).locator("td").nth(1)).toHaveText("peaking");
  await expect(w3Rows.nth(2).locator("td").nth(2)).toHaveText("–");

  // W4: only safety_advice
  await expect(rows.nth(3).locator(".safety-advice")).toContainText("Move livestock to higher ground.");
  await expect(rows.nth(3).locator(".detail-meta, .message, .river-heights, .detail-footer")).toHaveCount(0);

  // W5: only next_issue (no redundant top border when first child in details-body)
  await expect(rows.nth(4).locator(".detail-footer .next-issue")).toContainText("Next update at 18:00");
  await expect(rows.nth(4).locator(".detail-footer .reference-links")).toHaveCount(0);
  const w5BorderTop = await rows
    .nth(4)
    .locator(".detail-footer")
    .evaluate((el) => getComputedStyle(el).borderTopStyle);
  expect(w5BorderTop).toBe("none");

  // W6: only reference_links, deduplicated case-insensitively on scheme/host
  const w6Links = rows.nth(5).locator(".reference-links a");
  await expect(w6Links).toHaveCount(1);
  await expect(w6Links.nth(0)).toHaveAttribute("href", "https://www.bom.gov.au/qld/flood/");

  // W7: only invalid links and empty river_heights -> NO <details> element
  await expect(rows.nth(6).locator("details")).toHaveCount(0);
});

test("expanded structured warning fits phone-width column and renders in dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await setup(page, { dark: true });
  await page.evaluate(() => {
    document.getElementById("grid")!.style.width = "328px";
  });
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const floodWarning = {
    ...WARNING,
    affected_areas: "Condamine River downstream of Oakey Creek to Cotswold",
    validity_period: "Valid until 10:00 AM Wednesday",
    safety_advice: "Do not drive through floodwater.",
    next_issue: "Next update expected by 11:00 AM Tuesday",
    reference_links: ["https://www.bom.gov.au/qld/warnings/flood/condamine-river-very-long-reference-path.shtml"],
    river_heights: [
      {
        location: "Brisbane City Gauge",
        height: 2.45,
        tendency: "rising",
        observed_at: "2026-12-15T23:30:00+00:00",
      },
    ],
  };
  const card = await mount(page, "bom-australia-warnings-card", { device: DEVICE }, {
    dark: true,
    states: {
      "sensor.brisbane_warnings": {
        ...sensor,
        state: "1",
        attributes: { ...sensor.attributes, warnings: [floodWarning] },
      },
    },
  });
  await card.locator("details summary").click();
  await expect(card.locator("table.river-table")).toBeVisible();
  const overflow = await card.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await card.screenshot({ path: "test-results/screenshots/warnings-structured-dark-phone.png" });
});

test("warnings card renders alert phase badge and family icons", async ({ page }) => {
  await setup(page);
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const warnings = [
    {
      id: "IDQ20001",
      type: "road_weather_alert",
      title: "Road Weather Alert for Brisbane",
      short_title: "Road Weather Alert",
      phase: "alert",
      group_type: "minor",
      issued: "2026-10-27T04:29:27+00:00",
    },
    {
      id: "IDQ20002",
      type: "bushwalkers_weather_alert",
      title: "Bushwalkers Weather Alert for South East Coast",
      short_title: "Bushwalkers Weather Alert",
      phase: "alert",
      group_type: "minor",
      issued: "2026-10-27T04:29:27+00:00",
    },
    {
      id: "IDQ20003",
      type: "coastal_hazard_warning",
      title: "Coastal Hazard Warning for Sunshine Coast",
      short_title: "Coastal Hazard Warning",
      phase: "update",
      group_type: "major",
      issued: "2026-10-27T04:29:27+00:00",
    },
    {
      id: "IDQ20004",
      type: "severe_weather_warning",
      title: "Severe Weather Warning for Wide Bay",
      short_title: "Severe Weather Warning",
      phase: "new",
      group_type: "major",
      issued: "2026-10-27T04:29:27+00:00",
    },
    {
      id: "IDQ20005",
      type: "marine_wind_warning",
      title: "Strong Wind Warning for Moreton Bay",
      phase: "unknown_phase",
      group_type: "minor",
      issued: "2026-10-27T04:29:27+00:00",
    },
  ];
  const card = await mount(page, "bom-australia-warnings-card", { device: DEVICE }, {
    states: {
      "sensor.brisbane_warnings": {
        ...sensor,
        state: String(warnings.length),
        attributes: { ...sensor.attributes, warnings },
      },
    },
  });
  const rows = card.locator(".warning");
  await expect(rows).toHaveCount(5);

  await expect(rows.nth(0).locator(".badges .badge")).toHaveText(["Road Weather Alert", "Alert"]);
  await expect(rows.nth(1).locator(".badges .badge")).toHaveText(["Bushwalkers Weather Alert", "Alert"]);
  await expect(rows.nth(2).locator(".badges .badge")).toHaveText(["Coastal Hazard Warning", "Update"]);
  await expect(rows.nth(3).locator(".badges .badge")).toHaveText(["Severe Weather Warning", "New"]);
  await expect(rows.nth(4).locator(".badges")).toHaveCount(0);

  const icons = await rows
    .locator(".bubble ha-icon")
    .evaluateAll((els) => els.map((el) => (el as HTMLElement & { icon?: string }).icon));
  expect(icons).toEqual([
    "mdi:road-variant",
    "mdi:hiking",
    "mdi:waves",
    "mdi:weather-pouring",
    "mdi:weather-windy",
  ]);
});

test("now card links to the warnings when there are any", async ({ page }) => {
  await setup(page);
  const sensor = fixture.states["sensor.brisbane_warnings"];
  const card = await mount(page, "bom-australia-now-card", { device: DEVICE }, {
    states: { "sensor.brisbane_warnings": { ...sensor, state: "2", attributes: { ...sensor.attributes, warnings: [WARNING, WARNING] } } },
  });
  await expect(card).toContainText("2 warnings");
});

test("forecast card switches to the hourly forecast", async ({ page }) => {
  await setup(page);
  const card = await mount(page, "bom-australia-forecast-card");
  await expect(card.locator(".day")).toHaveCount(7);
  await card.locator("ha-filter-chip", { hasText: "Hourly" }).click();
  await expect(card.locator(".hour")).toHaveCount(24);
  await card.screenshot({ path: "test-results/screenshots/forecast-hourly-light.png" });
});

test("forecast card honours days and hours options", async ({ page }) => {
  await setup(page);
  const card = await mount(page, "bom-australia-forecast-card", { device: DEVICE, days: 3, show_text: false });
  await expect(card.locator(".day")).toHaveCount(3);
  await expect(card.locator("details")).toHaveCount(0);
  const hourly = await mount(page, "bom-australia-forecast-card", { device: DEVICE, forecast_type: "hourly", hours: 6 });
  await expect(hourly.locator(".hour")).toHaveCount(6);
});

test("forecast card explains an unavailable forecast", async ({ page }) => {
  await setup(page);
  const card = await mount(page, "bom-australia-forecast-card", { device: DEVICE }, { forecast: {} });
  await expect(card).toContainText("The forecast is unavailable at the moment.");
});

test("tapping the current conditions opens more-info", async ({ page }) => {
  await setup(page);
  const card = await mount(page, "bom-australia-now-card");
  const opened = page.evaluate(
    () =>
      new Promise<string>((resolve) =>
        window.addEventListener("hass-more-info", (e) => resolve((e as CustomEvent).detail.entityId), { once: true }),
      ),
  );
  await card.locator(".hero").focus();
  await page.keyboard.press("Enter");
  expect(await opened).toBe("weather.brisbane");
});

test("cards explain missing setup and unavailable data", async ({ page }) => {
  await setup(page);
  const empty = { ...fixture, entities: {}, devices: {} };
  const notSetUp = await mount(page, "bom-australia-now-card", {}, { fixture: empty });
  await expect(notSetUp).toContainText("Add the Bureau of Meteorology integration");

  const missing = await mount(page, "bom-australia-forecast-card", { device: "gone" });
  await expect(missing).toContainText("no longer exists");

  const weather = fixture.states["weather.brisbane"];
  const unavailable = await mount(page, "bom-australia-observations-card", { device: DEVICE }, {
    states: { "weather.brisbane": { ...weather, state: "unavailable" } },
  });
  await expect(unavailable).toContainText("unavailable at the moment");
});

test("cards are listed in the card picker and suggested for the weather entity", async ({ page }) => {
  await setup(page);
  const result = await page.evaluate((fixture) => {
    const cards = (window as unknown as { customCards: { type: string; getEntitySuggestion?: Function }[] }).customCards;
    const all = cards.find((c) => c.type === "bom-australia-card")!;
    const hass = { entities: fixture.entities };
    return {
      types: cards.map((c) => c.type).sort(),
      weather: all.getEntitySuggestion!(hass, "weather.brisbane"),
      sensor: all.getEntitySuggestion!(hass, "sensor.brisbane_temperature"),
    };
  }, fixture);
  expect(result.types).toEqual([
    "bom-australia-card",
    "bom-australia-forecast-card",
    "bom-australia-now-card",
    "bom-australia-observations-card",
    "bom-australia-warnings-card",
  ]);
  expect(result.weather).toEqual({ config: { type: "custom:bom-australia-card", device: DEVICE } });
  expect(result.sensor).toBeNull();
});

test("bundle can load twice", async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => {
    const bundle = "/bom_australia/bom-australia-cards.js?again";
    return import(/* @vite-ignore */ bundle);
  });
  const count = await page.evaluate(
    () => (window as unknown as { customCards: unknown[] }).customCards.length,
  );
  expect(count).toBe(5);
  expect(errors).toEqual([]);
});

test("cards fit a phone-width column", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await setup(page);
  await page.evaluate(() => {
    document.getElementById("grid")!.style.width = "328px";
  });
  for (const { tag } of CARDS) {
    const card = await mount(page, tag);
    const overflow = await card.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow, tag).toBeLessThanOrEqual(0);
  }
  await page.screenshot({ path: "test-results/screenshots/phone-light.png", fullPage: true });
});

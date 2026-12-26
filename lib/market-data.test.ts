import { afterEach, describe, expect, it, vi } from "vitest";
import { cachedFeed, getDashboardData } from "./market-data";
import { buildBookiView, buildShareSummary, missingSignals } from "./market-view";
import { available, fetchJson } from "./providers/shared";
import { calculateBullScore, getBullStatus } from "./scoring";
import { formatKstTimestamp, isoFromBithumbMilliseconds } from "./time";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const hour = 3_600_000;
const week = 7 * 24 * hour;
const now = Date.parse("2026-12-25T16:03:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

describe("request-time refresh", () => {
  it("blocks on the first visit after a week and coalesces repeat visits", async () => {
    vi.useFakeTimers({ now });
    const load = vi.fn(async () => available(Date.now(), iso(Date.now())));
    const read = cachedFeed(load, 300, 1);
    await Promise.all([read(), read()]);
    vi.advanceTimersByTime(299_999);
    expect((await read()).data).toBe(now);
    expect(load).toHaveBeenCalledTimes(1);
    vi.setSystemTime(now + week);
    const results = await Promise.all([read(), read(), read()]);
    expect(results.map((r) => r.data)).toEqual(Array(3).fill(now + week));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("drops expired success on failure, backs off and recovers", async () => {
    vi.useFakeTimers({ now });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi.fn(async () => available(1, iso(Date.now())));
    const read = cachedFeed(load, 60, 1);
    await read();
    vi.advanceTimersByTime(week);
    load.mockRejectedValueOnce(new Error("offline"));
    expect(await read()).toMatchObject({ data: null, error: "offline" });
    vi.advanceTimersByTime(59_999);
    expect((await read()).data).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(1);
    expect((await read()).data).toBe(1);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it.each([1, 36])("checks the %i-hour source limit even on cache hits", async (limit) => {
    vi.useFakeTimers({ now });
    const source = iso(now - limit * hour);
    const read = cachedFeed(async () => available(0, source), 300, limit);
    expect((await read()).data).toBe(0);
    vi.advanceTimersByTime(1);
    expect(await read()).toMatchObject({ data: null, updatedAt: source, error: "Source time stale or invalid" });
    for (const timestamp of ["invalid", iso(now + hour), iso(now - week)]) {
      expect((await cachedFeed(async () => available(1, timestamp), 300, limit)()).data).toBeNull();
    }
  });

  it("bypasses Next persistent fetch caching with a bounded timeout", async () => {
    const request = vi.fn().mockResolvedValue(Response.json({ ok: true }));
    vi.stubGlobal("fetch", request);
    await fetchJson("https://example.test");
    expect(request).toHaveBeenCalledWith(
      "https://example.test",
      expect.objectContaining({
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }),
    );
  });
});

it("keeps KST conversion single across midnight for Unix and skewed Bithumb timestamps", () => {
  for (const timestamp of [now, now + 9 * hour]) {
    const value = isoFromBithumbMilliseconds(timestamp, now);
    expect(value).toBe(iso(now));
    expect(formatKstTimestamp(value)).toBe("2026-12-26 01:03 KST");
  }
  expect(isoFromBithumbMilliseconds(now - week, now)).toBe(iso(now - week));
});

it("isolates failures, preserving history without substituting it for latest data", async () => {
  vi.useFakeTimers({ now });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const status = { timestamp: iso(now), error_code: 0 };
  const request = vi.fn(async (url: string) => {
    if (url.includes("fear-and-greed/latest"))
      return Response.json({
        status,
        data: {
          value: 88,
          value_classification: "Greed",
          update_time: iso(now - week),
        },
      });
    if (url.includes("fear-and-greed/historical"))
      return Response.json({ status, data: [{ value: 99, timestamp: String((now - 24 * hour) / 1000) }] });
    if (url.includes("altcoin-season-index/latest"))
      return Response.json({
        status,
        data: {
          altcoin_index: 0,
          snapshot_time: iso(now),
        },
      });
    if (url.includes("stablecoincharts"))
      return Response.json([
        { date: String(now / 1000), totalCirculatingUSD: { peggedUSD: 100 } },
        { date: String((now - 70 * 24 * hour) / 1000), totalCirculatingUSD: { peggedUSD: 90 } },
      ]);
    return new Response(null, { status: 503 });
  });
  vi.stubGlobal("fetch", request);
  const data = await getDashboardData();
  expect(data.overview.data).toBeNull();
  expect(data.korea.data).toBeNull();
  expect(data.trends.fearGreed.data?.at(-1)?.value).toBe(99);
  expect(data.fearGreed.data).toBeNull();
  expect(data.stablecoins.data).toMatchObject({ change7d: null, change30d: null, usdtDominance: null });
  expect(missingSignals(data)).toContain("Fear & Greed");
  const result = calculateBullScore({
    overview: data.overview.data,
    korea: data.korea.data,
    stablecoins: data.stablecoins.data,
    fearGreed: data.fearGreed.data?.value ?? null,
    altcoinSeason: data.altcoinSeason.data,
  });
  expect(result.categories.altcoinBreadth.score).toBe(0);
  expect(result.categories.riskAppetite.score).toBeNull();
  const summary = buildShareSummary(data, result);
  expect(summary).toContain("알트시즌 0");
  expect(summary).not.toMatch(/공포|88|99|빗썸/);
  expect(summary).toContain("일부 지표");
  expect(buildBookiView(data, result)).not.toContain("극단적인 낙관");
});

it("uses exact status boundaries, available weights and no invented all-missing score", () => {
  expect([0, 30, 31, 50, 51, 70, 71, 85, 86, 100].map(getBullStatus)).toEqual([
    "Cold",
    "Cold",
    "Watch",
    "Watch",
    "Recovery",
    "Recovery",
    "Bullish",
    "Bullish",
    "Overheated",
    "Overheated",
  ]);
  const empty = { overview: null, fearGreed: null, altcoinSeason: null, stablecoins: null, korea: null };
  expect(calculateBullScore(empty).score).toBeNull();
  expect(calculateBullScore({ ...empty, fearGreed: 75 }).score).toBe(100);
  expect(calculateBullScore({ ...empty, altcoinSeason: 0 }).score).toBe(0);
});

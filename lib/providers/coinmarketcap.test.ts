import { afterEach, expect, it, vi } from "vitest";
import { cachedFeed } from "../market-data";
import { getAltcoinSeason, getFearGreed } from "./coinmarketcap";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each(["seconds", "date", "missing"])("handles CMC 429 with %s Retry-After", async (mode) => {
  const now = Date.parse("2026-12-25T12:00:00Z");
  vi.useFakeTimers({ now });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const source = new Date(now - 3_200_000).toISOString();
  const success = (value: number, timestamp: string) => Response.json({
    status: { error_code: 0 }, data: { altcoin_index: value, snapshot_time: timestamp },
  });
  const retry = mode === "date" ? new Date(now + 480_000).toUTCString() : "180";
  const request = vi.fn()
    .mockResolvedValueOnce(success(42, source))
    .mockResolvedValueOnce(new Response(null, {
      status: 429, headers: mode === "missing" ? {} : { "Retry-After": retry },
    }))
    .mockResolvedValueOnce(success(43, new Date(now + 360_000).toISOString()));
  vi.stubGlobal("fetch", request);
  const read = cachedFeed(getAltcoinSeason, 300, 1);
  await read();
  vi.advanceTimersByTime(300_000);
  const [previous, other] = await Promise.all([read(), getFearGreed()]);
  expect(previous).toMatchObject({ data: 42, updatedAt: source });
  expect(other.data).toBeNull();
  expect(request).toHaveBeenCalledTimes(2);
  if (mode !== "missing") {
    vi.advanceTimersByTime(120_000);
    expect((await read()).data).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  }
  vi.advanceTimersByTime(60_000);
  expect((await read()).data).toBe(43);
  expect(request).toHaveBeenCalledTimes(3);
});

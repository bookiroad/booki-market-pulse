import { getCache } from "@vercel/functions";
import type {
  DataResult,
  GlobalMarketTrendPoint,
  MarketOverview,
  MarketTrendPoint,
  Sentiment,
} from "@/types/market";

import { available, fetchJson as requestJson, finiteNumber, RateLimitError, unavailable as failure } from "./shared";

export const CMC_THROTTLED = "CoinMarketCap rate limited";
let resumeAt = 0;
let queue = Promise.resolve();

function sharedCache() {
  if (!process.env.VERCEL_ENV) return;
  const mode = process.env.COINMARKETCAP_API_KEY?.trim() ? "key" : "public";
  return getCache({ namespace: `cmc-v1-${process.env.VERCEL_ENV}-${mode}` });
}

// Share parsed successes only. Keep original timestamps for cachedFeed's age checks.
export function sharedCmc<T>(key: string, load: () => Promise<DataResult<T>>, seconds: number) {
  return async (): Promise<DataResult<T>> => {
    const cache = sharedCache();
    if (!cache) return load();
    const saved = await cache.get(key).catch(() => null) as
      { result: DataResult<T>; fetched: number } | null;
    const age = saved ? Date.now() - saved.fetched : Infinity;
    if (saved && age < seconds * 1000) return saved.result;
    const result = await load();
    if (result.data !== null) {
      await cache.set(key, { result, fetched: Date.now() }, { ttl: 3600 }).catch(() => {});
    } else if (result.error === CMC_THROTTLED && saved && age < 3600_000) {
      return saved.result;
    }
    return result;
  };
}

function unavailable<T>(error: unknown): DataResult<T> {
  if (error instanceof Error && error.message === CMC_THROTTLED) {
    return { data: null, updatedAt: null, error: CMC_THROTTLED };
  }
  return failure<T>(error);
}

// Serialize cache misses so one 429 stops the rest of this instance's batch.
function fetchJson<T>(url: string, headers?: HeadersInit): Promise<T> {
  const deadline = Date.now() + 12_000;
  const result = queue.then(async () => {
    const cache = sharedCache();
    if (cache && Date.now() >= resumeAt) {
      const until = await cache.get("resumeAt").catch(() => null);
      if (typeof until === "number") resumeAt = until;
    }
    if (Date.now() < resumeAt) throw new Error(CMC_THROTTLED);
    resumeAt = 0;
    if (Date.now() >= deadline) throw new Error("CoinMarketCap queue timed out");
    try {
      return await requestJson<T>(url, headers);
    } catch (error) {
      if (!(error instanceof RateLimitError)) throw error;
      const value = error.retryAfter?.trim() ?? "";
      const now = Date.now();
      const retry = /^\d+$/.test(value) ? now + Number(value) * 1000 : Date.parse(value);
      resumeAt = Math.max(now + 60_000, Number.isFinite(retry) ? retry : 0);
      await cache?.set("resumeAt", resumeAt, { ttl: Math.ceil((resumeAt - now) / 1000) }).catch(() => {});
      console.warn(`[CoinMarketCap] HTTP 429, pausing requests for ${Math.ceil((resumeAt - now) / 1000)}s`);
      throw new Error(CMC_THROTTLED);
    }
  });
  queue = result.then(() => {}, () => {});
  return result;
}

const KEYLESS_BASE = "https://pro-api.coinmarketcap.com/public-api";
const AUTHENTICATED_BASE = "https://pro-api.coinmarketcap.com";

interface CmcEnvelope<T> {
  data: T;
  status: {
    timestamp: string;
    error_code: number | string;
    error_message?: string | null;
  };
}

interface GlobalMetricsResponse {
  btc_dominance: number;
  eth_dominance: number;
  last_updated: string;
  quote: { USD: { total_market_cap: number; total_volume_24h: number } };
}

interface FearGreedResponse {
  value: number;
  value_classification: string;
  update_time: string;
}

interface AltcoinSeasonResponse {
  altcoin_index: number;
  snapshot_time: string;
}

interface FearGreedHistoryRow {
  timestamp: string;
  value: number;
  value_classification: string;
}

interface AltcoinSeasonHistoryResponse {
  points: Array<{
    timestamp: string;
    altcoin_index: number;
  }>;
}

interface GlobalMetricsHistoryResponse {
  quotes: Array<{
    timestamp: string;
    btc_dominance: number;
    eth_dominance: number;
    quote: { USD: { total_market_cap: number; total_volume_24h: number } };
  }>;
}

function cmcConfig() {
  const apiKey = process.env.COINMARKETCAP_API_KEY?.trim();
  return apiKey
    ? { baseUrl: AUTHENTICATED_BASE, headers: { "X-CMC_PRO_API_KEY": apiKey } }
    : { baseUrl: KEYLESS_BASE, headers: undefined };
}

function assertSuccess<T>(response: CmcEnvelope<T>): T {
  if (String(response.status?.error_code) !== "0" || !response.data) {
    throw new Error(response.status?.error_message || "CoinMarketCap returned an invalid response");
  }
  return response.data;
}

export async function getCoinMarketCapOverview(): Promise<DataResult<MarketOverview>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const global = assertSuccess(
      await fetchJson<CmcEnvelope<GlobalMetricsResponse>>(
        `${baseUrl}/v1/global-metrics/quotes/latest?convert=USD`,
        headers,
      ),
    );
    return available(
      {
        totalMarketCap: finiteNumber(global.quote?.USD?.total_market_cap, "total_market_cap"),
        volume24h: finiteNumber(global.quote?.USD?.total_volume_24h, "total_volume_24h"),
        btcDominance: finiteNumber(global.btc_dominance, "btc_dominance"),
        ethDominance: finiteNumber(global.eth_dominance, "eth_dominance"),
      },
      global.last_updated,
    );
  } catch (error) {
    return unavailable(error);
  }
}

export async function getFearGreed(): Promise<DataResult<Sentiment["fearGreed"]>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const fear = assertSuccess(
      await fetchJson<CmcEnvelope<FearGreedResponse>>(`${baseUrl}/v3/fear-and-greed/latest`, headers),
    );
    return available(
      {
        value: finiteNumber(fear.value, "fear_and_greed.value"),
        classification: String(fear.value_classification || "Unclassified"),
      },
      fear.update_time,
    );
  } catch (error) {
    return unavailable(error);
  }
}

export async function getAltcoinSeason(): Promise<DataResult<number>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const alt = assertSuccess(
      await fetchJson<CmcEnvelope<AltcoinSeasonResponse>>(`${baseUrl}/v1/altcoin-season-index/latest`, headers),
    );
    return available(finiteNumber(alt.altcoin_index, "altcoin_index"), alt.snapshot_time);
  } catch (error) {
    return unavailable(error);
  }
}

export async function getFearGreedHistory(): Promise<DataResult<MarketTrendPoint[]>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const envelope = await fetchJson<CmcEnvelope<FearGreedHistoryRow[]>>(
      `${baseUrl}/v3/fear-and-greed/historical?limit=30`,
      headers,
    );
    const rows = assertSuccess(envelope)
      .map((row) => ({
        timestamp: Number(row.timestamp),
        value: finiteNumber(row.value, "fear_and_greed.history.value"),
        classification: String(row.value_classification || "Unclassified"),
      }))
      .filter((row) => Number.isFinite(row.timestamp))
      .sort((a, b) => a.timestamp - b.timestamp);
    if (rows.length === 0) throw new Error("CoinMarketCap returned no Fear & Greed history");
    return available(rows, envelope.status.timestamp);
  } catch (error) {
    return unavailable(error);
  }
}

export async function getAltcoinSeasonHistory(): Promise<DataResult<MarketTrendPoint[]>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const envelope = await fetchJson<CmcEnvelope<AltcoinSeasonHistoryResponse>>(
      `${baseUrl}/v1/altcoin-season-index/historical?timeframe=30d`,
      headers,
    );
    const rows = assertSuccess(envelope)
      .points.map((row) => ({
        timestamp: Math.floor(Date.parse(row.timestamp) / 1000),
        value: finiteNumber(row.altcoin_index, "altcoin_season.history.value"),
      }))
      .filter((row) => Number.isFinite(row.timestamp))
      .sort((a, b) => a.timestamp - b.timestamp);
    if (rows.length === 0) throw new Error("CoinMarketCap returned no Altcoin Season history");
    return available(rows, envelope.status.timestamp);
  } catch (error) {
    return unavailable(error);
  }
}

export async function getGlobalMarketHistory(): Promise<DataResult<GlobalMarketTrendPoint[]>> {
  const apiKey = process.env.COINMARKETCAP_API_KEY?.trim();
  if (!apiKey) {
    return { data: null, updatedAt: null, error: "Authenticated Global Metrics history is not configured" };
  }

  try {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86_400_000);
    const params = new URLSearchParams({
      time_start: start.toISOString(),
      time_end: end.toISOString(),
      interval: "1d",
      convert: "USD",
    });
    const envelope = await fetchJson<CmcEnvelope<GlobalMetricsHistoryResponse>>(
      `${AUTHENTICATED_BASE}/v1/global-metrics/quotes/historical?${params}`,
      { "X-CMC_PRO_API_KEY": apiKey },
    );
    const rows = assertSuccess(envelope)
      .quotes.map((row) => ({
        timestamp: Math.floor(Date.parse(row.timestamp) / 1000),
        totalMarketCap: finiteNumber(row.quote?.USD?.total_market_cap, "global_history.total_market_cap"),
        volume24h: finiteNumber(row.quote?.USD?.total_volume_24h, "global_history.total_volume_24h"),
        btcDominance: finiteNumber(row.btc_dominance, "global_history.btc_dominance"),
        ethDominance: finiteNumber(row.eth_dominance, "global_history.eth_dominance"),
      }))
      .filter((row) => Number.isFinite(row.timestamp))
      .sort((a, b) => a.timestamp - b.timestamp);
    if (rows.length === 0) throw new Error("CoinMarketCap returned no Global Metrics history");
    return available(rows, envelope.status.timestamp);
  } catch (error) {
    return unavailable(error);
  }
}

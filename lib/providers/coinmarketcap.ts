import type { DataResult, MarketOverview, MarketTrendPoint, MarketTrends } from "@/types/market";
import { latestIsoTimestamp } from "@/lib/time";
import { available, fetchJson, finiteNumber, unavailable } from "./shared";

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
    const [globalEnvelope, fearEnvelope, altEnvelope] = await Promise.all([
      fetchJson<CmcEnvelope<GlobalMetricsResponse>>(
        `${baseUrl}/v1/global-metrics/quotes/latest?convert=USD`,
        300,
        headers,
      ),
      fetchJson<CmcEnvelope<FearGreedResponse>>(
        `${baseUrl}/v3/fear-and-greed/latest`,
        300,
        headers,
      ),
      fetchJson<CmcEnvelope<AltcoinSeasonResponse>>(
        `${baseUrl}/v1/altcoin-season-index/latest`,
        300,
        headers,
      ),
    ]);

    const global = assertSuccess(globalEnvelope);
    const fear = assertSuccess(fearEnvelope);
    const altcoin = assertSuccess(altEnvelope);

    return available(
      {
        totalMarketCap: finiteNumber(global.quote?.USD?.total_market_cap, "total_market_cap"),
        volume24h: finiteNumber(global.quote?.USD?.total_volume_24h, "total_volume_24h"),
        btcDominance: finiteNumber(global.btc_dominance, "btc_dominance"),
        ethDominance: finiteNumber(global.eth_dominance, "eth_dominance"),
        fearGreed: {
          value: finiteNumber(fear.value, "fear_and_greed.value"),
          classification: String(fear.value_classification || "Unclassified"),
        },
        altcoinSeason: finiteNumber(altcoin.altcoin_index, "altcoin_index"),
      },
      latestIsoTimestamp(
        [global.last_updated, fear.update_time, altcoin.snapshot_time],
        globalEnvelope.status.timestamp,
      ),
    );
  } catch (error) {
    return unavailable(error);
  }
}

async function getFearGreedHistory(): Promise<DataResult<MarketTrendPoint[]>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const envelope = await fetchJson<CmcEnvelope<FearGreedHistoryRow[]>>(
      `${baseUrl}/v3/fear-and-greed/historical?limit=30`,
      900,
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

async function getAltcoinSeasonHistory(): Promise<DataResult<MarketTrendPoint[]>> {
  try {
    const { baseUrl, headers } = cmcConfig();
    const envelope = await fetchJson<CmcEnvelope<AltcoinSeasonHistoryResponse>>(
      `${baseUrl}/v1/altcoin-season-index/historical?timeframe=30d`,
      900,
      headers,
    );
    const rows = assertSuccess(envelope).points
      .map((row) => ({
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

export async function getCoinMarketCapTrends(): Promise<MarketTrends> {
  const [fearGreed, altcoinSeason] = await Promise.all([
    getFearGreedHistory(),
    getAltcoinSeasonHistory(),
  ]);
  return { fearGreed, altcoinSeason };
}

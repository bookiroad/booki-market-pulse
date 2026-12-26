import type { DataResult, StablecoinHistoryPoint, StablecoinLiquidity } from "@/types/market";
import { isoFromUnixSeconds } from "../time";
import { available, fetchJson, finiteNumber, unavailable } from "./shared";

const STABLECOIN_API = "https://stablecoins.llama.fi";

interface ChartRow {
  date: string;
  totalCirculatingUSD?: { peggedUSD?: number };
}

interface StablecoinList {
  peggedAssets?: Array<{
    symbol?: string;
    price?: number;
    circulating?: { peggedUSD?: number };
  }>;
}

function percentChange(current: number, previous?: StablecoinHistoryPoint): number | null {
  if (!previous || previous.marketCap <= 0) return null;
  return ((current - previous.marketCap) / previous.marketCap) * 100;
}

function closestAtOrBefore(
  rows: StablecoinHistoryPoint[],
  targetTimestamp: number,
): StablecoinHistoryPoint | undefined {
  return [...rows].reverse().find((row) => row.timestamp <= targetTimestamp && targetTimestamp - row.timestamp < 86_400);
}

export async function getStablecoinLiquidity(): Promise<DataResult<StablecoinLiquidity>> {
  try {
    const [chartResponse, listResponse] = await Promise.all([
      fetchJson<ChartRow[]>(`${STABLECOIN_API}/stablecoincharts/all`),
      fetchJson<StablecoinList>(`${STABLECOIN_API}/stablecoins?includePrices=true`).catch(() => null),
    ]);

    const now = Math.floor(Date.now() / 1000);
    const validRows = chartResponse
      .map((row) => ({
        timestamp: Number(row.date),
        marketCap: Number(row.totalCirculatingUSD?.peggedUSD),
      }))
      .filter(
        (row) =>
          Number.isFinite(row.timestamp) &&
          Number.isFinite(row.marketCap) &&
          row.marketCap > 0 &&
          row.timestamp <= now,
      )
      .sort((a, b) => a.timestamp - b.timestamp);

    const latest = validRows.at(-1);
    if (!latest) throw new Error("DeFiLlama returned no current stablecoin history");

    const sevenDaysAgo = closestAtOrBefore(validRows, latest.timestamp - 7 * 86_400);
    const thirtyDaysAgo = closestAtOrBefore(validRows, latest.timestamp - 30 * 86_400);
    const usdt = listResponse?.peggedAssets?.find((asset) => asset.symbol === "USDT");
    const usdtSupply = usdt?.circulating?.peggedUSD;
    const usdtPrice = typeof usdt?.price === "number" ? usdt.price : null;
    const usdtMarketCap =
      usdtPrice !== null && Number.isFinite(usdtPrice) && typeof usdtSupply === "number" && Number.isFinite(usdtSupply)
        ? usdtSupply * usdtPrice
        : null;

    return available(
      {
        totalMarketCap: finiteNumber(latest.marketCap, "stablecoin.total_market_cap"),
        change7d: percentChange(latest.marketCap, sevenDaysAgo),
        change30d: percentChange(latest.marketCap, thirtyDaysAgo),
        usdtDominance: usdtMarketCap === null ? null : (usdtMarketCap / latest.marketCap) * 100,
        history: validRows.filter((row) => row.timestamp >= latest.timestamp - 90 * 86_400),
      },
      isoFromUnixSeconds(latest.timestamp, "stablecoin.date"),
    );
  } catch (error) {
    return unavailable(error);
  }
}

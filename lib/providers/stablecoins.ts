import type { DataResult, StablecoinHistoryPoint, StablecoinLiquidity } from "@/types/market";
import { isoFromUnixSeconds } from "@/lib/time";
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
  return [...rows].reverse().find((row) => row.timestamp <= targetTimestamp);
}

export async function getStablecoinLiquidity(): Promise<DataResult<StablecoinLiquidity>> {
  try {
    const [chartResponse, listResponse] = await Promise.all([
      fetchJson<ChartRow[]>(`${STABLECOIN_API}/stablecoincharts/all`, 900),
      fetchJson<StablecoinList>(`${STABLECOIN_API}/stablecoins?includePrices=true`, 900),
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
          row.timestamp <= now + 86_400,
      )
      .sort((a, b) => a.timestamp - b.timestamp);

    const latest = validRows.at(-1);
    if (!latest) throw new Error("DeFiLlama returned no current stablecoin history");

    const sevenDaysAgo = closestAtOrBefore(validRows, latest.timestamp - 7 * 86_400);
    const thirtyDaysAgo = closestAtOrBefore(validRows, latest.timestamp - 30 * 86_400);
    const usdt = listResponse.peggedAssets?.find((asset) => asset.symbol === "USDT");
    const usdtSupply = usdt?.circulating?.peggedUSD;
    const usdtPrice = typeof usdt?.price === "number" ? usdt.price : 1;
    const usdtMarketCap =
      typeof usdtSupply === "number" && Number.isFinite(usdtSupply)
        ? usdtSupply * usdtPrice
        : null;

    return available(
      {
        totalMarketCap: finiteNumber(latest.marketCap, "stablecoin.total_market_cap"),
        change7d: percentChange(latest.marketCap, sevenDaysAgo),
        change30d: percentChange(latest.marketCap, thirtyDaysAgo),
        usdtDominance: usdtMarketCap === null ? null : (usdtMarketCap / latest.marketCap) * 100,
        history: validRows.slice(-91),
      },
      isoFromUnixSeconds(latest.timestamp, "stablecoin.date"),
    );
  } catch (error) {
    return unavailable(error);
  }
}

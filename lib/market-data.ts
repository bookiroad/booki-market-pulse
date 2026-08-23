import { getKoreaMarketHeat } from "@/lib/providers/bithumb";
import { getCoinMarketCapOverview, getCoinMarketCapTrends } from "@/lib/providers/coinmarketcap";
import { getEtfFlows } from "@/lib/providers/etf";
import { getStablecoinLiquidity } from "@/lib/providers/stablecoins";
import type { DashboardData } from "@/types/market";

export async function getDashboardData(): Promise<DashboardData> {
  const [overview, trends, stablecoins, korea, etfFlows] = await Promise.all([
    getCoinMarketCapOverview(),
    getCoinMarketCapTrends(),
    getStablecoinLiquidity(),
    getKoreaMarketHeat(),
    getEtfFlows(),
  ]);

  return { overview, trends, stablecoins, korea, etfFlows };
}

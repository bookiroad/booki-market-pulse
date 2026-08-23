import { getKoreaMarketHeat } from "@/lib/providers/bithumb";
import { getCoinMarketCapOverview } from "@/lib/providers/coinmarketcap";
import { getStablecoinLiquidity } from "@/lib/providers/stablecoins";
import type { DashboardData } from "@/types/market";

export async function getDashboardData(): Promise<DashboardData> {
  const [overview, stablecoins, korea] = await Promise.all([
    getCoinMarketCapOverview(),
    getStablecoinLiquidity(),
    getKoreaMarketHeat(),
  ]);

  return { overview, stablecoins, korea };
}

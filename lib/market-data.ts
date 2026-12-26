import { getKoreaMarketHeat } from "./providers/bithumb";
import {
  CMC_THROTTLED,
  sharedCmc,
  getCoinMarketCapOverview,
  getFearGreed,
  getAltcoinSeason,
  getFearGreedHistory,
  getAltcoinSeasonHistory,
  getGlobalMarketHistory,
} from "./providers/coinmarketcap";
import { getEtfFlows } from "./providers/etf";
import { getStablecoinLiquidity } from "./providers/stablecoins";
import { unavailable } from "./providers/shared";
import type { DashboardData, DataResult } from "@/types/market";

// One slot per feed per server instance. Always enforce the source age limit.
export function cachedFeed<T>(load: () => Promise<DataResult<T>>, seconds: number, maxAgeHours?: number) {
  let cached: DataResult<T> | undefined;
  let pending: Promise<DataResult<T>> | undefined;
  let expires = 0;

  function validate(result: DataResult<T>): DataResult<T> {
    if (maxAgeHours === undefined || result.data === null) return result;
    const age = Date.now() - Date.parse(result.updatedAt ?? "");
    if (!Number.isFinite(age) || age < -300_000 || age > maxAgeHours * 3_600_000) {
      return { data: null, updatedAt: result.updatedAt ?? null, error: "Source time stale or invalid" };
    }
    return result;
  }

  return async () => {
    if (cached && Date.now() < expires) return validate(cached);
    pending ??= load()
      .catch(unavailable<T>)
      .then((result) => {
        // Only latest feeds with an explicit source-age limit can bridge a CMC cooldown.
        const fallback = result.error === CMC_THROTTLED && maxAgeHours !== undefined && cached
          ? validate(cached)
          : undefined;
        cached = fallback?.data != null ? fallback : validate(result);
        expires = Date.now() + 1000 * (result.data === null || cached.data === null ? 60 : seconds);
        pending = undefined;
        return cached;
      });
    return pending;
  };
}

function cmcFeed<T>(key: string, load: () => Promise<DataResult<T>>, seconds: number, maxAgeHours?: number) {
  return cachedFeed(sharedCmc(key, load, seconds), process.env.VERCEL_ENV ? 60 : seconds, maxAgeHours);
}

const overviewFeed = cmcFeed("overview", getCoinMarketCapOverview, 300, 1);
const fearFeed = cmcFeed("fear", getFearGreed, 300, 36);
const altFeed = cmcFeed("alt", getAltcoinSeason, 300, 36);
const fearHistory = cmcFeed("fear-history", getFearGreedHistory, 900);
const altHistory = cmcFeed("alt-history", getAltcoinSeasonHistory, 900);
const globalHistory = cmcFeed("global-history", getGlobalMarketHistory, 3600);
const stableFeed = cachedFeed(getStablecoinLiquidity, 900, 36);
const koreaFeed = cachedFeed(getKoreaMarketHeat, 60, 1);
const etfFeed = cachedFeed(getEtfFlows, 300, 36);

export async function getDashboardData(): Promise<DashboardData> {
  const [overview, fearGreed, altcoinSeason, stablecoins, korea, etfFlows, fear, alt, globalMarket] =
    await Promise.all([
      overviewFeed(),
      fearFeed(),
      altFeed(),
      stableFeed(),
      koreaFeed(),
      etfFeed(),
      fearHistory(),
      altHistory(),
      globalHistory(),
    ]);
  return {
    overview,
    fearGreed,
    altcoinSeason,
    stablecoins,
    korea,
    etfFlows,
    trends: { fearGreed: fear, altcoinSeason: alt, globalMarket },
  };
}

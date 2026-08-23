import type {
  BullScoreResult,
  EtfFlowData,
  KoreaMarketHeat,
  MarketOverview,
  ScoreCategory,
  StablecoinLiquidity,
} from "@/types/market";

export interface ScoringInput {
  overview: MarketOverview | null;
  stablecoins: StablecoinLiquidity | null;
  korea: KoreaMarketHeat | null;
  etfFlows?: EtfFlowData | null;
}

interface WeightedSignal {
  value: number | null;
  weight: number;
}

const CATEGORY_MAX = {
  marketActivity: 20,
  capitalInflow: 25,
  altcoinBreadth: 20,
  riskAppetite: 15,
  marketStructure: 20,
} as const;

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

function interpolate(value: number, points: Array<[number, number]>): number {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  if (value <= sorted[0][0]) return sorted[0][1];
  if (value >= sorted.at(-1)![0]) return sorted.at(-1)![1];

  for (let index = 1; index < sorted.length; index += 1) {
    const [rightX, rightY] = sorted[index];
    const [leftX, leftY] = sorted[index - 1];
    if (value <= rightX) {
      const progress = (value - leftX) / (rightX - leftX);
      return leftY + (rightY - leftY) * progress;
    }
  }

  return 0;
}

function normalizedWeighted(signals: WeightedSignal[]): number | null {
  const available = signals.filter(
    (signal): signal is { value: number; weight: number } => signal.value !== null,
  );
  const weight = available.reduce((sum, signal) => sum + signal.weight, 0);
  if (weight === 0) return null;
  return clamp(available.reduce((sum, signal) => sum + signal.value * signal.weight, 0) / weight);
}

function category(max: number, normalized: number | null, explanation: string): ScoreCategory {
  return {
    score: normalized === null ? null : Math.round((normalized / 100) * max * 10) / 10,
    max,
    normalized: normalized === null ? null : Math.round(normalized),
    explanation,
  };
}

function marketActivity(overview: MarketOverview | null, korea: KoreaMarketHeat | null): ScoreCategory {
  if (!overview) return category(CATEGORY_MAX.marketActivity, null, "Global market activity data is unavailable.");
  const ratio = overview.totalMarketCap > 0 ? overview.volume24h / overview.totalMarketCap : 0;
  const normalized = normalizedWeighted([
    { value: interpolate(overview.totalMarketCap, [[5e11, 15], [1.5e12, 50], [3e12, 85], [5e12, 100]]), weight: 20 },
    { value: interpolate(overview.volume24h, [[2e10, 10], [7e10, 50], [1.5e11, 85], [3e11, 100]]), weight: 30 },
    { value: interpolate(ratio, [[0.015, 10], [0.035, 45], [0.06, 80], [0.1, 100]]), weight: 40 },
    { value: korea ? interpolate(korea.volumeWeightedPositiveBreadth, [[20, 15], [50, 55], [75, 90], [90, 100]]) : null, weight: 10 },
  ]);
  return category(CATEGORY_MAX.marketActivity, normalized, `24h volume is ${(ratio * 100).toFixed(1)}% of total market cap${korea ? ", with Korea trading breadth included" : ""}.`);
}

function capitalInflow(stablecoins: StablecoinLiquidity | null, etfFlows: EtfFlowData | null): ScoreCategory {
  const stableSignals: WeightedSignal[] = stablecoins
    ? [
        { value: interpolate(stablecoins.totalMarketCap, [[8e10, 15], [1.5e11, 50], [2.5e11, 85], [3.5e11, 100]]), weight: 20 },
        { value: stablecoins.change7d === null ? null : interpolate(stablecoins.change7d, [[-5, 5], [-1, 30], [0, 50], [2, 75], [5, 100]]), weight: 35 },
        { value: stablecoins.change30d === null ? null : interpolate(stablecoins.change30d, [[-10, 5], [-2, 30], [0, 50], [5, 80], [10, 100]]), weight: 45 },
      ]
    : [];
  const etfSignal: WeightedSignal = {
    value: etfFlows ? interpolate(etfFlows.netFlowUsd, [[-2e9, 5], [0, 50], [2e9, 75], [6e9, 100]]) : null,
    weight: 25,
  };
  const normalized = normalizedWeighted([
    ...stableSignals.map((signal) => ({ ...signal, weight: signal.weight * 0.75 })),
    etfSignal,
  ]);
  const explanation = stablecoins
    ? `Stablecoin supply is ${stablecoins.change30d === null ? "missing a 30-day comparison" : `${stablecoins.change30d >= 0 ? "+" : ""}${stablecoins.change30d.toFixed(1)}% over 30 days`}; ETF flows are ${etfFlows ? "included" : "unavailable"}.`
    : etfFlows
      ? "Stablecoin liquidity is unavailable; the category uses the configured ETF flow input."
      : "Stablecoin and ETF flow data are unavailable.";
  return category(CATEGORY_MAX.capitalInflow, normalized, explanation);
}

function altcoinBreadth(overview: MarketOverview | null, korea: KoreaMarketHeat | null): ScoreCategory {
  const momentum = korea
    ? 0.7 * interpolate(korea.above5Percent, [[0, 0], [10, 35], [25, 75], [45, 100]]) +
      0.3 * interpolate(korea.above10Percent, [[0, 0], [5, 40], [15, 80], [30, 100]])
    : null;
  const normalized = normalizedWeighted([
    { value: overview ? clamp(overview.altcoinSeason) : null, weight: 40 },
    { value: korea ? clamp(korea.positivePercent) : null, weight: 20 },
    // The +10% cohort refines the +5% momentum signal instead of adding a hidden sixth weight.
    { value: momentum, weight: 15 },
    { value: korea ? clamp(korea.volumeWeightedPositiveBreadth) : null, weight: 25 },
  ]);
  return category(
    CATEGORY_MAX.altcoinBreadth,
    normalized,
    overview && korea
      ? `Altcoin Season is ${Math.round(overview.altcoinSeason)}, while ${korea.volumeWeightedPositiveBreadth.toFixed(1)}% of Korea trading value is in rising assets.`
      : overview
        ? `Altcoin Season is ${Math.round(overview.altcoinSeason)}; Korea breadth is unavailable.`
        : korea
          ? `Korea raw and volume-weighted breadth are available; global altcoin season is unavailable.`
          : "Global and Korea breadth data are unavailable.",
  );
}

export function riskAppetiteValue(fearGreed: number): number {
  return clamp(interpolate(fearGreed, [[0, 5], [20, 15], [40, 40], [55, 65], [75, 100], [85, 78], [95, 48], [100, 30]]));
}

function riskAppetite(overview: MarketOverview | null): ScoreCategory {
  if (!overview) return category(CATEGORY_MAX.riskAppetite, null, "Sentiment data is unavailable.");
  const value = overview.fearGreed.value;
  return category(
    CATEGORY_MAX.riskAppetite,
    riskAppetiteValue(value),
    value >= 90
      ? `Fear & Greed is ${Math.round(value)}; extreme readings receive an overheating penalty.`
      : `Fear & Greed is ${Math.round(value)}; strong but non-extreme appetite scores highest.`,
  );
}

function marketStructure(overview: MarketOverview | null, korea: KoreaMarketHeat | null): ScoreCategory {
  if (!overview) return category(CATEGORY_MAX.marketStructure, null, "Global market structure data is unavailable.");
  const participation = normalizedWeighted([
    { value: clamp(overview.altcoinSeason), weight: 55 },
    { value: korea ? clamp(korea.volumeWeightedPositiveBreadth) : null, weight: 45 },
  ]) ?? 50;
  const btcContext = overview.btcDominance >= 62
    ? interpolate(participation, [[0, 25], [50, 40], [100, 58]])
    : overview.btcDominance < 44
      ? interpolate(participation, [[0, 25], [50, 55], [100, 88]])
      : interpolate(participation, [[0, 35], [50, 65], [100, 92]]);
  const normalized = normalizedWeighted([
    { value: btcContext, weight: 45 },
    { value: interpolate(overview.ethDominance, [[8, 20], [12, 45], [18, 80], [24, 100]]), weight: 25 },
    { value: participation, weight: 30 },
  ]);
  return category(
    CATEGORY_MAX.marketStructure,
    normalized,
    `BTC dominance is ${overview.btcDominance.toFixed(1)}% and is evaluated together with ETH participation and market breadth.`,
  );
}

export function getBullStatus(score: number | null): BullScoreResult["status"] {
  if (score === null) return "Unavailable";
  if (score <= 30) return "Cold";
  if (score <= 50) return "Watch";
  if (score <= 70) return "Recovery";
  if (score <= 85) return "Bullish";
  return "Overheated";
}

export function calculateBullScore(input: ScoringInput): BullScoreResult {
  const categories = {
    marketActivity: marketActivity(input.overview, input.korea),
    capitalInflow: capitalInflow(input.stablecoins, input.etfFlows ?? null),
    altcoinBreadth: altcoinBreadth(input.overview, input.korea),
    riskAppetite: riskAppetite(input.overview),
    marketStructure: marketStructure(input.overview, input.korea),
  };
  const available = Object.values(categories).filter(
    (item): item is ScoreCategory & { score: number } => item.score !== null,
  );
  const availableMax = available.reduce((sum, item) => sum + item.max, 0);
  const score = availableMax === 0
    ? null
    : Math.round(clamp((available.reduce((sum, item) => sum + item.score, 0) / availableMax) * 100));

  return { score, status: getBullStatus(score), categories };
}

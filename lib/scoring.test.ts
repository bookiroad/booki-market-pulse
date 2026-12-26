import { describe, expect, it } from "vitest";
import { calculateBullScore, riskAppetiteValue } from "./scoring";
import type { KoreaMarketHeat, MarketOverview, StablecoinLiquidity } from "../types/market";

type Snapshot = MarketOverview & { fearGreed: { value: number; classification: string }; altcoinSeason: number };
const overview = (overrides: Partial<Snapshot> = {}): Snapshot => ({
  totalMarketCap: 2e12,
  volume24h: 8e10,
  btcDominance: 54,
  ethDominance: 16,
  fearGreed: { value: 50, classification: "Neutral" },
  altcoinSeason: 45,
  ...overrides,
});

const stablecoins = (change7d: number, change30d: number): StablecoinLiquidity => ({
  totalMarketCap: 2e11,
  change7d,
  change30d,
  usdtDominance: 60,
  history: [],
});

const korea = (
  positive: number,
  weighted: number,
  above5 = positive / 3,
  above10 = positive / 6,
): KoreaMarketHeat => ({
  listedAssets: 200,
  trackedAssets: 200,
  positivePercent: positive,
  above5Percent: above5,
  above10Percent: above10,
  belowMinus5Percent: Math.max(0, (100 - positive) / 3),
  volumeWeightedPositiveBreadth: weighted,
  topGainers: [],
  topByTradingValue: [],
});

const scenarios = [
  {
    name: "cold market",
    expected: "Cold",
    input: {
      overview: overview({
        totalMarketCap: 5e11,
        volume24h: 8e9,
        btcDominance: 66,
        ethDominance: 8,
        fearGreed: { value: 12, classification: "Extreme Fear" },
        altcoinSeason: 5,
      }),
      stablecoins: stablecoins(-6, -12),
      korea: korea(8, 5, 1, 0),
    },
  },
  {
    name: "neutral watch market",
    expected: "Watch",
    input: {
      overview: overview({ volume24h: 4e10, fearGreed: { value: 40, classification: "Fear" }, altcoinSeason: 25 }),
      stablecoins: stablecoins(-1, -2),
      korea: korea(35, 30, 6, 2),
    },
  },
  {
    name: "recovery market",
    expected: "Recovery",
    input: {
      overview: overview({
        volume24h: 1e11,
        fearGreed: { value: 58, classification: "Greed" },
        altcoinSeason: 55,
      }),
      stablecoins: stablecoins(1, 2),
      korea: korea(58, 60, 18, 7),
    },
  },
  {
    name: "bullish market",
    expected: "Bullish",
    input: {
      overview: overview({
        totalMarketCap: 2.5e12,
        volume24h: 1.5e11,
        btcDominance: 50,
        ethDominance: 18,
        fearGreed: { value: 70, classification: "Greed" },
        altcoinSeason: 72,
      }),
      stablecoins: stablecoins(2.5, 5),
      korea: korea(68, 72, 28, 13),
    },
  },
  {
    name: "overheated market",
    expected: "Overheated",
    input: {
      overview: overview({
        totalMarketCap: 5e12,
        volume24h: 4e11,
        btcDominance: 46,
        ethDominance: 24,
        fearGreed: { value: 78, classification: "Extreme Greed" },
        altcoinSeason: 98,
      }),
      stablecoins: stablecoins(7, 13),
      korea: korea(94, 96, 65, 42),
    },
  },
] as const;

describe("calculateBullScore", () => {
  for (const scenario of scenarios) {
    it(`classifies a ${scenario.name}`, () => {
      const result = calculateBullScore({
        ...scenario.input,
        fearGreed: scenario.input.overview.fearGreed.value,
        altcoinSeason: scenario.input.overview.altcoinSeason,
      });
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.status).toBe(scenario.expected);
    });
  }

  it("rescales the total when stablecoin data is missing", () => {
    const result = calculateBullScore({
      overview: overview(),
      fearGreed: 50,
      altcoinSeason: 45,
      stablecoins: null,
      korea: korea(55, 60),
    });
    expect(result.categories.capitalInflow.score).toBeNull();
    expect(result.score).not.toBeNull();
  });

  it("rescales available signals when Bithumb data is missing", () => {
    const result = calculateBullScore({
      overview: overview(),
      fearGreed: 50,
      altcoinSeason: 45,
      stablecoins: stablecoins(1, 3),
      korea: null,
    });
    expect(result.categories.altcoinBreadth.score).toBe(9);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("penalizes extreme Fear & Greed compared with strong non-extreme appetite", () => {
    expect(riskAppetiteValue(98)).toBeLessThan(riskAppetiteValue(75));
  });
});

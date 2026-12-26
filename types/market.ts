export type SignalTone = "strong" | "neutral" | "weak";

export interface DataResult<T> {
  data: T | null;
  updatedAt: string | null;
  error: string | null;
}

export interface MarketOverview {
  totalMarketCap: number;
  volume24h: number;
  btcDominance: number;
  ethDominance: number;
}

export interface Sentiment {
  fearGreed: {
    value: number;
    classification: string;
  };
  altcoinSeason: number;
}

export interface MarketTrendPoint {
  timestamp: number;
  value: number;
  classification?: string;
}

export interface GlobalMarketTrendPoint {
  timestamp: number;
  totalMarketCap: number;
  volume24h: number;
  btcDominance: number;
  ethDominance: number;
}

export interface MarketTrends {
  fearGreed: DataResult<MarketTrendPoint[]>;
  altcoinSeason: DataResult<MarketTrendPoint[]>;
  globalMarket: DataResult<GlobalMarketTrendPoint[]>;
}

export interface StablecoinHistoryPoint {
  timestamp: number;
  marketCap: number;
}

export interface StablecoinLiquidity {
  totalMarketCap: number;
  change7d: number | null;
  change30d: number | null;
  usdtDominance: number | null;
  history: StablecoinHistoryPoint[];
}

export interface KoreaAsset {
  market: string;
  symbol: string;
  name: string;
  price: number;
  changeSinceClose: number;
  tradingValue24h: number;
}

export interface KoreaMarketHeat {
  listedAssets: number;
  trackedAssets: number;
  positivePercent: number;
  above5Percent: number;
  above10Percent: number;
  belowMinus5Percent: number;
  volumeWeightedPositiveBreadth: number;
  topGainers: KoreaAsset[];
  topByTradingValue: KoreaAsset[];
}

export interface EtfFlowData {
  netFlowUsd: number;
  period: string;
  sourceLabel: string;
}

export interface ScoreCategory {
  score: number | null;
  max: number;
  normalized: number | null;
  explanation: string;
}

export interface BullScoreResult {
  score: number | null;
  status: "Cold" | "Watch" | "Recovery" | "Bullish" | "Overheated" | "Unavailable";
  categories: {
    marketActivity: ScoreCategory;
    capitalInflow: ScoreCategory;
    altcoinBreadth: ScoreCategory;
    riskAppetite: ScoreCategory;
    marketStructure: ScoreCategory;
  };
}

export interface DashboardData {
  overview: DataResult<MarketOverview>;
  fearGreed: DataResult<Sentiment["fearGreed"]>;
  altcoinSeason: DataResult<number>;
  trends: MarketTrends;
  stablecoins: DataResult<StablecoinLiquidity>;
  korea: DataResult<KoreaMarketHeat>;
  etfFlows: DataResult<EtfFlowData>;
}

import type { DataResult, KoreaAsset, KoreaMarketHeat } from "@/types/market";
import { isoFromBithumbMilliseconds } from "../time";
import { available, fetchJson, finiteNumber, unavailable } from "./shared";

const BITHUMB_API = "https://api.bithumb.com";
const TICKER_BATCH_SIZE = 100;

interface BithumbMarket {
  market: string;
  korean_name: string;
  english_name: string;
}

interface BithumbTicker {
  market: string;
  trade_price: number;
  signed_change_rate: number;
  acc_trade_price_24h: number;
  timestamp: number;
}

function chunks<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

function percentage(count: number, total: number): number {
  return total > 0 ? (count / total) * 100 : 0;
}

export async function getKoreaMarketHeat(): Promise<DataResult<KoreaMarketHeat>> {
  try {
    const markets = await fetchJson<BithumbMarket[]>(`${BITHUMB_API}/v1/market/all`);
    const krwMarkets = markets.filter((market) => market.market.startsWith("KRW-"));
    if (krwMarkets.length === 0) throw new Error("Bithumb returned no KRW markets");

    const tickerBatches = await Promise.all(
      chunks(krwMarkets, TICKER_BATCH_SIZE).map((batch) =>
        fetchJson<BithumbTicker[]>(
          `${BITHUMB_API}/v1/ticker?markets=${batch.map((item) => item.market).join(",")}`,
        ),
      ),
    );

    const marketNames = new Map(krwMarkets.map((market) => [market.market, market.korean_name]));
    const assets: KoreaAsset[] = tickerBatches
      .flat()
      .map((ticker) => ({
        market: ticker.market,
        symbol: ticker.market.replace(/^KRW-/, ""),
        name: marketNames.get(ticker.market) || ticker.market.replace(/^KRW-/, ""),
        price: finiteNumber(ticker.trade_price, `${ticker.market}.trade_price`),
        changeSinceClose: finiteNumber(ticker.signed_change_rate, `${ticker.market}.change_rate`) * 100,
        tradingValue24h: finiteNumber(
          ticker.acc_trade_price_24h,
          `${ticker.market}.acc_trade_price_24h`,
        ),
      }))
      .filter((asset) => asset.tradingValue24h >= 0);

    if (assets.length === 0) throw new Error("Bithumb returned no usable tickers");

    const totalTradingValue = assets.reduce((sum, asset) => sum + asset.tradingValue24h, 0);
    const positiveTradingValue = assets
      .filter((asset) => asset.changeSinceClose > 0)
      .reduce((sum, asset) => sum + asset.tradingValue24h, 0);
    const latestTimestamp = Math.max(...tickerBatches.flat().map((ticker) => ticker.timestamp));

    return available(
      {
        listedAssets: krwMarkets.length,
        trackedAssets: assets.length,
        positivePercent: percentage(assets.filter((asset) => asset.changeSinceClose > 0).length, assets.length),
        above5Percent: percentage(assets.filter((asset) => asset.changeSinceClose >= 5).length, assets.length),
        above10Percent: percentage(assets.filter((asset) => asset.changeSinceClose >= 10).length, assets.length),
        belowMinus5Percent: percentage(assets.filter((asset) => asset.changeSinceClose <= -5).length, assets.length),
        volumeWeightedPositiveBreadth:
          totalTradingValue > 0 ? (positiveTradingValue / totalTradingValue) * 100 : 0,
        topGainers: [...assets].sort((a, b) => b.changeSinceClose - a.changeSinceClose).slice(0, 10),
        topByTradingValue: [...assets]
          .sort((a, b) => b.tradingValue24h - a.tradingValue24h)
          .slice(0, 10),
      },
      isoFromBithumbMilliseconds(latestTimestamp),
    );
  } catch (error) {
    return unavailable(error);
  }
}

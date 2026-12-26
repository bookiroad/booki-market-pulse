import { connection } from "next/server";
import { BullScore } from "@/components/bull-score";
import { MarketTable } from "@/components/market-table";
import { MarketTrends, OptionalGlobalTrends } from "@/components/market-trends";
import { ShareActions } from "@/components/share-actions";
import { StablecoinChart } from "@/components/stablecoin-chart";
import { buildBookiView, buildShareSummary, missingSignals } from "@/lib/market-view";
import { getDashboardData } from "@/lib/market-data";
import { calculateBullScore } from "@/lib/scoring";
import { formatKstTimestamp } from "@/lib/time";
import type { KoreaMarketHeat, MarketOverview, SignalTone, StablecoinLiquidity } from "@/types/market";

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});
const compactKrw = new Intl.NumberFormat("ko-KR", {
  style: "currency",
  currency: "KRW",
  notation: "compact",
  maximumFractionDigits: 1,
});
const percent = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function breadthTone(value: number): SignalTone {
  return value >= 60 ? "strong" : value >= 40 ? "neutral" : "weak";
}
function trendTone(value: number | null): SignalTone {
  return value === null ? "neutral" : value > 0.5 ? "strong" : value < -0.5 ? "weak" : "neutral";
}

function StatusDot({ tone }: { tone: SignalTone }) {
  return <span className={`status-dot status-${tone}`} aria-label={`상태: ${tone}`} />;
}

function UnavailableCard({
  title,
  message = "Data temporarily unavailable",
}: {
  title: string;
  message?: string;
}) {
  return (
    <div className="unavailable" role="status">
      <span className="status-dot status-weak" />
      <div>
        <p>{title}</p>
        <span>{message}</span>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  updatedAt,
}: {
  eyebrow: string;
  title: string;
  description: string;
  updatedAt?: string | null;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={title.toLowerCase().replaceAll(" ", "-")}>{title}</h2>
        <p className="section-description">{description}</p>
      </div>
      {updatedAt !== undefined && <p className="updated">Source · {formatKstTimestamp(updatedAt)}</p>}
    </div>
  );
}

function MarketOverviewPanel({ data }: { data: MarketOverview }) {
  const cards = [
    ["Total Market Cap", compactUsd.format(data.totalMarketCap)],
    ["24h Trading Volume", compactUsd.format(data.volume24h)],
    ["BTC Dominance", `${percent.format(data.btcDominance)}%`],
    ["ETH Dominance", `${percent.format(data.ethDominance)}%`],
  ];
  const ratio = data.totalMarketCap > 0 ? (data.volume24h / data.totalMarketCap) * 100 : 0;
  const interpretation =
    data.btcDominance >= 60
      ? "BTC 비중이 높은 가운데 시장 참여가 선택적으로 확산되는 구조입니다."
      : data.ethDominance >= 18
        ? "BTC 외에도 ETH 참여가 비교적 뚜렷한 시장 구조입니다."
        : "주요 자산의 시장 비중은 균형 범위에 있으며 거래 활동의 확산 여부를 함께 볼 필요가 있습니다.";
  return (
    <div className="overview-panel panel">
      <div className="overview-kpis">
        {cards.map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <p className="overview-note">
        <b>24h turnover {percent.format(ratio)}%</b>
        <span>{interpretation}</span>
      </p>
    </div>
  );
}

function StablecoinFacts({ data }: { data: StablecoinLiquidity }) {
  const facts = [
    ["Total Market Cap", compactUsd.format(data.totalMarketCap), "neutral" as const],
    [
      "7d Change",
      data.change7d === null ? "N/A" : `${data.change7d >= 0 ? "+" : ""}${percent.format(data.change7d)}%`,
      trendTone(data.change7d),
    ],
    [
      "30d Change",
      data.change30d === null ? "N/A" : `${data.change30d >= 0 ? "+" : ""}${percent.format(data.change30d)}%`,
      trendTone(data.change30d),
    ],
    [
      "USDT Dominance",
      data.usdtDominance === null ? "N/A" : `${percent.format(data.usdtDominance)}%`,
      "neutral" as const,
    ],
  ] as const;
  return (
    <div className="stablecoin-facts">
      {facts.map(([label, value, tone]) => (
        <div className="mini-fact" key={label}>
          <div className="mini-label">
            <StatusDot tone={tone} />
            {label}
          </div>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function MarketBreadth({ data }: { data: KoreaMarketHeat }) {
  const bars = [
    ["Positive vs close", data.positivePercent, breadthTone(data.positivePercent)],
    ["≥ +5%", data.above5Percent, data.above5Percent >= 20 ? ("strong" as const) : ("neutral" as const)],
    ["≥ +10%", data.above10Percent, data.above10Percent >= 10 ? ("strong" as const) : ("neutral" as const)],
    ["≤ −5%", data.belowMinus5Percent, data.belowMinus5Percent >= 20 ? ("weak" as const) : ("neutral" as const)],
  ] as const;
  return (
    <div className="breadth-layout">
      <div className="breadth-bars panel">
        <div className="subsection-head">
          <div>
            <p className="eyebrow">MARKET BREADTH</p>
            <h3>Participation by return threshold</h3>
          </div>
          <span>
            {data.trackedAssets} / {data.listedAssets} tracked
          </span>
        </div>
        {bars.map(([label, value, tone]) => (
          <div className="breadth-row" key={label}>
            <div>
              <span>{label}</span>
              <strong>{percent.format(value)}%</strong>
            </div>
            <div
              className="breadth-track"
              role="progressbar"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(value)}
            >
              <span className={`bar-${tone}`} style={{ width: `${Math.min(100, value)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className={`weighted-breadth panel breadth-${breadthTone(data.volumeWeightedPositiveBreadth)}`}>
        <p className="eyebrow">VOLUME-WEIGHTED POSITIVE</p>
        <strong>{percent.format(data.volumeWeightedPositiveBreadth)}%</strong>
        <p>
          {data.volumeWeightedPositiveBreadth >= data.positivePercent + 10
            ? "상승 종목에 거래대금이 더 강하게 집중돼 있습니다."
            : data.volumeWeightedPositiveBreadth + 10 < data.positivePercent
              ? "상승 종목 수에 비해 거래대금의 지지는 약합니다."
              : "상승 종목 수와 거래대금 참여가 비슷한 수준입니다."}
        </p>
      </div>
    </div>
  );
}

export default async function Home() {
  await connection();
  const data = await getDashboardData();
  const bullScore = calculateBullScore({
    fearGreed: data.fearGreed.data?.value ?? null,
    altcoinSeason: data.altcoinSeason.data,
    overview: data.overview.data,
    stablecoins: data.stablecoins.data,
    korea: data.korea.data,
    etfFlows: data.etfFlows.data,
  });
  const bookiView = buildBookiView(data, bullScore);
  const shareSummary = buildShareSummary(data, bullScore);

  const missing = missingSignals(data);
  const partial = missing.some((label) => label !== "ETF flows");
  return (
    <main>
      <header className="site-header shell">
        <div className="brand-mark" aria-hidden="true">
          B
        </div>
        <div>
          <p className="brand-title">BOOKI MARKET PULSE</p>
          <p className="brand-subtitle">Crypto research dashboard</p>
        </div>
        <div className="live-badge">
          {bullScore.score === null ? "Unavailable" : partial ? "Partial data" : "Market snapshot"}
        </div>
      </header>
      <div className="shell dashboard">
        <BullScore result={bullScore} missing={missing} etf={data.etfFlows} />

        <section className="booki-view" aria-labelledby="booki-view">
          <div>
            <p className="eyebrow">MARKET CHECK</p>
            <h2 id="booki-view">Booki View</h2>
            <p>{bookiView}</p>
            <span>현재 지표를 규칙 기반으로 해석한 의견이며, 투자 조언이 아닙니다.</span>
          </div>
          <ShareActions summary={shareSummary} />
        </section>

        <section aria-labelledby="market-overview">
          <SectionHeading
            eyebrow="COINMARKETCAP · USD"
            title="Market Overview"
            description="시장 규모, 거래 활동, 주요 자산의 구조를 간결하게 확인합니다."
            updatedAt={data.overview.updatedAt}
          />
          {data.overview.data ? (
            <MarketOverviewPanel data={data.overview.data} />
          ) : (
            <UnavailableCard
              title="Market Overview"
              message={data.overview.updatedAt ? "Source time stale or invalid · excluded" : undefined}
            />
          )}
        </section>

        <section aria-labelledby="market-trends">
          <SectionHeading
            eyebrow="COINMARKETCAP · 30-DAY HISTORY"
            title="Market Trends"
            description="현재 심리와 알트코인 참여가 최근 한 달 안에서 어디에 있는지 확인합니다."
          />
          <MarketTrends
            latestFear={data.fearGreed}
            latestAlt={data.altcoinSeason}
            fearGreed={data.trends.fearGreed}
            altcoinSeason={data.trends.altcoinSeason}
          />
          <OptionalGlobalTrends result={data.trends.globalMarket} />
        </section>

        <section aria-labelledby="stablecoin-liquidity">
          <SectionHeading
            eyebrow="DEFILLAMA · USD"
            title="Stablecoin Liquidity"
            description="시장 대기 자금의 규모와 최근 유입·유출 방향을 살펴봅니다."
            updatedAt={data.stablecoins.updatedAt}
          />
          {data.stablecoins.data ? (
            <div className="panel stablecoin-panel">
              <StablecoinFacts data={data.stablecoins.data} />
              <div className="chart-wrap">
                <div className="chart-title">
                  <span>90-DAY TREND</span>
                  <strong>Stablecoin Market Cap</strong>
                </div>
                <StablecoinChart data={data.stablecoins.data.history} />
              </div>
              <div className="wide-interpretation">
                <b>MARKET READ</b>
                <p>
                  {data.stablecoins.data.change30d === null
                    ? "장기 유동성 방향을 판단할 충분한 비교 데이터가 없습니다."
                    : data.stablecoins.data.change30d > 1
                      ? "스테이블코인 총량이 한 달 전보다 늘어 시장 내 대기 유동성이 확대되는 흐름입니다."
                      : data.stablecoins.data.change30d < -1
                        ? "스테이블코인 총량이 한 달 전보다 줄어 유동성 확대 신호는 약합니다."
                        : "스테이블코인 총량은 한 달 전과 비슷해 신규 유동성 확대가 뚜렷하지 않습니다."}
                </p>
              </div>
            </div>
          ) : (
            <UnavailableCard
              title="Stablecoin Liquidity"
              message={data.stablecoins.updatedAt ? "Source time stale or invalid · excluded" : undefined}
            />
          )}
        </section>

        <section aria-labelledby="korea-market-heat">
          <SectionHeading
            eyebrow="BITHUMB · KRW MARKET"
            title="Korea Market Heat"
            description="등락률은 전일 종가 대비입니다. 상승 종목의 거래대금 비중은 최근 24시간 기준입니다."
            updatedAt={data.korea.updatedAt}
          />
          {data.korea.data ? (
            <>
              <MarketBreadth data={data.korea.data} />
              <div className="tables-grid">
                <MarketTable
                  title="Top 10 Gainers"
                  assets={data.korea.data.topGainers}
                  valueFormatter={compactKrw.format}
                />
                <MarketTable
                  title="Top 10 by Trading Value"
                  assets={data.korea.data.topByTradingValue}
                  valueFormatter={compactKrw.format}
                />
              </div>
            </>
          ) : (
            <UnavailableCard
              title="Korea Market Heat"
              message={data.korea.updatedAt ? "Source time stale or invalid · excluded" : undefined}
            />
          )}
        </section>
      </div>
      <footer className="shell">
        <p>Market-condition model for informational purposes only. Not investment advice.</p>
        <p>Sources: CoinMarketCap · DeFiLlama · Bithumb</p>
      </footer>
    </main>
  );
}

import { MarketTable } from "@/components/market-table";
import { StablecoinChart } from "@/components/stablecoin-chart";
import { getDashboardData } from "@/lib/market-data";
import type { DashboardData, MarketOverview, SignalTone, StablecoinLiquidity } from "@/types/market";

const compactUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });
const compactKrw = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", notation: "compact", maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function formatKst(value: string | null): string {
  if (!value) return "업데이트 시간 없음";
  return `${new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value))} KST`;
}

function fearTone(value: number): SignalTone { return value >= 65 ? "strong" : value >= 40 ? "neutral" : "weak"; }
function breadthTone(value: number): SignalTone { return value >= 60 ? "strong" : value >= 40 ? "neutral" : "weak"; }
function altTone(value: number): SignalTone { return value >= 75 ? "strong" : value >= 35 ? "neutral" : "weak"; }
function trendTone(value: number | null): SignalTone { return value === null ? "neutral" : value > 0.5 ? "strong" : value < -0.5 ? "weak" : "neutral"; }

function overviewCards(data: MarketOverview) {
  return [
    { label: "Total Crypto Market Cap", value: compactUsd.format(data.totalMarketCap), interpretation: "전체 암호화폐 시장의 현재 규모입니다.", tone: "neutral" as const },
    { label: "24h Trading Volume", value: compactUsd.format(data.volume24h), interpretation: "지난 24시간 동안 집계된 시장 거래 활동입니다.", tone: "neutral" as const },
    { label: "BTC Dominance", value: `${percent.format(data.btcDominance)}%`, interpretation: data.btcDominance >= 55 ? "시장 자금이 비트코인에 상대적으로 집중돼 있습니다." : "비트코인 외 자산으로 관심이 비교적 분산돼 있습니다.", tone: data.btcDominance >= 55 ? "neutral" as const : "strong" as const },
    { label: "ETH Dominance", value: `${percent.format(data.ethDominance)}%`, interpretation: data.ethDominance >= 18 ? "이더리움의 시장 참여도가 높은 구간입니다." : "이더리움의 시장 비중은 아직 제한적입니다.", tone: data.ethDominance >= 18 ? "strong" as const : "neutral" as const },
    { label: "Fear & Greed Index", value: `${Math.round(data.fearGreed.value)} / 100`, detail: data.fearGreed.classification, interpretation: data.fearGreed.value >= 65 ? "시장 심리가 낙관 쪽으로 강하게 기울었습니다." : data.fearGreed.value >= 40 ? "시장 심리는 중립 범위에 가깝습니다." : "시장 심리가 위축된 구간입니다.", tone: fearTone(data.fearGreed.value) },
    { label: "Altcoin Season Index", value: `${Math.round(data.altcoinSeason)} / 100`, interpretation: data.altcoinSeason >= 75 ? "알트코인 전반의 참여가 폭넓게 나타납니다." : data.altcoinSeason >= 35 ? "알트코인 확산이 진행 중이지만 아직 전면적이지 않습니다." : "알트코인 전반의 참여는 아직 제한적입니다.", tone: altTone(data.altcoinSeason) },
  ];
}

function bookiView(data: DashboardData): string {
  const overview = data.overview.data;
  const korea = data.korea.data;
  const stablecoins = data.stablecoins.data;
  if (!overview && !korea && !stablecoins) return "현재 핵심 데이터 소스에 연결할 수 없어 시장 상태를 해석하지 않았습니다. 잠시 후 다시 확인해 주세요.";
  const sentiment = overview ? (overview.fearGreed.value >= 65 ? "시장 심리는 빠르게 강해졌습니다" : overview.fearGreed.value < 35 ? "시장 심리는 아직 위축돼 있습니다" : "시장 심리는 중립 범위에 있습니다") : "시장 심리 데이터는 확인 중입니다";
  const participation = overview && overview.altcoinSeason >= 75 ? "알트코인 참여도 폭넓습니다" : korea && korea.volumeWeightedPositiveBreadth >= 60 ? "국내 시장에서는 거래대금이 실린 상승 참여가 확인됩니다" : "상승세의 폭넓은 확산은 아직 제한적입니다";
  const liquidity = stablecoins?.change30d == null ? "신규 유동성 추세는 더 확인이 필요합니다" : stablecoins.change30d > 1 ? "스테이블코인 유동성은 한 달 전보다 늘었습니다" : "스테이블코인 유동성의 뚜렷한 확대는 아직 보이지 않습니다";
  return `${sentiment}. ${participation}; ${liquidity}.`;
}

function StatusDot({ tone }: { tone: SignalTone }) { return <span className={`status-dot status-${tone}`} aria-label={`상태: ${tone}`} />; }

function UnavailableCard({ title }: { title: string }) {
  return <div className="unavailable" role="status"><span className="status-dot status-weak" /><div><p>{title}</p><span>Data temporarily unavailable</span></div></div>;
}

function SectionHeading({ eyebrow, title, description, updatedAt }: { eyebrow: string; title: string; description: string; updatedAt: string | null }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p className="section-description">{description}</p></div><p className="updated">Updated: {formatKst(updatedAt)}</p></div>;
}

function StablecoinFacts({ data }: { data: StablecoinLiquidity }) {
  const facts = [
    ["Total Market Cap", compactUsd.format(data.totalMarketCap), "neutral" as const],
    ["7d Change", data.change7d === null ? "N/A" : `${data.change7d >= 0 ? "+" : ""}${percent.format(data.change7d)}%`, trendTone(data.change7d)],
    ["30d Change", data.change30d === null ? "N/A" : `${data.change30d >= 0 ? "+" : ""}${percent.format(data.change30d)}%`, trendTone(data.change30d)],
    ["USDT Dominance", data.usdtDominance === null ? "N/A" : `${percent.format(data.usdtDominance)}%`, "neutral" as const],
  ] as const;
  return <div className="stablecoin-facts">{facts.map(([label, value, tone]) => <div className="mini-fact" key={label}><div className="mini-label"><StatusDot tone={tone} />{label}</div><strong>{value}</strong></div>)}</div>;
}

export default async function Home() {
  const data = await getDashboardData();
  return (
    <main>
      <header className="site-header shell"><div className="brand-mark" aria-hidden="true">B</div><div><p className="brand-title">BOOKI MARKET PULSE</p><p className="brand-subtitle">Crypto Market Condition Dashboard</p></div><div className="live-badge"><span /> LIVE DATA</div></header>
      <div className="shell dashboard">
        <section aria-labelledby="market-overview">
          <SectionHeading eyebrow="GLOBAL MARKET" title="Market Overview" description="가격 규모, 거래 활동, 시장 심리와 참여 확산을 함께 확인합니다." updatedAt={data.overview.updatedAt} />
          {data.overview.data ? <div className="overview-grid">{overviewCards(data.overview.data).map((card) => <article className="metric-card" key={card.label}><div className="metric-label"><StatusDot tone={card.tone} />{card.label}</div><div className="metric-value-row"><strong>{card.value}</strong>{card.detail && <span>{card.detail}</span>}</div><div className="fact-block"><b>FACT</b><p>{card.label}: {card.value}</p></div><div className="interpretation-block"><b>INTERPRETATION</b><p>{card.interpretation}</p></div></article>)}</div> : <UnavailableCard title="Market Overview" />}
        </section>

        <section className="booki-view" aria-labelledby="booki-view"><div className="booki-cookie" aria-hidden="true">🥠</div><div><p className="eyebrow">DETERMINISTIC MARKET READ</p><h2 id="booki-view">Booki View 🥠</h2><p>{bookiView(data)}</p><span>현재 지표를 규칙 기반으로 해석한 의견이며, 객관적 사실이나 투자 조언이 아닙니다.</span></div></section>

        <section aria-labelledby="stablecoin-liquidity">
          <SectionHeading eyebrow="LIQUIDITY" title="Stablecoin Liquidity" description="시장 대기 자금의 규모와 최근 유입·유출 방향을 살펴봅니다." updatedAt={data.stablecoins.updatedAt} />
          {data.stablecoins.data ? <div className="panel stablecoin-panel"><StablecoinFacts data={data.stablecoins.data} /><div className="chart-wrap"><div className="chart-title"><span>FACT</span><strong>Stablecoin Market Cap · 90D</strong></div><StablecoinChart data={data.stablecoins.data.history} /></div><div className="wide-interpretation"><b>INTERPRETATION</b><p>{data.stablecoins.data.change30d === null ? "장기 유동성 방향을 판단할 충분한 비교 데이터가 없습니다." : data.stablecoins.data.change30d > 1 ? "스테이블코인 총량이 한 달 전보다 늘어 시장 내 대기 유동성이 확대되는 흐름입니다." : data.stablecoins.data.change30d < -1 ? "스테이블코인 총량이 한 달 전보다 줄어 유동성 확대 신호는 약합니다." : "스테이블코인 총량은 한 달 전과 비슷해 신규 유동성 확대가 뚜렷하지 않습니다."}</p></div></div> : <UnavailableCard title="Stablecoin Liquidity" />}
        </section>

        <section aria-labelledby="korea-market-heat">
          <SectionHeading eyebrow="BITHUMB · KRW MARKET" title="Korea Market Heat" description="단순 상승 종목 수와 거래대금 가중 참여도를 분리해 국내 시장의 열기를 봅니다." updatedAt={data.korea.updatedAt} />
          {data.korea.data ? <>
            <div className="korea-grid">{[
              ["KRW-listed assets", `${data.korea.data.listedAssets}`, "neutral" as const],
              ["Positive · 24h", `${percent.format(data.korea.data.positivePercent)}%`, breadthTone(data.korea.data.positivePercent)],
              ["Above +5%", `${percent.format(data.korea.data.above5Percent)}%`, data.korea.data.above5Percent >= 20 ? "strong" as const : "neutral" as const],
              ["Above +10%", `${percent.format(data.korea.data.above10Percent)}%`, data.korea.data.above10Percent >= 10 ? "strong" as const : "neutral" as const],
              ["Below −5%", `${percent.format(data.korea.data.belowMinus5Percent)}%`, data.korea.data.belowMinus5Percent >= 20 ? "weak" as const : "neutral" as const],
              ["Volume-weighted positive", `${percent.format(data.korea.data.volumeWeightedPositiveBreadth)}%`, breadthTone(data.korea.data.volumeWeightedPositiveBreadth)],
            ].map(([label, value, tone]) => <div className="heat-card" key={label}><div><StatusDot tone={tone as SignalTone} /><span>{label}</span></div><strong>{value}</strong></div>)}</div>
            <div className="breadth-explainer panel"><div><b>FACT</b><p>Raw breadth {percent.format(data.korea.data.positivePercent)}% · Volume-weighted breadth {percent.format(data.korea.data.volumeWeightedPositiveBreadth)}%</p></div><div><b>INTERPRETATION</b><p>{data.korea.data.volumeWeightedPositiveBreadth >= data.korea.data.positivePercent + 10 ? "대형 거래대금이 상승 종목에 더 집중돼 단순 종목 수보다 참여 강도가 강합니다." : data.korea.data.volumeWeightedPositiveBreadth + 10 < data.korea.data.positivePercent ? "상승 종목 수에 비해 거래대금의 지지가 약해 소형·저유동성 종목 중심일 수 있습니다." : "상승 종목 수와 거래대금 가중 참여도가 비슷한 수준입니다."}</p></div></div>
            <div className="tables-grid"><MarketTable title="Top 10 Gainers" assets={data.korea.data.topGainers} valueFormatter={compactKrw.format} /><MarketTable title="Top 10 by Trading Value" assets={data.korea.data.topByTradingValue} valueFormatter={compactKrw.format} /></div>
          </> : <UnavailableCard title="Korea Market Heat" />}
        </section>
      </div>
      <footer className="shell"><p>Market data dashboard for informational purposes only. Not investment advice.</p><p>Sources: CoinMarketCap · DeFiLlama · Bithumb</p></footer>
    </main>
  );
}

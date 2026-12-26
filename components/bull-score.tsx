import { formatKstTimestamp } from "@/lib/time";
import type { BullScoreResult, ScoreCategory, DataResult, EtfFlowData } from "@/types/market";

const categoryLabels: Array<[keyof BullScoreResult["categories"], string]> = [
  ["marketActivity", "Market Activity"],
  ["capitalInflow", "Capital Inflow"],
  ["altcoinBreadth", "Altcoin Breadth"],
  ["riskAppetite", "Risk Appetite"],
  ["marketStructure", "Market Structure"],
];

function statusTone(status: BullScoreResult["status"]): string {
  if (status === "Bullish") return "strong";
  if (status === "Recovery" || status === "Watch") return "neutral";
  return "weak";
}

function CategoryBar({ label, category }: { label: string; category: ScoreCategory }) {
  return (
    <article className="score-category">
      <div className="score-category-head">
        <h3>{label}</h3>
        <strong>
          {category.score === null
            ? "N/A"
            : `${category.score} / ${category.max}`}
        </strong>
      </div>
      <div
        className="score-track"
        role="progressbar"
        aria-label={`${label} score`}
        aria-valuemin={0}
        aria-valuemax={category.max}
        aria-valuenow={category.score ?? undefined}
        aria-valuetext={
          category.score === null ? "Unavailable" : `${category.score} out of ${category.max}`
        }
      >
        {category.normalized !== null && <span style={{ width: `${category.normalized}%` }} />}
      </div>
      <p>{category.explanation}</p>
    </article>
  );
}

export function BullScore({
  result,
  missing,
  etf,
}: {
  result: BullScoreResult;
  missing: string[];
  etf: DataResult<EtfFlowData>;
}) {
  const tone = statusTone(result.status);
  return (
    <section className={`bull-score score-${tone}`} aria-labelledby="bull-score-title">
      <div className="bull-score-summary">
        <div>
          <p className="eyebrow">CRYPTO MARKET CONDITIONS</p>
          <h1 id="bull-score-title">Booki Bull Score</h1>
          <p className="bull-score-caption">
            상승세가 시장 전반으로 퍼지고 있을까요? 거래대금과 스테이블코인 공급, 국내외 시장 참여도를 함께 살펴봅니다.
          </p>
        </div>
        <div className="score-reading">
          <strong>{result.score ?? "—"}</strong>
          <span>/ 100</span>
          <b>{result.status}</b>
        </div>
      </div>
      <div className="score-categories">
        {categoryLabels.map(([key, label]) => (
          <CategoryBar key={key} label={label} category={result.categories[key]} />
        ))}
      </div>
      {missing.some((label) => label !== "ETF flows") && (
        <p className="coverage">
          {result.score === null ? "Unavailable" : "Excluded inputs"} · {missing.join(", ")}
        </p>
      )}
      <details className="score-method">
        <summary>How is this score calculated?</summary>
        <p>Cold 0–30 · Watch 31–50 · Recovery 51–70 · Bullish 71–85 · Overheated 86–100</p>
        <p>
          Each input maps to 0–100 by linear interpolation between preset levels. Category points are rounded to
          tenths. Missing or stale inputs are excluded. Available weights are rescaled within each category,
          then the total is divided by the available maximum and rounded to a whole percentage.
          Structure requires global metrics and breadth. Without usable categories the score is unavailable.
        </p>
        <ul>
          <li>
            Activity (20) · Market cap 20%, 24h volume 30%, turnover 40%, KRW weighted breadth 10%. Turnover scores
            10 at 1.5% and 100 at 10%.
          </li>
          <li>
            Capital (25) · Stablecoins 75% (size 20%, 7d change 35%, 30d change 45%) and manual ETF flows 25%. Flat
            flows and flat supply changes score 50.
          </li>
          <li>
            Breadth (20) · Altcoin Season 40%, KRW advancers 20%, momentum 15% (70/30 mix of +5% and +10% cohorts),
            weighted breadth 25%.
          </li>
          <li>
            Risk (15) · Fear &amp; Greed peaks in points at 75, then falls to 30 points out of 100 at extreme greed
            of 100.
          </li>
          <li>
            Structure (20) · BTC context 45% (below 44%, 44 to under 62%, or 62% and up), ETH share 25%,
            participation 30%. Participation blends Altcoin Season 55% with weighted KRW breadth 45% and also
            adjusts BTC context.
          </li>
        </ul>
        <p>
          ETF ·{" "}
          {etf.data
            ? `${etf.data.sourceLabel} · ${etf.data.period} · USD ${etf.data.netFlowUsd.toLocaleString("en-US")} · ${formatKstTimestamp(etf.updatedAt)}`
            : etf.updatedAt
              ? `Excluded · ${formatKstTimestamp(etf.updatedAt)}`
              : "Unavailable"}
        </p>
        <p>
          On request, quotes are reused for 1–5 minutes and history for 15–60 minutes. Quotes older than 1 hour and
          daily indices, stablecoins or ETF data older than 36 hours are excluded. Times refer to source
          observations in KST.
        </p>
        <p>This is a heuristic market-condition model, not a trading signal or investment recommendation.</p>
      </details>
    </section>
  );
}

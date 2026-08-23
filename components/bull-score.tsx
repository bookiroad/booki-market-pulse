import type { BullScoreResult, ScoreCategory } from "@/types/market";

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
        <strong>{category.score === null ? "N/A" : `${category.score} / ${category.max}`}</strong>
      </div>
      <div
        className="score-track"
        role="progressbar"
        aria-label={`${label} score`}
        aria-valuemin={0}
        aria-valuemax={category.max}
        aria-valuenow={category.score ?? undefined}
        aria-valuetext={category.score === null ? "Unavailable" : `${category.score} out of ${category.max}`}
      >
        {category.normalized !== null && <span style={{ width: `${category.normalized}%` }} />}
      </div>
      <p>{category.explanation}</p>
    </article>
  );
}

export function BullScore({ result }: { result: BullScoreResult }) {
  const tone = statusTone(result.status);
  return (
    <section className={`bull-score score-${tone}`} aria-labelledby="bull-score-title">
      <div className="bull-score-summary">
        <div>
          <p className="eyebrow">MARKET-CONDITION MODEL</p>
          <h1 id="bull-score-title">Booki Bull Score</h1>
          <p className="bull-score-caption">A heuristic view of activity, capital flows, breadth, sentiment, and market structure.</p>
        </div>
        <div className="score-reading">
          <strong>{result.score ?? "—"}</strong>
          <span>/ 100</span>
          <b>{result.status}</b>
        </div>
      </div>
      <div className="score-categories">
        {categoryLabels.map(([key, label]) => <CategoryBar key={key} label={label} category={result.categories[key]} />)}
      </div>
      <details className="score-method">
        <summary>How is this score calculated?</summary>
        <p>Booki Bull Score combines Market Activity, Capital Inflow, Altcoin Breadth, Risk Appetite, and Market Structure. Missing signals are excluded and available weights are normalized.</p>
        <p>This is a heuristic market-condition model, not a trading signal or investment recommendation.</p>
      </details>
    </section>
  );
}

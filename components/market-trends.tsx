"use client";

import type { DataResult, MarketTrendPoint } from "@/types/market";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function dateLabel(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString("ko-KR", { month: "short", day: "numeric", timeZone: "Asia/Seoul" });
}

function TrendCard({
  title,
  description,
  result,
  references = [],
}: {
  title: string;
  description: string;
  result: DataResult<MarketTrendPoint[]>;
  references?: number[];
}) {
  const current = result.data?.at(-1);
  return (
    <article className="trend-card panel">
      <div className="trend-card-head">
        <div><h3>{title}</h3><p>{description}</p></div>
        <strong>{current ? Math.round(current.value) : "N/A"}</strong>
      </div>
      {result.data ? (
        <div className="trend-chart" aria-label={`${title} 30-day line chart, current value ${Math.round(current?.value ?? 0)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#1b2634" vertical={false} />
              <XAxis dataKey="timestamp" tickFormatter={dateLabel} axisLine={false} tickLine={false} minTickGap={42} tick={{ fill: "#748095", fontSize: 10 }} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fill: "#748095", fontSize: 10 }} />
              <Tooltip labelFormatter={(value) => dateLabel(Number(value))} formatter={(value) => [Math.round(Number(value)), title]} contentStyle={{ background: "#111824", border: "1px solid #263142", borderRadius: 8, color: "#e9edf4", fontSize: 12 }} />
              {references.map((value) => <ReferenceLine key={value} y={value} stroke="#7c8798" strokeDasharray="4 5" label={{ value, fill: "#7c8798", fontSize: 9, position: "insideTopRight" }} />)}
              <Line type="monotone" dataKey="value" stroke="#56d6a1" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#e9edf4" }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : <div className="trend-unavailable" role="status">Historical data temporarily unavailable.</div>}
      <p className="trend-summary">{current ? `Current value: ${Math.round(current.value)}${current.classification ? ` · ${current.classification}` : ""}` : "No historical value is currently available."}</p>
    </article>
  );
}

export function MarketTrends({ fearGreed, altcoinSeason }: { fearGreed: DataResult<MarketTrendPoint[]>; altcoinSeason: DataResult<MarketTrendPoint[]> }) {
  return (
    <div className="trends-grid">
      <TrendCard title="Fear & Greed · 30D" description="Sentiment direction, with extreme readings treated cautiously." result={fearGreed} />
      <TrendCard title="Altcoin Season · 30D" description="25 marks Bitcoin Season; 75 marks Altcoin Season." result={altcoinSeason} references={[25, 75]} />
    </div>
  );
}

"use client";

import { formatKstTimestamp } from "@/lib/time";
import type { Sentiment, DataResult, GlobalMarketTrendPoint, MarketTrendPoint } from "@/types/market";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function observation(timestamp: number) {
  return formatKstTimestamp(new Date(timestamp * 1000).toISOString());
}

function dateLabel(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Seoul",
  });
}

function TrendCard({
  title,
  description,
  result,
  latest,
  references = [],
}: {
  title: string;
  description: string;
  result: DataResult<MarketTrendPoint[]>;
  latest: DataResult<Sentiment["fearGreed"] | number>;
  references?: number[];
}) {
  const last = result.data?.at(-1);
  const current =
    typeof latest.data === "number" ? { value: latest.data, classification: undefined } : latest.data;
  return (
    <article className="trend-card panel">
      <div className="trend-card-head">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <strong>{current ? Math.round(current.value) : "N/A"}</strong>
      </div>
      <p className="trend-summary">
        {current
          ? `Latest · ${formatKstTimestamp(latest.updatedAt)} ${current.classification ?? ""}`
          : latest.updatedAt
            ? `Excluded · ${formatKstTimestamp(latest.updatedAt)}`
            : "Latest unavailable"}
      </p>
      {result.data ? (
        <div className="trend-chart" aria-label={`${title} historical observations`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#2c394b" vertical={false} />
              <XAxis
                dataKey="timestamp"
                tickFormatter={dateLabel}
                axisLine={false}
                tickLine={false}
                minTickGap={42}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <Tooltip
                labelFormatter={(value) => observation(Number(value))}
                formatter={(value) => [Math.round(Number(value)), title]}
                contentStyle={{
                  background: "#111824",
                  border: "1px solid #263142",
                  borderRadius: 8,
                  color: "#e9edf4",
                  fontSize: 12,
                }}
              />
              {references.map((value) => (
                <ReferenceLine
                  key={value}
                  y={value}
                  stroke="#7c8798"
                  strokeDasharray="4 5"
                  label={{ value, fill: "#7c8798", fontSize: 9, position: "insideTopRight" }}
                />
              ))}
              <Line
                type="monotone"
                dataKey="value"
                stroke="#56d6a1"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "#e9edf4" }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="trend-unavailable" role="status">
          Historical data temporarily unavailable.
        </div>
      )}
      <p className="trend-summary">
        {last && `Last historical point · ${Math.round(last.value)} · ${observation(last.timestamp)}`}
      </p>
    </article>
  );
}

export function MarketTrends({
  latestFear,
  latestAlt,
  fearGreed,
  altcoinSeason,
}: {
  latestFear: DataResult<Sentiment["fearGreed"]>;
  latestAlt: DataResult<number>;
  fearGreed: DataResult<MarketTrendPoint[]>;
  altcoinSeason: DataResult<MarketTrendPoint[]>;
}) {
  return (
    <div className="trends-grid">
      <TrendCard
        title="Fear & Greed · 30D"
        description="Sentiment direction, with extreme readings treated cautiously."
        latest={latestFear}
        result={fearGreed}
      />
      <TrendCard
        title="Altcoin Season · 30D"
        description="25 marks Bitcoin Season; 75 marks Altcoin Season."
        latest={latestAlt}
        result={altcoinSeason}
        references={[25, 75]}
      />
    </div>
  );
}

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function OptionalGlobalTrends({ result }: { result: DataResult<GlobalMarketTrendPoint[]> }) {
  if (!result.data) return null;
  const current = result.data.at(-1)!;
  return (
    <div className="global-trends panel">
      <div className="global-trends-head">
        <div>
          <p className="eyebrow">LAST HISTORICAL POINT · {observation(current.timestamp)}</p>
          <h3>Global Market History</h3>
        </div>
        <div>
          <span>
            Market Cap <b>{compactUsd.format(current.totalMarketCap)}</b>
          </span>
          <span>
            24h Volume <b>{compactUsd.format(current.volume24h)}</b>
          </span>
          <span>
            BTC <b>{current.btcDominance.toFixed(1)}%</b>
          </span>
          <span>
            ETH <b>{current.ethDominance.toFixed(1)}%</b>
          </span>
        </div>
      </div>
      <div className="global-trends-charts">
        <div className="trend-chart" aria-label="30-day global market cap and volume chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#2c394b" vertical={false} />
              <XAxis
                dataKey="timestamp"
                tickFormatter={dateLabel}
                axisLine={false}
                tickLine={false}
                minTickGap={42}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <YAxis
                yAxisId="cap"
                tickFormatter={compactUsd.format}
                axisLine={false}
                tickLine={false}
                width={55}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <YAxis
                yAxisId="volume"
                orientation="right"
                tickFormatter={compactUsd.format}
                axisLine={false}
                tickLine={false}
                width={55}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <Tooltip
                labelFormatter={(value) => observation(Number(value))}
                formatter={(value, name) => [
                  compactUsd.format(Number(value)),
                  name === "totalMarketCap" ? "Market Cap" : "24h Volume",
                ]}
                contentStyle={{
                  background: "#111824",
                  border: "1px solid #263142",
                  borderRadius: 8,
                  color: "#e9edf4",
                  fontSize: 12,
                }}
              />
              <Line
                yAxisId="cap"
                type="monotone"
                dataKey="totalMarketCap"
                stroke="#56d6a1"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="volume"
                type="monotone"
                dataKey="volume24h"
                stroke="#e3bd62"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="trend-chart" aria-label="30-day BTC and ETH dominance chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={result.data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#2c394b" vertical={false} />
              <XAxis
                dataKey="timestamp"
                tickFormatter={dateLabel}
                axisLine={false}
                tickLine={false}
                minTickGap={42}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <YAxis
                domain={[0, "auto"]}
                tickFormatter={(value) => `${value}%`}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#acbbcf", fontSize: 11 }}
              />
              <Tooltip
                labelFormatter={(value) => observation(Number(value))}
                formatter={(value, name) => [
                  `${Number(value).toFixed(1)}%`,
                  name === "btcDominance" ? "BTC Dominance" : "ETH Dominance",
                ]}
                contentStyle={{
                  background: "#111824",
                  border: "1px solid #263142",
                  borderRadius: 8,
                  color: "#e9edf4",
                  fontSize: 12,
                }}
              />
              <Line
                type="monotone"
                dataKey="btcDominance"
                stroke="#e3bd62"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="ethDominance"
                stroke="#56d6a1"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <p className="trend-summary">
        Solid lines: market cap / BTC dominance · dashed or green companion lines: volume / ETH dominance.
      </p>
    </div>
  );
}

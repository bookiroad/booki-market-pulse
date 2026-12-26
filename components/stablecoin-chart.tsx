"use client";

import type { StablecoinHistoryPoint } from "@/types/market";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function StablecoinChart({ data }: { data: StablecoinHistoryPoint[] }) {
  return (
    <div className="chart" aria-label="90-day stablecoin market capitalization chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="marketCapFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#56d6a1" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#56d6a1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="timestamp"
            tickFormatter={(value) =>
              new Date(value * 1000).toLocaleDateString("ko-KR", {
                timeZone: "Asia/Seoul",
                month: "short",
                day: "numeric",
              })
            }
            axisLine={false}
            tickLine={false}
            minTickGap={42}
            tick={{ fill: "#acbbcf", fontSize: 11 }}
          />
          <YAxis
            domain={["auto", "auto"]}
            tickFormatter={usd.format}
            axisLine={false}
            tickLine={false}
            width={54}
            tick={{ fill: "#acbbcf", fontSize: 11 }}
          />
          <Tooltip
            labelFormatter={(value) =>
              new Date(Number(value) * 1000).toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
                timeZoneName: "short",
              })
            }
            formatter={(value) => [usd.format(Number(value)), "Market Cap"]}
            contentStyle={{
              background: "#111824",
              border: "1px solid #263142",
              borderRadius: 8,
              color: "#e9edf4",
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="marketCap"
            stroke="#56d6a1"
            strokeWidth={2}
            fill="url(#marketCapFill)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

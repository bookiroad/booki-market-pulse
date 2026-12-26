# Booki Market Pulse

[Open the live dashboard](https://booki-market-pulse.vercel.app/)

How much of a crypto rally reaches the wider market? Booki compares global trading activity and stablecoin liquidity with the share of Bithumb KRW markets that are rising. The Korean **Booki View** explains the readings and offers the same market check for X and clipboard sharing.

[![Booki Bull Score, category breakdown and Korean market commentary](docs/overview.png)](docs/desktop.png)

Full dashboard screenshots from a local production build with live feeds · [Desktop](docs/desktop.png) · [Mobile](docs/mobile.png)

## Reading the dashboard

The **Bull Score** assigns 20 points to activity, 25 to capital inflow, 20 to altcoin breadth, 15 to risk appetite and 20 to market structure. The dashboard explains each weight and threshold. Fear & Greed scores highest at 75 and loses points above it.

| Cold | Watch | Recovery | Bullish | Overheated |
| --- | --- | --- | --- | --- |
| 0–30 | 31–50 | 51–70 | 71–85 | 86–100 |

Missing or stale inputs are excluded. Remaining weights are rescaled within each category and across available categories. With no usable categories the score is unavailable. Historical index points never replace latest readings. This heuristic has no backtest or predictive validation and provides no investment advice.

## Data and limits

| Source | Observations shown in KST | Reuse per server instance |
| --- | --- | --- |
| CoinMarketCap | Global cap, 24h volume, BTC/ETH dominance, Fear & Greed and Altcoin Season | 5 min for latest, 15 min for 30-day index history, 1 hour for optional global history |
| DeFiLlama | Stablecoin cap, USDT share, 7/30-day changes and 90-day chart | 15 min |
| Bithumb | KRW gainers versus previous close, breadth and rolling 24h trading value | 1 min |

Each page request waits for expired feeds. Concurrent requests share a refresh within one server instance. Failed feeds retry on a visit after one minute. Global quotes and KRW snapshots expire at one hour of source age. Indices, stablecoins and manual ETF observations allow 36 hours. Reload to check again. Rate limits and plan restrictions can leave individual panels unavailable.

## Roadmap

Automated ETF flows, extended market history, alerts, score backtesting and personal watchlists.

## Run locally

Next.js 16 App Router · TypeScript · Tailwind CSS 4 · Recharts · Vercel

Use Node.js 20.19+ and npm. Public feeds work without credentials.

```sh
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). Optional server settings include `COINMARKETCAP_API_KEY` for plan-dependent history and `ETF_FLOWS_JSON` for a manual flow with `netFlowUsd`, `period`, `sourceLabel` and `updatedAt`. There is no automated ETF feed.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

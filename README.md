# Booki Market Pulse

**A crypto market-condition dashboard for checking whether a rally is broad and liquidity-backed.**

[**Live Demo → booki-market-pulse.vercel.app**](https://booki-market-pulse.vercel.app/)

Booki Market Pulse looks beyond price appreciation. It combines trading volume, liquidity, capital inflows, sentiment, and market breadth to help answer whether a crypto rally has broad participation and meaningful liquidity behind it.

## Key Features

- Total Market Cap and 24h Trading Volume
- BTC and ETH Dominance
- Fear & Greed Index
- Altcoin Season Index
- Stablecoin Liquidity, 7d/30d change, and 90-day history
- Bithumb Korea Market Heat, including raw and volume-weighted breadth
- Top KRW-market gainers and assets by trading value
- Independent loading and error states for each data provider

## Data Sources

| Source | Usage | Refresh window |
| --- | --- | ---: |
| CoinMarketCap | Global metrics, dominance, Fear & Greed, Altcoin Season | 5 minutes |
| Bithumb Public API | KRW listings, tickers, breadth, and trading value | 60 seconds |
| DeFiLlama | Stablecoin totals, composition, and historical liquidity | 15 minutes |

Provider responses are validated and normalized on the server. If one source fails, the remaining dashboard sections continue to render without fabricated fallback data.

## Tech Stack

- Next.js 16 with the App Router
- TypeScript
- Tailwind CSS 4
- Recharts
- Vercel

## Run Locally

Requirements: Node.js 20.9 or newer and npm.

```bash
git clone https://github.com/bookiroad/booki-market-pulse.git
cd booki-market-pulse
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The dashboard works in keyless mode. An authenticated CoinMarketCap plan can be enabled by setting `COINMARKETCAP_API_KEY` in `.env.local`; keep this variable server-side. `SITE_URL` may be set to an explicit canonical deployment origin when needed.

Quality checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Project Structure

```text
app/                  Next.js pages, layouts, loading/error UI, and styles
components/           Market table and stablecoin chart components
lib/market-data.ts    Dashboard data orchestration
lib/providers/        CoinMarketCap, Bithumb, and DeFiLlama adapters
types/market.ts       Normalized market-data types
public/               Static assets
```

## Phase 1 — Implemented

Phase 1 delivers a responsive, live-data dashboard with global market metrics, sentiment and altcoin-participation indicators, stablecoin liquidity trends, and Bithumb KRW-market breadth. Facts are separated from deterministic interpretations, provider failures are isolated, and timestamps are displayed in KST.

## Phase 2 — Roadmap

The following features are planned and are **not implemented yet**:

- Booki Bull Score (0–100)
- Category scores
- Automated Booki View
- X share summary

## Disclaimer

Booki Market Pulse is provided for informational purposes only. It is not investment advice.

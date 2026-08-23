# Booki Market Pulse

**A crypto market-condition dashboard for checking whether a rally is broad and liquidity-backed.**

[**Live Demo → booki-market-pulse.vercel.app**](https://booki-market-pulse.vercel.app/)

Booki Market Pulse looks beyond price appreciation. It combines trading volume, liquidity, capital inflows, sentiment, and market breadth to help answer whether a crypto rally has broad participation and meaningful liquidity behind it.

## Key Features

- Booki Bull Score (0–100) with Cold, Watch, Recovery, Bullish, and Overheated states
- Five transparent scoring categories: Market Activity, Capital Inflow, Altcoin Breadth, Risk Appetite, and Market Structure
- Total Market Cap and 24h Trading Volume
- BTC and ETH Dominance
- 30-day Fear & Greed and Altcoin Season trend charts
- Stablecoin Liquidity, 7d/30d change, and 90-day history
- Bithumb Korea Market Heat with threshold bars and volume-weighted breadth
- Top KRW-market gainers and assets by trading value
- Shareable X summary and clipboard-ready Market Check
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

The dashboard works in keyless mode. An authenticated CoinMarketCap plan can be enabled by setting `COINMARKETCAP_API_KEY` in `.env.local`; keep this variable server-side. `ETF_FLOWS_JSON` accepts an optional, server-only manual ETF flow payload and remains unavailable when unset. `SITE_URL` may be set to an explicit canonical deployment origin when needed.

Quality checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Project Structure

```text
app/                  Next.js pages, layouts, loading/error UI, and styles
components/           Score, chart, table, breadth, and sharing UI
lib/market-data.ts    Dashboard data orchestration
lib/providers/        CoinMarketCap, Bithumb, and DeFiLlama adapters
lib/scoring.ts        Deterministic Bull Score engine
types/market.ts       Normalized market-data types
public/               Static assets
```

## Implemented

Phase 1 established the responsive live-data dashboard, isolated providers, normalized KST timestamps, and deterministic market interpretation. Phase 2 adds the Booki Bull Score, five category scores, 30-day Fear & Greed and Altcoin Season charts, compact market-breadth visualization, and X/clipboard sharing.

The score is a weighted heuristic. Missing sub-signals are excluded and remaining weights are normalized; unavailable provider data is never converted to zero. Extreme Fear & Greed receives an overheating penalty, while dominance is evaluated together with participation rather than as a standalone bullish or bearish signal.

## Future Roadmap

The following features are **not implemented yet**:

- Automated ETF flow provider
- Richer historical market data
- Alerts
- Score backtesting
- Personal watchlists

The model has not been scientifically validated or backtested and should not be treated as predictive.

## Disclaimer

Booki Market Pulse is provided for informational purposes only. It is not investment advice.

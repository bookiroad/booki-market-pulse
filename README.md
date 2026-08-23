# Booki Market Pulse

Booki Market Pulse is a Korean-first crypto market-condition dashboard built to help answer: **“Is this a real bull market, or just a short-term rally?”**

Phase 1 combines global market conditions, stablecoin liquidity, and Bithumb KRW-market breadth. Facts and rule-based interpretations are always displayed separately. The dashboard does not provide investment advice.

## Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS 4
- Recharts
- Server-side provider adapters with Next.js revalidation

## Local setup

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No API key is required. To use an authenticated CoinMarketCap plan later, add `COINMARKETCAP_API_KEY` to `.env.local`; the UI and normalized types do not change.

Set the server-only `SITE_URL` variable to the canonical deployed origin if you want explicit social metadata outside Vercel. On Vercel, the preview or production URL is detected automatically.

## Data sources and refresh windows

| Section | Source | Refresh |
| --- | --- | ---: |
| Global metrics, Fear & Greed, Altcoin Season | CoinMarketCap keyless public API | 5 minutes |
| Stablecoin totals, history, USDT share | DeFiLlama stablecoins API | 15 minutes |
| KRW listings and tickers | Bithumb public API | 60 seconds |

Each provider validates and normalizes its own upstream response. A failed source returns an unavailable result so other dashboard sections continue rendering. No fallback values or sample market figures are used.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run build
```

## Deploy to Vercel

Import the repository in Vercel and deploy with the detected Next.js settings. No environment variables are required for keyless mode. If you add `COINMARKETCAP_API_KEY`, configure it as a server-side environment variable in Vercel.

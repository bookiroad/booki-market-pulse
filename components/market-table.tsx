import type { KoreaAsset } from "@/types/market";

const krwPrice = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 4 });

export function MarketTable({ title, assets, valueFormatter }: { title: string; assets: KoreaAsset[]; valueFormatter: (value: number) => string }) {
  return (
    <div className="table-panel panel">
      <div className="table-heading"><span>FACT</span><h3>{title}</h3></div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Token</th><th>Price</th><th>24h Change</th><th>Trading Value</th></tr></thead>
          <tbody>{assets.map((asset) => <tr key={asset.market}><td><strong>{asset.symbol}</strong><span>{asset.name}</span></td><td>{krwPrice.format(asset.price)}</td><td className={asset.change24h >= 0 ? "positive" : "negative"}>{asset.change24h >= 0 ? "+" : ""}{asset.change24h.toFixed(2)}%</td><td>{valueFormatter(asset.tradingValue24h)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

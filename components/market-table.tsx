import type { KoreaAsset } from "@/types/market";

const krwPrice = new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 4 });

export function MarketTable({
  title,
  assets,
  valueFormatter,
}: {
  title: string;
  assets: KoreaAsset[];
  valueFormatter: (value: number) => string;
}) {
  return (
    <div className="table-panel panel">
      <div className="table-heading">
        <span>KRW</span>
        <h3>{title}</h3>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label={title}>
        <table aria-label={title}>
          <thead>
            <tr>
              <th>Token</th>
              <th>Price</th>
              <th>vs prev. close</th>
              <th>24h value</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => (
              <tr key={asset.market}>
                <td>
                  <strong>{asset.symbol}</strong>
                  <span>{asset.name}</span>
                </td>
                <td>{krwPrice.format(asset.price)}</td>
                <td className={asset.changeSinceClose >= 0 ? "positive" : "negative"}>
                  {asset.changeSinceClose >= 0 ? "+" : ""}
                  {asset.changeSinceClose.toFixed(2)}%
                </td>
                <td>{valueFormatter(asset.tradingValue24h)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

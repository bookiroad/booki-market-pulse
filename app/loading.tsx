export default function Loading() {
  return <main className="loading-shell shell" aria-busy="true" aria-label="시장 데이터 불러오는 중"><div className="loading-brand" /><div className="loading-title" /><div className="loading-grid">{Array.from({ length: 6 }, (_, index) => <div className="loading-card" key={index} />)}</div><p>Live market data를 불러오고 있습니다…</p></main>;
}

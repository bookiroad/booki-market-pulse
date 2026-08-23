import type { BullScoreResult, DashboardData } from "@/types/market";

export function buildBookiView(data: DashboardData, bullScore: BullScoreResult): string {
  if (bullScore.score === null) {
    return "핵심 데이터가 충분하지 않아 현재 시장 상태를 해석하지 않았습니다. 데이터 연결이 회복된 뒤 다시 확인해 주세요.";
  }

  const lead = {
    Cold: "시장 활동과 위험 선호가 전반적으로 약한 구간입니다.",
    Watch: "일부 회복 신호가 보이지만 시장 전체의 확신은 아직 제한적입니다.",
    Recovery: "유동성과 참여 지표가 회복 방향을 가리키고 있습니다.",
    Bullish: "상승 참여가 넓어지고 유동성이 이를 뒷받침하는 강한 구간입니다.",
    Overheated: "상승 참여와 위험 선호가 매우 강하지만 과열 부담도 함께 커진 구간입니다.",
    Unavailable: "핵심 데이터가 충분하지 않아 현재 시장 상태를 해석하지 않았습니다.",
  }[bullScore.status];

  const stablecoins = data.stablecoins.data;
  const overview = data.overview.data;
  const korea = data.korea.data;
  const liquidity = stablecoins?.change30d == null
    ? "스테이블코인 유동성의 장기 방향은 더 확인할 필요가 있고"
    : stablecoins.change30d > 1
      ? "스테이블코인 유동성은 한 달 전보다 늘었고"
      : stablecoins.change30d < -1
        ? "스테이블코인 유동성은 한 달 전보다 줄었고"
        : "스테이블코인 유동성은 한 달 전과 비슷하고";
  const breadth = overview && overview.altcoinSeason >= 75
    ? "알트코인 참여도 넓게 확산되고 있습니다"
    : korea && korea.volumeWeightedPositiveBreadth >= 60
      ? "국내 시장에서는 거래대금이 뒷받침된 상승 참여가 나타납니다"
      : "상승세가 시장 전체로 퍼진 정도는 아직 제한적입니다";
  const structure = overview && overview.btcDominance >= 60
    ? "BTC 비중이 높아 자금 확산은 선택적으로 진행되고 있습니다"
    : overview && overview.fearGreed.value >= 90
      ? "극단적인 낙관 심리는 과열 신호로 함께 반영했습니다"
      : null;

  return `${lead} ${liquidity} ${breadth}${structure ? `, 다만 ${structure}` : ""}.`;
}

export function buildShareSummary(data: DashboardData, bullScore: BullScoreResult): string {
  const lines = ["Booki Market Check"];
  if (bullScore.score !== null) lines.push(`Bull Score ${bullScore.score} · ${bullScore.status}`);
  const overview = data.overview.data;
  if (overview) {
    lines.push(`Fear & Greed ${Math.round(overview.fearGreed.value)} · Altseason ${Math.round(overview.altcoinSeason)}`);
  }
  const stablecoins = data.stablecoins.data;
  if (stablecoins?.change30d != null) {
    lines.push(`Stablecoin 30d ${stablecoins.change30d >= 0 ? "+" : ""}${stablecoins.change30d.toFixed(1)}%`);
  }
  const korea = data.korea.data;
  if (korea) lines.push(`Korea volume breadth ${korea.volumeWeightedPositiveBreadth.toFixed(1)}%`);
  lines.push("https://booki-market-pulse.vercel.app/");
  return lines.join("\n");
}

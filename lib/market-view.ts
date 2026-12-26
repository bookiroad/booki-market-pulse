import type { BullScoreResult, DashboardData } from "@/types/market";

export function buildBookiView(data: DashboardData, bullScore: BullScoreResult): string {
  if (bullScore.score === null) {
    return "핵심 데이터가 충분하지 않아 현재 시장 상태를 해석하지 않았습니다. 데이터 연결이 회복된 뒤 다시 확인해 주세요.";
  }

  const partial = missingSignals(data).some((signal) => signal !== "ETF flows");
  const lead = partial
    ? "일부 지표가 빠져 확인된 수치만으로 점수를 계산했습니다."
    : {
        Cold: "시장 활동과 위험 선호가 전반적으로 약한 구간입니다.",
        Watch: "종합 점수는 관망 구간에 있습니다.",
        Recovery: "종합 점수는 회복 구간에 있습니다.",
        Bullish: "종합 점수는 강세 구간에 있습니다.",
        Overheated: "상승 참여와 위험 선호가 매우 강하지만 과열 부담도 함께 커진 구간입니다.",
        Unavailable: "핵심 데이터가 충분하지 않아 현재 시장 상태를 해석하지 않았습니다.",
      }[bullScore.status];

  const stablecoins = data.stablecoins.data;
  const overview = data.overview.data;
  const korea = data.korea.data;
  const liquidity =
    stablecoins?.change30d == null
      ? "스테이블코인 유동성의 장기 방향은 더 확인할 필요가 있고"
      : stablecoins.change30d > 1
        ? "스테이블코인 유동성은 한 달 전보다 늘었고"
        : stablecoins.change30d < -1
          ? "스테이블코인 유동성은 한 달 전보다 줄었고"
          : "스테이블코인 유동성은 한 달 전과 비슷하고";
  const breadth =
    (data.altcoinSeason.data ?? 0) >= 75
      ? "알트코인 참여도 넓게 확산되고 있습니다"
      : korea && korea.volumeWeightedPositiveBreadth >= 60
        ? "국내 시장에서는 거래대금이 뒷받침된 상승 참여가 나타납니다"
        : !korea && data.altcoinSeason.data === null
          ? "상승 참여도는 확인할 수 없습니다"
          : "상승세는 일부 종목에 집중돼 있습니다";
  const context =
    overview && overview.btcDominance >= 62
      ? "비트코인이 전체 시가총액의 62% 이상을 차지합니다."
      : data.fearGreed.data && data.fearGreed.data.value < 25
        ? "공포·탐욕 지수가 25를 밑돌며 투자 심리가 위축돼 있습니다."
        : (data.fearGreed.data?.value ?? 0) > 75
        ? "공포·탐욕 지수가 75를 넘어 과열 가능성을 점수에 반영했습니다."
        : lead;

  return `${partial ? lead : context} ${liquidity} ${breadth}.`;
}

export function buildShareSummary(data: DashboardData, bullScore: BullScoreResult): string {
  const lines = ["부키의 시장 체크"];
  lines.push(bullScore.score === null ? "점수 산출 불가" : `Bull Score ${bullScore.score} · ${bullScore.status}`);
  const fear = data.fearGreed.data;
  const alt = data.altcoinSeason.data;
  if (fear) lines.push(`공포·탐욕 ${Math.round(fear.value)}`);
  if (alt !== null) lines.push(`알트시즌 ${Math.round(alt)}`);
  const change = data.stablecoins.data?.change30d;
  if (change != null) lines.push(`스테이블코인 30일 ${change >= 0 ? "+" : ""}${change.toFixed(1)}%`);
  const korea = data.korea.data;
  if (korea)
    lines.push(
      `빗썸 전일 대비 상승 종목의 24시간 거래대금 비중 ${korea.volumeWeightedPositiveBreadth.toFixed(1)}%`,
    );
  if (bullScore.score !== null && missingSignals(data).some((label) => label !== "ETF flows")) lines.push("일부 지표 제외");
  lines.push("https://booki-market-pulse.vercel.app/");
  return lines.join("\n");
}

export function missingSignals(data: DashboardData): string[] {
  return [
    !data.overview.data && "global metrics",
    !data.fearGreed.data && "Fear & Greed",
    data.altcoinSeason.data === null && "Altcoin Season",
    !data.korea.data && "KRW breadth",
    !data.stablecoins.data && "stablecoins",
    data.stablecoins.data && data.stablecoins.data.change7d === null && "7d change",
    data.stablecoins.data && data.stablecoins.data.change30d === null && "30d change",
    !data.etfFlows.data && "ETF flows",
  ].filter((label): label is string => typeof label === "string");
}

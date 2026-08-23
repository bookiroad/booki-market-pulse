"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="error-page shell"><p className="eyebrow">TEMPORARY ERROR</p><h1>대시보드를 표시할 수 없습니다.</h1><p>개별 데이터 오류는 자동으로 격리되지만, 페이지를 구성하는 중 예기치 않은 문제가 발생했습니다.</p><button type="button" onClick={reset}>다시 시도</button></main>;
}

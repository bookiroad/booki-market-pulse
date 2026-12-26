const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function validEpochMilliseconds(value: number, field: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid timestamp: ${field}`);
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp: ${field}`);
  }

  return date.getTime();
}

export function isoFromUnixSeconds(value: number, field: string): string {
  return new Date(validEpochMilliseconds(value * 1000, field)).toISOString();
}

export function isoFromBithumbMilliseconds(
  value: number,
  fetchedAt = Date.now(),
): string {
  const sourceTimestamp = validEpochMilliseconds(value, "bithumb.timestamp");
  const fetchTimestamp = validEpochMilliseconds(fetchedAt, "bithumb.fetchedAt");
  const kstWallClockTimestamp = sourceTimestamp - KST_OFFSET_MS;

  // Keep normal Unix milliseconds intact. Correct only a near-nine-hour future skew.
  const normalizedTimestamp =
    Math.abs(kstWallClockTimestamp - fetchTimestamp) <= 3_600_000
      ? kstWallClockTimestamp
      : sourceTimestamp;

  return new Date(normalizedTimestamp).toISOString();
}

export function formatKstTimestamp(value: string | null): string {
  if (!value) return "업데이트 시간 없음";

  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return "업데이트 시간 없음";

  const formatted = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(timestamp);

  return `${formatted} KST`;
}

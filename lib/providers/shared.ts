import type { DataResult } from "@/types/market";

export function unavailable<T>(error: unknown): DataResult<T> {
  const message = error instanceof Error ? error.message : "Unknown provider error";
  console.error(`[market-provider] ${message}`);
  return { data: null, updatedAt: null, error: message };
}

export function available<T>(data: T, updatedAt: string): DataResult<T> {
  return { data, updatedAt, error: null };
}

export function finiteNumber(value: unknown, field: string): number {
  const number = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) {
    throw new Error(`Invalid numeric field: ${field}`);
  }
  return number;
}

export class RateLimitError extends Error {
  constructor(readonly retryAfter: string | null) {
    super("Upstream request failed (429)");
  }
}

export async function fetchJson<T>(
  url: string,
  headers?: HeadersInit,
): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", ...headers },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  if (response.status === 429) throw new RateLimitError(response.headers.get("retry-after"));
  if (!response.ok) {
    throw new Error(`Upstream request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

import type { DataResult, EtfFlowData } from "@/types/market";
import { available, finiteNumber, unavailable } from "./shared";

interface ManualEtfPayload {
  netFlowUsd?: unknown;
  period?: unknown;
  sourceLabel?: unknown;
  updatedAt?: unknown;
}

export async function getEtfFlows(): Promise<DataResult<EtfFlowData>> {
  const raw = process.env.ETF_FLOWS_JSON?.trim();

  if (!raw) {
    return { data: null, updatedAt: null, error: "ETF flow data is not configured" };
  }

  try {
    const payload = JSON.parse(raw) as ManualEtfPayload;
    const netFlowUsd = finiteNumber(payload.netFlowUsd, "netFlowUsd");
    const updatedAt = typeof payload.updatedAt === "string" ? payload.updatedAt : "";

    if (!Number.isFinite(netFlowUsd) || !updatedAt || Number.isNaN(Date.parse(updatedAt))) {
      throw new Error("ETF_FLOWS_JSON has invalid netFlowUsd or updatedAt fields");
    }

    return available(
      {
        netFlowUsd,
        period: typeof payload.period === "string" ? payload.period : "manual period",
        sourceLabel: typeof payload.sourceLabel === "string" ? payload.sourceLabel : "Manual ETF flow input",
      },
      new Date(updatedAt).toISOString(),
    );
  } catch (error) {
    return unavailable(error);
  }
}

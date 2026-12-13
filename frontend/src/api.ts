import type {
  BatteryPack,
  DiagnosticPreset,
  DiagnosticRequestPayload,
  DiagnosticResult,
  EprEvent,
  LedgerResponse,
  OverviewResponse,
  PaygoPaymentResult,
  PublicStatsResponse,
  TransactionRecord,
} from "./types";

const ADMIN_TOKEN_KEY = "ojavin_admin_token";

export function getStoredAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

async function request<T>(url: string, options?: RequestInit, requireAdminAuth = false): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (requireAdminAuth) {
    const token = getStoredAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });
  if (!res.ok) {
    if (res.status === 401 && requireAdminAuth) {
      setStoredAdminToken(null);
    }
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getPublicStats: () => request<PublicStatsResponse>("/api/public/stats"),

  adminLogin: async (password: string) => {
    const res = await request<{ token: string; role: string; expires_in: number }>(
      "/api/admin/login",
      {
        method: "POST",
        body: JSON.stringify({ password }),
      }
    );
    setStoredAdminToken(res.token);
    return res;
  },

  adminVerify: () => request<{ authenticated: boolean; role: string }>("/api/admin/verify", undefined, true),

  getOverview: () => request<OverviewResponse>("/api/overview", undefined, true),

  getPacks: (status?: string, grade?: string) => {
    const params = new URLSearchParams();
    if (status && status !== "ALL") params.set("status", status);
    if (grade && grade !== "ALL") params.set("grade", grade);
    const qs = params.toString();
    return request<BatteryPack[]>(`/api/packs${qs ? `?${qs}` : ""}`);
  },

  getPackDetail: (bpanId: string) =>
    request<{ pack: BatteryPack; transactions: TransactionRecord[]; epr_event: EprEvent | null }>(
      `/api/packs/${encodeURIComponent(bpanId)}`
    ),

  getPresets: () => request<Record<string, DiagnosticPreset>>("/api/diagnostics/presets"),

  runDiagnostic: (payload: DiagnosticRequestPayload) =>
    request<{ diagnostic: DiagnosticResult; pack: BatteryPack }>("/api/diagnostics/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  unlockPack: (bpanId: string, vendorName: string, hours = 24) =>
    request<{ payment: PaygoPaymentResult; pack: BatteryPack }>("/api/paygo/unlock", {
      method: "POST",
      body: JSON.stringify({ bpan_id: bpanId, vendor_name: vendorName, hours }),
    }),

  triggerTamper: (bpanId: string, mode: "TAMPER_LOCKED" | "AUTO_LOCKED" = "TAMPER_LOCKED") =>
    request<{ pack: BatteryPack }>("/api/paygo/tamper", {
      method: "POST",
      body: JSON.stringify({ bpan_id: bpanId, mode }),
    }),

  chargeAtKirana: (bpanId: string) =>
    request<{ pack: BatteryPack }>("/api/paygo/charge", {
      method: "POST",
      body: JSON.stringify({ bpan_id: bpanId }),
    }),

  retireToEpr: (bpanId: string, weightKg = 14.0, ratePerKg = 20) =>
    request<{ pack: BatteryPack; epr_event: EprEvent }>("/api/epr/retire", {
      method: "POST",
      body: JSON.stringify({
        bpan_id: bpanId,
        recycler_name: "NorthEast EcoRecycle Pvt Ltd (CPCB Reg)",
        weight_kg: weightKg,
        rate_per_kg_inr: ratePerKg,
      }),
    }),

  getLedger: () => request<LedgerResponse>("/api/ledger", undefined, true),
};

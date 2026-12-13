import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  Coins,
  Leaf,
  Lock,
  QrCode,
  ShieldAlert,
  Store,
  Zap,
} from "lucide-react";
import type { BatteryPack, OverviewResponse, PackStatus } from "../types";
import { formatInr, PackStatusBadge, SafetyGradeBadge } from "./StatusBadge";

interface CommandCenterProps {
  overview: OverviewResponse;
  packs: BatteryPack[];
  onInspectPassport: (bpanId: string) => void;
  onOpenPaygo: (bpanId: string) => void;
  onOpenDiagnostics: () => void;
}

const FILTERS: { key: "ALL" | PackStatus; label: string }[] = [
  { key: "ALL", label: "All Packs" },
  { key: "ACTIVE_UNLOCKED", label: "Live Unlocked" },
  { key: "READY_AT_HUB", label: "Ready at Hub" },
  { key: "CHARGING_03C", label: "Charging" },
  { key: "AUTO_LOCKED", label: "Locked / Expired" },
  { key: "QUARANTINED", label: "Quarantined" },
  { key: "RECYCLED_EPR", label: "EPR Recycled" },
];

export function CommandCenter({
  overview,
  packs,
  onInspectPassport,
  onOpenPaygo,
  onOpenDiagnostics,
}: CommandCenterProps) {
  const [filter, setFilter] = useState<"ALL" | PackStatus>("ALL");
  const { kpis, hubs, recent_transactions } = overview;

  const filteredPacks = useMemo(() => {
    if (filter === "ALL") return packs;
    return packs.filter((p) => p.status === filter);
  }, [packs, filter]);

  return (
    <div className="space-y-6">
      {/* Executive Hero Strip */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071A13] via-[#0C261D] to-[#113528] p-6 text-white shadow-sm border border-emerald-900/40">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              ASSAM GROUND PILOT • GUWAHATI CLUSTER LIVE
            </div>
            <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white">
              Second-Life Battery Operating System
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              Certified 2W/3W retired packs power evening street carts at{" "}
              <span className="font-semibold text-amber-300">₹30/day on UPI</span>—replacing smoky diesel/kerosene
              generators while logging tamper-proof 21-character BPAN compliance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onOpenDiagnostics}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#062016] font-semibold px-4 py-2.5 text-sm transition cursor-pointer shadow-sm"
            >
              <Activity className="w-4 h-4" />
              Run 3-Min Pulse-Diag
            </button>
            <button
              onClick={() => {
                const candidate = packs.find((p) => p.status === "READY_AT_HUB") ?? packs[0];
                if (candidate) onOpenPaygo(candidate.bpan_id);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium px-4 py-2.5 text-sm transition ring-1 ring-white/20 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              Simulate ₹30 UPI Swap
            </button>
          </div>
        </div>
      </div>

      {/* 4 Corporate KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Fleet & Capacity
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <BatteryCharging className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono-tech">
              {kpis.active_fleet_packs}
            </span>
            <span className="text-sm font-medium text-emerald-600">
              packs ({kpis.kwh_circular_capacity} kWh)
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span className="truncate">{kpis.unlocked_live} live now</span>
            <span className="font-medium text-slate-700 shrink-0">{kpis.total_swaps} swaps</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Street Vendor Savings
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono-tech">
              {formatInr(kpis.vendor_savings_inr)}
            </span>
            <span className="text-xs font-medium text-teal-700">vs diesel</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span className="truncate">{kpis.co2_avoided_kg} kg CO₂</span>
            <span className="font-medium text-emerald-700 shrink-0">₹1.5–3K/mo/cart</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ojavin Net Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono-tech">
              {formatInr(kpis.ojavin_revenue_inr)}
            </span>
            <span className="text-xs font-medium text-amber-700">recorded</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>20% + BPAN</span>
            <span className="font-medium text-slate-700 shrink-0">Gross: {formatInr(kpis.gross_volume_inr)}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Safety Gate & EPR Loop
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono-tech">
              {kpis.quarantined_rejected}
            </span>
            <span className="text-xs font-medium text-rose-700">fire-risk packs blocked</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span className="truncate">LFP-first intake</span>
            <span className="font-medium text-purple-700 shrink-0">{kpis.epr_recycled} EPR recycled</span>
          </div>
        </div>
      </div>

      {/* Main Workspace Split: Fleet Inventory + Kirana Hubs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Cols: Battery Fleet Table */}
        <div className="xl:col-span-8 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">BPAN Battery Fleet Registry</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live telemetry, 4-wire DCIR health grade, and OpenPAYGO lock state
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setFilter(item.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                    filter === item.key
                      ? "bg-[#0B231A] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-3.5 pr-1.5">21-Char BPAN & Source</th>
                  <th className="py-3 px-1.5">SoH / DCIR</th>
                  <th className="py-3 px-1.5">Status & Vendor</th>
                  <th className="py-3 pl-1.5 pr-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPacks.map((pack) => (
                  <tr key={pack.bpan_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pl-3.5 pr-1.5 align-top max-w-[205px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-tech text-[11px] font-semibold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                          {pack.bpan_id}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            pack.chemistry === "LFP"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-orange-100 text-orange-800"
                          }`}
                        >
                          {pack.chemistry}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-700 mt-1 truncate">{pack.source_vehicle}</p>
                      <div className="mt-1">
                        <SafetyGradeBadge grade={pack.safety_grade} />
                      </div>
                    </td>

                    <td className="py-3 px-1.5 align-top whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tech text-xs font-bold text-slate-900">
                          {pack.soh_percent}%
                        </span>
                        <span className="text-[10px] text-slate-500">SoH</span>
                      </div>
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full rounded-full ${
                            pack.soh_percent >= 74
                              ? "bg-emerald-500"
                              : pack.soh_percent >= 62
                                ? "bg-amber-500"
                                : "bg-rose-500"
                          }`}
                          style={{ width: `${Math.min(100, pack.soh_percent)}%` }}
                        />
                      </div>
                      <p className="font-mono-tech text-[10px] text-slate-500 mt-1">
                        {pack.dcir_mohm}mΩ • Δ{pack.cell_imbalance_mv}mV
                      </p>
                    </td>

                    <td className="py-3 px-1.5 align-top max-w-[165px]">
                      <PackStatusBadge status={pack.status} />
                      <p className="text-[11px] text-slate-600 mt-1 truncate">
                        {pack.assigned_vendor
                          ? pack.assigned_vendor
                          : `${pack.hub_id} • SoC ${pack.soc_percent}%`}
                      </p>
                      {pack.last_token && pack.status === "ACTIVE_UNLOCKED" && (
                        <p className="font-mono-tech text-[10px] text-emerald-700 mt-0.5 truncate">
                          BLE: {pack.last_token}
                        </p>
                      )}
                    </td>

                    <td className="py-3 pl-1.5 pr-3.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-1.5">
                        <button
                          onClick={() => onInspectPassport(pack.bpan_id)}
                          className="w-[72px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                          title="Inspect BPAN QR Passport"
                        >
                          <QrCode className="w-3 h-3" />
                          BPAN
                        </button>
                        {pack.status !== "QUARANTINED" && pack.status !== "RECYCLED_EPR" ? (
                          <button
                            onClick={() => onOpenPaygo(pack.bpan_id)}
                            className="w-[72px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                            title="OpenPAYGO UPI Lock Control"
                          >
                            <Lock className="w-3 h-3" />
                            PAYGO
                          </button>
                        ) : (
                          <span className="w-[72px] inline-flex items-center justify-center px-2 py-1 rounded-lg text-[10px] font-medium bg-rose-50 text-rose-600">
                            Blocked
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredPacks.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-slate-500">
                      No battery packs match this status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 Cols: Kirana Hubs + Recent UPI Splits */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Kirana Charging Hubs</h3>
                <p className="text-xs text-slate-500">0.3C daytime smart racks • ₹6/swap share</p>
              </div>
              <Store className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="space-y-3">
              {hubs.map((hub) => {
                const pct = Math.round((hub.slots_occupied / hub.slots_total) * 100);
                return (
                  <div key={hub.hub_id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{hub.name}</p>
                        <p className="text-xs text-slate-500">
                          {hub.area}, {hub.city} • {hub.keeper_name}
                        </p>
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {formatInr(hub.monthly_earnings_inr)}/mo
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-600">
                      <span>
                        Rack Slots: {hub.slots_occupied}/{hub.slots_total}
                      </span>
                      <span className="font-mono-tech">{hub.rack_power_w} W active</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Live Split Stream</h3>
                <p className="text-xs text-slate-500">Automated UPI, BPAN & EPR settlements</p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>

            <div className="space-y-2.5">
              {recent_transactions.slice(0, 5).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5 hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-800 truncate">{tx.actor_name}</span>
                      <ArrowUpRight className="w-3 h-3 text-slate-400 shrink-0" />
                    </div>
                    <p className="font-mono-tech text-[11px] text-slate-500 truncate">
                      {tx.tx_type} • {tx.bpan_id}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tech text-xs font-bold text-slate-900">{formatInr(tx.amount_inr)}</p>
                    <p className="font-mono-tech text-[10px] text-emerald-700">+{formatInr(tx.ojavin_share_inr)} OJV</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

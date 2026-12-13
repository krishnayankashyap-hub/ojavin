import { useState } from "react";
import { ArrowRight, BarChart3, Recycle, Store, TrendingUp } from "lucide-react";
import type { LedgerResponse } from "../types";
import { formatInr, formatShortTime } from "./StatusBadge";

interface LedgerModuleProps {
  ledger: LedgerResponse;
}

function sliderPosToPacks(pos: number): number {
  if (pos <= 50) {
    const ratio = pos / 50;
    return Math.round(15 * Math.pow(500 / 15, ratio));
  }
  const ratio = (pos - 50) / 50;
  return Math.round(500 * Math.pow(10000 / 500, ratio));
}

function packsToSliderPos(packs: number): number {
  if (packs <= 500) {
    return (Math.log(Math.max(15, packs) / 15) / Math.log(500 / 15)) * 50;
  }
  return 50 + (Math.log(Math.min(10000, packs) / 500) / Math.log(10000 / 500)) * 50;
}

export function LedgerModule({ ledger }: LedgerModuleProps) {
  const [packCount, setPackCount] = useState(500);
  const activeDays = 26;
  const sliderPos = Math.round(packsToSliderPos(packCount));

  // Modeled strictly on ₹30/day split (₹18 workshop / ₹6 kirana / ₹6 Ojavin), 26 days/mo, 1.2 kWh pack
  const monthlyOjavinRev = packCount * 6 * activeDays;
  const monthlyKiranaRev = packCount * 6 * activeDays;
  const monthlyWorkshopRev = packCount * 18 * activeDays;
  const monthlyGmv = packCount * 30 * activeDays;
  const vendorMonthlySavings = packCount * 90 * activeDays; // ₹120/day fuel - ₹30/day Ojavin
  const mwhDiverted = ((packCount * 1.2) / 1000).toFixed(2);

  const { totals, transactions, epr_events } = ledger;

  return (
    <div className="space-y-6">
      {/* Live DB Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Gross Recorded Volume</p>
          <p className="font-mono-tech text-2xl font-bold text-slate-900 mt-2">{formatInr(totals.gross_inr)}</p>
          <p className="text-xs text-slate-500 mt-1">
            {totals.upi_swaps_count} UPI swaps • {totals.passports_minted_count} BPAN mints
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ojavin Platform Net</p>
          <p className="font-mono-tech text-2xl font-bold text-emerald-700 mt-2">{formatInr(totals.ojavin_inr)}</p>
          <p className="text-xs text-slate-500 mt-1">₹6/swap + ₹1,200 BPAN + Deposits + EPR</p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Partner Payouts Logged</p>
          <p className="font-mono-tech text-2xl font-bold text-slate-900 mt-2">
            {formatInr(totals.workshop_inr + totals.kirana_inr)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Workshop {formatInr(totals.workshop_inr)} • Kirana {formatInr(totals.kirana_inr)}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">CPCB EPR Recycled</p>
          <p className="font-mono-tech text-2xl font-bold text-purple-700 mt-2">{totals.epr_kg_recycled} kg</p>
          <p className="text-xs text-slate-500 mt-1">{epr_events.length} formal CPCB certificates issued</p>
        </div>
      </div>

      {/* Interactive Scale Economics Simulator */}
      <div className="rounded-2xl bg-[#081C15] text-white p-6 border border-emerald-900/50 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <TrendingUp className="w-3.5 h-3.5" />
              Unit Economics & Growth Roadmap Simulator
            </div>
            <h3 className="text-lg font-bold mt-1">
              Scale Impact Model ({packCount.toLocaleString("en-IN")} Active 1.2 kWh Packs • 26 Vending Days/Mo)
            </h3>
          </div>
          <div className="flex flex-wrap lg:flex-nowrap gap-2 shrink-0">
            {[
              { label: "Phase 1: Pilot (15)", count: 15 },
              { label: "Phase 2: City (500)", count: 500 },
              { label: "Phase 3: National (10K)", count: 10000 },
            ].map((p) => (
              <button
                key={p.count}
                onClick={() => setPackCount(p.count)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  packCount === p.count
                    ? "bg-emerald-500 text-[#062016]"
                    : "bg-white/10 hover:bg-white/15 text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={sliderPos}
            onChange={(e) => setPackCount(sliderPosToPacks(Number(e.target.value)))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-mono-tech text-emerald-200/70 mt-1">
            <span>15 Packs (Assam Pilot)</span>
            <span>500 Packs (Single-City Network)</span>
            <span>10,000 Packs (National Energy OS)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 p-3.5">
            <p className="text-[11px] text-emerald-200">Ojavin Monthly PAYG</p>
            <p className="font-mono-tech text-xl font-bold text-emerald-300 mt-1">{formatInr(monthlyOjavinRev)}</p>
            <p className="text-[10px] text-emerald-100/70">₹6/day × {packCount} × 26d</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">Workshop Payouts</p>
            <p className="font-mono-tech text-xl font-bold text-white mt-1">{formatInr(monthlyWorkshopRev)}</p>
            <p className="text-[10px] text-slate-300/80">₹18/day owner share</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">Kirana Hub Income</p>
            <p className="font-mono-tech text-xl font-bold text-white mt-1">{formatInr(monthlyKiranaRev)}</p>
            <p className="text-[10px] text-slate-300/80">~{Math.max(2, Math.round(packCount / 10))} hubs earning</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">Vendor Fuel Saved</p>
            <p className="font-mono-tech text-xl font-bold text-amber-300 mt-1">{formatInr(vendorMonthlySavings)}</p>
            <p className="text-[10px] text-slate-300/80">Monthly GMV: {formatInr(monthlyGmv)}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">E-Waste Diverted</p>
            <p className="font-mono-tech text-xl font-bold text-teal-300 mt-1">{mwhDiverted} MWh</p>
            <p className="text-[10px] text-slate-300/80">1.2 kWh LFP baseline</p>
          </div>
        </div>
      </div>

      {/* Bottom Split: Transactions + EPR Certificates */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Settlement & Fee Ledger</h3>
            </div>
            <span className="text-xs text-slate-500">{transactions.length} entries</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Type & Actor</th>
                  <th className="py-3 px-3">BPAN / Ref</th>
                  <th className="py-3 px-3">3-Way Split</th>
                  <th className="py-3 px-4 text-right">Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900">{t.tx_type}</span>
                      <p className="text-slate-600 mt-0.5">{t.actor_name}</p>
                      <p className="text-[10px] text-slate-400">{formatShortTime(t.created_at)}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-mono-tech font-semibold text-slate-800">{t.bpan_id}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.notes}</p>
                    </td>
                    <td className="py-3 px-3 font-mono-tech text-[11px]">
                      {t.tx_type === "UPI_SWAP" ? (
                        <span className="text-slate-700">
                          WS ₹{t.workshop_share_inr} • Hub ₹{t.kirana_share_inr} •{" "}
                          <strong className="text-emerald-700">OJV ₹{t.ojavin_share_inr}</strong>
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">OJV ₹{t.ojavin_share_inr}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tech font-bold text-slate-900">
                      {formatInr(t.amount_inr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">CPCB EPR Handover Certificates</h3>
              <p className="text-xs text-slate-500">₹15–₹25/kg formal end-of-life traceability</p>
            </div>
            <Recycle className="w-4 h-4 text-purple-600" />
          </div>

          <div className="space-y-3">
            {epr_events.map((e) => (
              <div key={e.id} className="rounded-xl bg-purple-50/70 border border-purple-200 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-bold text-purple-900">{e.cpcb_cert_no}</span>
                  <span className="font-mono-tech text-xs font-bold text-purple-800">{formatInr(e.commission_inr)}</span>
                </div>
                <p className="text-xs font-medium text-slate-800">{e.recycler_name}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono-tech">
                  <span>BPAN: {e.bpan_id}</span>
                  <span>{e.weight_kg} kg</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1.5">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-emerald-600" /> Closed-Loop Asset Flow
            </p>
            <p className="flex items-center gap-1 text-[11px]">
              Workshop <ArrowRight className="w-3 h-3" /> Kirana Hub <ArrowRight className="w-3 h-3" /> Vendor{" "}
              <ArrowRight className="w-3 h-3" /> CPCB Recycler
            </p>
            <p className="text-[11px] text-slate-500">
              Every 21-char BPAN closes the BWMR compliance loop so OEMs buy verified EPR traceability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

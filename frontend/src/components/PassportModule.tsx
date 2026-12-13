import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle2,
  Fingerprint,
  Printer,
  Recycle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { BatteryPack, EprEvent, TransactionRecord } from "../types";
import { formatInr, formatShortTime, PackStatusBadge, SafetyGradeBadge } from "./StatusBadge";

interface PassportModuleProps {
  packs: BatteryPack[];
  selectedBpanId: string | null;
  onSelectBpan: (bpanId: string) => void;
  onFetchDetail: (
    bpanId: string
  ) => Promise<{ pack: BatteryPack; transactions: TransactionRecord[]; epr_event: EprEvent | null }>;
  onRetireEpr: (bpanId: string) => Promise<void>;
}

export function PassportModule({
  packs,
  selectedBpanId,
  onSelectBpan,
  onFetchDetail,
  onRetireEpr,
}: PassportModuleProps) {
  const activeId = selectedBpanId || packs[0]?.bpan_id || "";
  const [detail, setDetail] = useState<{
    pack: BatteryPack;
    transactions: TransactionRecord[];
    epr_event: EprEvent | null;
  } | null>(null);
  const [retiring, setRetiring] = useState(false);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    onFetchDetail(activeId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeId, onFetchDetail, packs]);

  const pack = detail?.pack ?? packs.find((p) => p.bpan_id === activeId);
  if (!pack) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
        No BPAN records found yet.
      </div>
    );
  }

  // Parse 21-char BPAN segments: IN | OJV | LFP | 26 | ASM | 00101 | CHK
  const segs = [
    { label: "Country", val: pack.bpan_id.slice(0, 2) },
    { label: "Registry", val: pack.bpan_id.slice(2, 5) },
    { label: "Chem", val: pack.bpan_id.slice(5, 8) },
    { label: "Year", val: pack.bpan_id.slice(8, 10) },
    { label: "State", val: pack.bpan_id.slice(10, 13) },
    { label: "Pack Seq", val: pack.bpan_id.slice(13, 18) },
    { label: "Checksum", val: pack.bpan_id.slice(18, 21) },
  ];

  const qrPayload = JSON.stringify({
    bpan: pack.bpan_id,
    soh: pack.soh_percent,
    grade: pack.safety_grade,
    chem: pack.chemistry,
    sha256: pack.sha256_hash.slice(0, 16),
    registry: "OJAVIN-BPAN-2026",
  });

  const handleRetire = async () => {
    setRetiring(true);
    try {
      await onRetireEpr(pack.bpan_id);
      const updated = await onFetchDetail(pack.bpan_id);
      setDetail(updated);
    } finally {
      setRetiring(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 4 Cols: Pack Selector List */}
      <div className="xl:col-span-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">BPAN Digital Registry ({packs.length})</h3>
          <p className="text-xs text-slate-500 mt-0.5">Select any pack to inspect its Aadhaar QR Passport</p>
        </div>
        <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
          {packs.map((p) => {
            const selected = p.bpan_id === pack.bpan_id;
            return (
              <button
                key={p.bpan_id}
                onClick={() => onSelectBpan(p.bpan_id)}
                className={`w-full text-left p-3.5 transition cursor-pointer ${
                  selected ? "bg-emerald-50/70 border-l-4 border-l-emerald-600" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs font-bold text-slate-900">{p.bpan_id}</span>
                  <span className="font-mono-tech text-xs font-bold text-emerald-700">{p.soh_percent}%</span>
                </div>
                <p className="text-xs text-slate-600 truncate mt-1">{p.source_vehicle}</p>
                <div className="mt-2 flex items-center justify-between">
                  <SafetyGradeBadge grade={p.safety_grade} />
                  <span className="text-[11px] text-slate-500">{p.total_swaps} swaps</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right 8 Cols: Official 21-Char BPAN Passport Certificate */}
      <div className="xl:col-span-8 space-y-5">
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
          {/* Passport Header */}
          <div className="bg-[#081C15] text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-emerald-300">
                <Fingerprint className="w-3.5 h-3.5" />
                MoRTH-Aligned 21-Character Battery Pack Aadhaar (BPAN)
              </div>
              <h2 className="font-mono-tech text-2xl sm:text-3xl font-bold tracking-wide mt-1.5 text-white">
                {pack.bpan_id}
              </h2>
              <p className="text-xs text-emerald-100/80 mt-1">
                Certified by {pack.workshop_name} • Tested {formatShortTime(pack.tested_at)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Sticker
              </button>
            </div>
          </div>

          {/* 21-Character Anatomy Strip */}
          <div className="bg-slate-50 border-b border-slate-200/80 px-6 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              21-Character Identity Structure
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {segs.map((s) => (
                <div key={s.label} className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-center">
                  <p className="font-mono-tech text-xs font-bold text-slate-900">{s.val}</p>
                  <p className="text-[10px] text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Passport Body + Live Scannable QR */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-[#F8FAF9] border border-slate-200 p-5">
              <div className="bg-white p-3 rounded-xl shadow-xs border border-slate-100">
                <QRCodeSVG value={qrPayload} size={148} level="M" fgColor="#081C15" />
              </div>
              <p className="font-mono-tech text-[11px] font-bold text-slate-800 mt-3">{pack.bpan_id}</p>
              <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Tamper-Evident QR Sticker
              </p>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <PackStatusBadge status={pack.status} />
                <SafetyGradeBadge grade={pack.safety_grade} />
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-800">
                  {pack.nominal_capacity_kwh} kWh {pack.chemistry}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Residual Health (SoH)</p>
                  <p className="font-mono-tech text-lg font-bold text-slate-900">{pack.soh_percent}%</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">4-Wire DCIR</p>
                  <p className="font-mono-tech text-lg font-bold text-slate-900">{pack.dcir_mohm} mΩ</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Cell Delta</p>
                  <p className="font-mono-tech text-lg font-bold text-slate-900">{pack.cell_imbalance_mv} mV</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Pulse Thermal ΔT</p>
                  <p className="font-mono-tech text-lg font-bold text-slate-900">+{pack.thermal_rise_c}°C</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Second-Life Cycles</p>
                  <p className="font-mono-tech text-lg font-bold text-slate-900">{pack.second_life_cycles}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-[11px] text-slate-500">Total ₹30 Swaps</p>
                  <p className="font-mono-tech text-lg font-bold text-emerald-700">{pack.total_swaps}</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  PostgreSQL SHA-256 Ledger Digest
                </p>
                <p className="font-mono-tech text-xs text-slate-700 break-all mt-0.5">{pack.sha256_hash}</p>
              </div>
            </div>
          </div>

          {/* CPCB End-of-Life EPR Section */}
          <div className="border-t border-slate-100 px-6 py-4 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {detail?.epr_event ? (
              <div className="flex items-center gap-2.5 text-xs text-purple-800 font-medium">
                <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                <span>
                  Closed-Loop Recycled via {detail.epr_event.recycler_name} • Cert{" "}
                  <span className="font-mono-tech font-bold">{detail.epr_event.cpcb_cert_no}</span> • EPR Fee{" "}
                  <span className="font-mono-tech font-bold">{formatInr(detail.epr_event.commission_inr)}</span>
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Eligible for formal CPCB BWMR end-of-life channelization (₹15–₹25/kg EPR facilitation).
                  </span>
                </div>
                <button
                  onClick={handleRetire}
                  disabled={retiring}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white transition cursor-pointer shrink-0"
                >
                  <Recycle className="w-3.5 h-3.5" />
                  {retiring ? "Logging CPCB Handover..." : "Handover to CPCB Recycler"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Audit History for Selected Pack */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Pack Lifecycle Audit Trail</h3>
          {detail && detail.transactions.length > 0 ? (
            <div className="space-y-2">
              {detail.transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900">{t.tx_type}</span>{" "}
                    <span className="text-slate-500">• {t.actor_name}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">{t.notes}</p>
                  </div>
                  <div className="sm:text-right">
                    <span className="font-mono-tech font-bold text-slate-900">{formatInr(t.amount_inr)}</span>
                    <p className="font-mono-tech text-[10px] text-slate-400">{formatShortTime(t.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No financial transactions logged for this pack yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

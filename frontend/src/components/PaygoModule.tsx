import { useEffect, useState } from "react";
import {
  BatteryCharging,
  Bluetooth,
  CheckCircle2,
  Fan,
  Lightbulb,
  Lock,
  Radio,
  ShieldAlert,
  Smartphone,
  Timer,
  Unlock,
  Zap,
} from "lucide-react";
import type { BatteryPack, PaygoPaymentResult } from "../types";
import { formatShortTime, PackStatusBadge } from "./StatusBadge";

interface PaygoModuleProps {
  packs: BatteryPack[];
  selectedBpanId: string | null;
  onSelectBpan: (bpanId: string) => void;
  onUnlock: (bpanId: string, vendorName: string, hours: number) => Promise<{ payment: PaygoPaymentResult; pack: BatteryPack }>;
  onTamper: (bpanId: string, mode: "TAMPER_LOCKED" | "AUTO_LOCKED") => Promise<void>;
  onCharge: (bpanId: string) => Promise<void>;
}

const VENDOR_PRESETS = [
  "Ramesh Momo & Tea Cart (Fancy Bazar)",
  "Rekha Devi Vegetable Stall (Beltola)",
  "Biju Night Tea & Omelette (Pan Bazar)",
  "Ananya Mobile & Footwear Kiosk (Paltan)",
];

export function PaygoModule({
  packs,
  selectedBpanId,
  onSelectBpan,
  onUnlock,
  onTamper,
  onCharge,
}: PaygoModuleProps) {
  const eligiblePacks = packs.filter((p) => p.status !== "QUARANTINED" && p.status !== "RECYCLED_EPR");
  const activePack =
    eligiblePacks.find((p) => p.bpan_id === selectedBpanId) ||
    eligiblePacks.find((p) => p.status === "READY_AT_HUB") ||
    eligiblePacks[0];

  const [vendorName, setVendorName] = useState(VENDOR_PRESETS[0]);
  const [hours, setHours] = useState(24);
  const [processing, setProcessing] = useState(false);
  const [lastPayment, setLastPayment] = useState<PaygoPaymentResult | null>(null);
  const [bleStatus, setBleStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Interactive street-cart load toggles for the hardware digital twin
  const [loadBulbs, setLoadBulbs] = useState(true);
  const [loadFan, setLoadFan] = useState(true);
  const [loadSoundbox, setLoadSoundbox] = useState(true);

  const webBleSupported = typeof navigator !== "undefined" && "bluetooth" in navigator;

  const pushFrameViaBluetooth = async (hexFrame: string | null | undefined) => {
    if (!hexFrame) return;
    setBleStatus("Scanning for OJAVIN-BOX-01 via BLE 5.0...");
    setError(null);
    try {
      const bleApi = (
        navigator as unknown as {
          bluetooth?: {
            requestDevice: (opts: {
              filters: Array<{ services?: string[]; namePrefix?: string }>;
              optionalServices?: string[];
            }) => Promise<{
              gatt?: {
                connect: () => Promise<{
                  getPrimaryService: (uuid: string) => Promise<{
                    getCharacteristic: (uuid: string) => Promise<{
                      writeValue: (data: BufferSource) => Promise<void>;
                    }>;
                  }>;
                }>;
              };
            }>;
          };
        }
      ).bluetooth;
      if (!bleApi) {
        setError("Web Bluetooth requires Chrome/Edge on desktop or Android.");
        setBleStatus(null);
        return;
      }

      const serviceUuid = "00004f4a-0000-1000-8000-00805f9b34fb";
      const charUuid = "00004f4b-0000-1000-8000-00805f9b34fb";
      const device = await bleApi.requestDevice({
        filters: [{ services: [serviceUuid] }, { namePrefix: "OJAVIN" }],
        optionalServices: [serviceUuid],
      });
      const server = await device.gatt?.connect();
      const service = await server?.getPrimaryService(serviceUuid);
      const characteristic = await service?.getCharacteristic(charUuid);
      const cleanHex = hexFrame.replace(/\s+/g, "");
      const bytes = new Uint8Array(cleanHex.match(/.{1,2}/g)?.map((b) => parseInt(b, 16)) ?? []);
      await characteristic?.writeValue(bytes);
      setBleStatus(`BLE frame (${bytes.length}B) delivered to Unit A Smart-Lock!`);
    } catch (err) {
      setBleStatus(null);
      setError(err instanceof Error ? err.message : "BLE transmission cancelled or failed");
    }
  };

  useEffect(() => {
    if (activePack?.assigned_vendor) {
      setVendorName(activePack.assigned_vendor);
    }
    setLastPayment(null);
    setError(null);
  }, [activePack?.bpan_id]);

  if (!activePack) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
        No active second-life packs available. Mint a Grade A/B pack in Pulse-Diag first!
      </div>
    );
  }

  const isUnlocked = activePack.status === "ACTIVE_UNLOCKED";
  const drawWatts = (loadBulbs ? 18 : 0) + (loadFan ? 24 : 0) + (loadSoundbox ? 12 : 0);
  const usableWh = activePack.nominal_capacity_kwh * (activePack.soh_percent / 100) * (activePack.soc_percent / 100) * 1000;
  const estHours = drawWatts > 0 ? (usableWh / drawWatts).toFixed(1) : "∞";

  const handlePayUnlock = async () => {
    setProcessing(true);
    setError(null);
    try {
      const res = await onUnlock(activePack.bpan_id, vendorName, hours);
      setLastPayment(res.payment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "UPI unlock failed");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 6 Cols: Street Vendor UPI Checkout + OpenPAYGO BLE Relayer */}
      <div className="xl:col-span-6 space-y-5">
        <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">₹30 UPI Scan & OpenPAYGO BLE Unlock</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Zero-SIM offline unlock: UPI webhook mints signed HMAC token relayed via Bluetooth 5.0
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
              <Bluetooth className="w-3.5 h-3.5" /> BLE 5.0 Ready
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Select Certified BPAN Box
              </label>
              <select
                value={activePack.bpan_id}
                onChange={(e) => onSelectBpan(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-mono-tech font-semibold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {eligiblePacks.map((p) => (
                  <option key={p.bpan_id} value={p.bpan_id}>
                    {p.bpan_id} • {p.soh_percent}% SoH • {p.status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Street Vendor / Cart Identity
              </label>
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {VENDOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setVendorName(preset)}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    {preset.split(" (")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Unlock Window
                </label>
                <select
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                >
                  <option value={24}>24 Hours (Standard ₹30)</option>
                  <option value={48}>48 Hours (Weekend Event)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Rental Tariff
                </label>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono-tech font-bold text-slate-900">
                  ₹30.00 / Swap
                </div>
              </div>
            </div>
          </div>

          {/* Razorpay Route 3-Way Automated Split Preview */}
          <div className="rounded-2xl bg-[#0B1E17] text-white p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-300">Automated Razorpay UPI Split</span>
              <span className="font-mono-tech font-bold text-amber-300">Total: ₹30</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/10 p-2.5">
                <p className="font-mono-tech text-base font-bold text-white">₹18</p>
                <p className="text-[10px] text-emerald-100/80">Workshop / Owner</p>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <p className="font-mono-tech text-base font-bold text-white">₹6</p>
                <p className="text-[10px] text-emerald-100/80">Kirana Hub (20%)</p>
              </div>
              <div className="rounded-xl bg-emerald-500/25 border border-emerald-400/40 p-2.5">
                <p className="font-mono-tech text-base font-bold text-emerald-300">₹6</p>
                <p className="text-[10px] text-emerald-200">Ojavin OS (20%)</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            onClick={handlePayUnlock}
            disabled={processing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition cursor-pointer shadow-sm"
          >
            <Zap className="w-4 h-4" />
            {processing ? "Settling UPI Split & Pushing BLE Token..." : "Pay ₹30 via UPI & Push BLE Unlock"}
          </button>

          {/* Latest Generated OpenPAYGO Token & BLE Frame */}
          {(lastPayment || (isUnlocked && activePack.last_token)) && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  OpenPAYGO Offline Token Transmitted
                </span>
                <span className="font-mono-tech text-[11px] text-emerald-700">
                  Counter #{lastPayment?.token_counter ?? activePack.token_counter}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-white p-3 border border-emerald-200/70">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    9-Digit Offline Token
                  </p>
                  <p className="font-mono-tech text-lg font-extrabold text-slate-900 mt-0.5">
                    {lastPayment?.openpaygo_token ?? activePack.last_token}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 border border-emerald-200/70">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    ESP32-C3 BLE GATT Frame
                  </p>
                  <p className="font-mono-tech text-xs font-bold text-emerald-800 mt-1 break-all">
                    {lastPayment?.ble_frame_hex ?? activePack.ble_frame_hex}
                  </p>
                </div>
              </div>
              {webBleSupported && (
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => pushFrameViaBluetooth(lastPayment?.ble_frame_hex ?? activePack.ble_frame_hex)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#0B231A] hover:bg-[#13392A] text-[#BDFF69] transition cursor-pointer"
                  >
                    <Bluetooth className="w-3.5 h-3.5" />
                    Send BLE Frame to Hardware Box
                  </button>
                  {bleStatus && <span className="text-[11px] font-semibold text-emerald-800">{bleStatus}</span>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right 6 Cols: Hardware Box Digital Twin & Kirana Hub Controls */}
      <div className="xl:col-span-6 space-y-5">
        <div className="rounded-2xl bg-[#091C15] text-white p-5 sm:p-6 border border-emerald-900/50 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <Radio className="w-3.5 h-3.5 shrink-0" />
                ESP32-C3 Smart-Lock Hardware Twin
              </div>
              <h3 className="font-mono-tech text-lg sm:text-xl font-bold mt-1 break-all">{activePack.bpan_id}</h3>
              <p className="text-xs text-emerald-100/70">{activePack.source_vehicle}</p>
            </div>
            <PackStatusBadge status={activePack.status} />
          </div>

          {/* MOSFET Output Relay Banner */}
          <div
            className={`rounded-2xl p-4 border flex items-center justify-between gap-4 transition-all ${
              isUnlocked
                ? "bg-emerald-500/15 border-emerald-400/50"
                : "bg-rose-500/15 border-rose-400/40"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  isUnlocked ? "bg-emerald-500 text-[#062016]" : "bg-rose-600 text-white"
                }`}
              >
                {isUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {isUnlocked ? "12V/USB-C MOSFET OUTPUT ACTIVE" : "OUTPUT DISABLED (LOCKED BRICK)"}
                </p>
                <p className="text-xs text-emerald-100/80 flex items-center gap-1 mt-0.5">
                  <Timer className="w-3.5 h-3.5" />
                  {isUnlocked
                    ? `Active until ${formatShortTime(activePack.unlocked_until)}`
                    : "Awaiting ₹30 UPI OpenPAYGO token or Kirana rack check-in"}
                </p>
              </div>
            </div>
            <div className="text-right font-mono-tech">
              <p className="text-lg font-bold">{activePack.soc_percent}%</p>
              <p className="text-[11px] text-emerald-200/80">{activePack.temp_c}°C BMS</p>
            </div>
          </div>

          {/* Interactive Street-Cart DC Load Simulator */}
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-200">Street-Cart DC Load Simulator</span>
              <span className="font-mono-tech text-amber-300 font-bold">
                {isUnlocked ? `${drawWatts} W Draw • ~${estHours}h runtime` : "0 W (Relay Open)"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={() => setLoadBulbs(!loadBulbs)}
                className={`rounded-xl p-3 border text-left transition cursor-pointer ${
                  loadBulbs && isUnlocked
                    ? "bg-amber-400/20 border-amber-400/50 text-amber-200"
                    : "bg-white/5 border-white/10 text-slate-300"
                }`}
              >
                <Lightbulb className="w-4 h-4 mb-1.5" />
                <p className="text-xs font-semibold">2× LED Bulbs</p>
                <p className="font-mono-tech text-[10px] opacity-80">18W (12V DC)</p>
              </button>

              <button
                onClick={() => setLoadFan(!loadFan)}
                className={`rounded-xl p-3 border text-left transition cursor-pointer ${
                  loadFan && isUnlocked
                    ? "bg-emerald-400/20 border-emerald-400/50 text-emerald-200"
                    : "bg-white/5 border-white/10 text-slate-300"
                }`}
              >
                <Fan className="w-4 h-4 mb-1.5" />
                <p className="text-xs font-semibold">BLDC Cart Fan</p>
                <p className="font-mono-tech text-[10px] opacity-80">24W (12V DC)</p>
              </button>

              <button
                onClick={() => setLoadSoundbox(!loadSoundbox)}
                className={`rounded-xl p-3 border text-left transition cursor-pointer ${
                  loadSoundbox && isUnlocked
                    ? "bg-sky-400/20 border-sky-400/50 text-sky-200"
                    : "bg-white/5 border-white/10 text-slate-300"
                }`}
              >
                <Smartphone className="w-4 h-4 mb-1.5" />
                <p className="text-xs font-semibold">UPI Soundbox</p>
                <p className="font-mono-tech text-[10px] opacity-80">12W (USB-C)</p>
              </button>
            </div>
          </div>

          {/* Field Security & Kirana Rack Controls */}
          <div className="space-y-2.5 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
              Hardware Security & Hub Actions
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                onClick={() => onTamper(activePack.bpan_id, "AUTO_LOCKED")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5 text-amber-300" />
                24h Auto-Lock
              </button>

              <button
                onClick={() => onTamper(activePack.bpan_id, "TAMPER_LOCKED")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 px-3 py-2.5 text-xs font-semibold text-rose-200 transition cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Trigger Tamper
              </button>

              <button
                onClick={() => onCharge(activePack.bpan_id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3 py-2.5 text-xs font-semibold text-[#062016] transition cursor-pointer"
              >
                <BatteryCharging className="w-3.5 h-3.5" />
                0.3C Rack Charge
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

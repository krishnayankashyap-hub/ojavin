import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cable,
  CheckCircle2,
  Cpu,
  Flame,
  Lock,
  Play,
  QrCode,
  ShieldCheck,
  Thermometer,
  Unplug,
} from "lucide-react";
import type { DiagnosticPreset, DiagnosticRequestPayload, DiagnosticResult, PulseSample } from "../types";
import { SafetyGradeBadge } from "./StatusBadge";

interface WebSerialPort {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
}

interface HardwareLivePacket {
  type: "idle" | "sample" | "summary" | "status";
  sec?: number;
  phase?: "OCV_REST" | "DCIR_PULSE" | "RELAXATION";
  voltage_v?: number;
  current_a?: number;
  temp_c?: number;
  mode?: "CELL3V" | "PACK12V" | "PACK24V";
  series_cells?: number;
  resting_ocv_v?: number;
  pulse_current_a?: number;
  pulse_drop_v?: number;
  relaxation_recovery_v?: number;
  temp_start_c?: number;
  temp_end_c?: number;
  message?: string;
}

interface PulseDiagModuleProps {
  presets: Record<string, DiagnosticPreset>;
  onRunDiagnostic: (payload: DiagnosticRequestPayload) => Promise<{ diagnostic: DiagnosticResult }>;
  onOpenPassport: (bpanId: string) => void;
  onOpenPaygo: (bpanId: string) => void;
}

function PulseWaveformChart({ curve }: { curve: PulseSample[] }) {
  const width = 620;
  const height = 220;
  const padL = 54;
  const padR = 16;
  const padT = 18;
  const padB = 28;

  const { vMin, vMax, maxSec, pathD, areaD, pulseStartX, pulseEndX } = useMemo(() => {
    if (!curve.length) {
      return { vMin: 3.1, vMax: 3.5, maxSec: 180, pathD: "", areaD: "", pulseStartX: 0, pulseEndX: 0 };
    }
    const voltages = curve.map((c) => c.voltage_v);
    const minVal = Math.min(...voltages);
    const maxVal = Math.max(...voltages);
    const span = maxVal - minVal;
    const margin = Math.max(span * 0.28, span < 0.08 ? 0.01 : 0.04);
    const lo = minVal - margin;
    const hi = maxVal + margin;
    const durationSec = Math.max(15, curve[curve.length - 1]?.sec ?? 180);
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const toX = (sec: number) => padL + (sec / durationSec) * innerW;
    const toY = (v: number) => padT + ((hi - v) / (hi - lo)) * innerH;

    const pts = curve.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${toX(pt.sec).toFixed(1)} ${toY(pt.voltage_v).toFixed(1)}`);
    const last = curve[curve.length - 1];
    const first = curve[0];
    const area = `${pts.join(" ")} L ${toX(last.sec).toFixed(1)} ${(height - padB).toFixed(1)} L ${toX(first.sec).toFixed(1)} ${(height - padB).toFixed(1)} Z`;

    const pulsePts = curve.filter((c) => c.phase === "DCIR_PULSE");
    const pStartSec = pulsePts.length ? pulsePts[0].sec : durationSec * 0.17;
    const pEndSec = pulsePts.length ? pulsePts[pulsePts.length - 1].sec : durationSec * 0.67;

    return {
      vMin: lo,
      vMax: hi,
      maxSec: durationSec,
      pathD: pts.join(" "),
      areaD: area,
      pulseStartX: toX(pStartSec),
      pulseEndX: toX(Math.max(pEndSec, pStartSec + 1)),
    };
  }, [curve]);

  const yTicks = [vMax, (vMax + vMin) / 2, vMin];
  const highPrecisionY = vMax - vMin < 0.5;
  const xTickRatios = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[420px]">
        <defs>
          <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Phase Background Shading */}
        <rect
          x={pulseStartX}
          y={padT}
          width={Math.max(12, pulseEndX - pulseStartX)}
          height={height - padT - padB}
          fill="#FEF3C7"
          fillOpacity="0.45"
        />
        <text x={padL + 6} y={padT + 14} fontSize="10" fill="#64748B" fontWeight="600">
          OCV REST
        </text>
        <text x={pulseStartX + 6} y={padT + 14} fontSize="10" fill="#B45309" fontWeight="700">
          DCIR PULSE
        </text>
        <text x={Math.min(width - padR - 64, pulseEndX + 6)} y={padT + 14} fontSize="10" fill="#047857" fontWeight="600">
          RELAXATION
        </text>

        {/* Horizontal Gridlines */}
        {yTicks.map((val, i) => {
          const y = padT + (i / 2) * (height - padT - padB);
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} fontSize="10" textAnchor="end" fill="#64748B" className="font-mono-tech">
                {highPrecisionY ? val.toFixed(3) : val.toFixed(2)}V
              </text>
            </g>
          );
        })}

        {/* Curve */}
        {areaD && <path d={areaD} fill="url(#pulseFill)" />}
        {pathD && <path d={pathD} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

        {/* X Axis Labels */}
        {xTickRatios.map((ratio) => {
          const sec = Math.round(ratio * maxSec);
          const x = padL + ratio * (width - padL - padR);
          return (
            <text key={sec} x={x} y={height - 8} fontSize="10" textAnchor="middle" fill="#64748B" className="font-mono-tech">
              {sec}s
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function PulseDiagModule({
  presets,
  onRunDiagnostic,
  onOpenPassport,
  onOpenPaygo,
}: PulseDiagModuleProps) {
  const presetKeys = Object.keys(presets);
  const [selectedPreset, setSelectedPreset] = useState<string>(presetKeys[0] || "raju_healthy_lfp");
  const [form, setForm] = useState<DiagnosticRequestPayload | null>(null);
  const [running, setRunning] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Live ESP32-C3 / S3 USB Web Serial State
  const [serialConnected, setSerialConnected] = useState(false);
  const [serialMode, setSerialMode] = useState<"CELL3V" | "PACK12V">("CELL3V");
  const [liveReading, setLiveReading] = useState<{
    voltage_v: number;
    current_a: number;
    temp_c: number;
    phase: string;
  } | null>(null);
  const [liveStreamCurve, setLiveStreamCurve] = useState<PulseSample[]>([]);
  const serialPortRef = useRef<WebSerialPort | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const liveSamplesRef = useRef<PulseSample[]>([]);
  const formRef = useRef<DiagnosticRequestPayload | null>(null);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    const firstKey = Object.keys(presets)[0];
    if (firstKey && !form) {
      setSelectedPreset(firstKey);
      setForm(structuredClone(presets[firstKey].payload));
    }
  }, [presets, form]);

  useEffect(() => {
    return () => {
      void serialReaderRef.current?.cancel().catch(() => undefined);
      void serialPortRef.current?.close().catch(() => undefined);
    };
  }, []);

  const webSerialSupported = typeof navigator !== "undefined" && "serial" in navigator;

  const sendSerialCommand = async (cmd: string) => {
    const port = serialPortRef.current;
    if (!port?.writable) return;
    const writer = port.writable.getWriter();
    try {
      await writer.write(new TextEncoder().encode(`${cmd}\n`));
    } finally {
      writer.releaseLock();
    }
  };

  const handleDisconnectSerial = async () => {
    try {
      await serialReaderRef.current?.cancel();
      serialReaderRef.current = null;
    } catch {
      // Ignore cancel error on closed stream
    }
    try {
      await serialPortRef.current?.close();
    } catch {
      // Ignore close error
    }
    serialPortRef.current = null;
    setSerialConnected(false);
    setLiveReading(null);
  };

  const handleSerialPacket = async (pkt: HardwareLivePacket) => {
    if (pkt.type === "idle" && typeof pkt.voltage_v === "number") {
      setLiveReading({
        voltage_v: pkt.voltage_v,
        current_a: 0,
        temp_c: pkt.temp_c ?? 29.0,
        phase: "IDLE READY",
      });
      return;
    }

    if (pkt.type === "sample" && typeof pkt.sec === "number" && typeof pkt.voltage_v === "number") {
      const sample: PulseSample = {
        sec: pkt.sec,
        phase: pkt.phase ?? "DCIR_PULSE",
        voltage_v: pkt.voltage_v,
        current_a: pkt.current_a ?? 0,
        temp_c: pkt.temp_c ?? 29.0,
      };
      liveSamplesRef.current = [...liveSamplesRef.current, sample];
      setLiveStreamCurve(liveSamplesRef.current);
      setLiveReading({
        voltage_v: sample.voltage_v,
        current_a: sample.current_a,
        temp_c: sample.temp_c,
        phase: sample.phase,
      });
      return;
    }

    if (pkt.type === "summary" && formRef.current) {
      const base = formRef.current;
      const cells = pkt.series_cells ?? base.series_cells;
      const ocv = pkt.resting_ocv_v ?? base.resting_ocv_v;
      const perCell = Number((ocv / Math.max(1, cells)).toFixed(3));
      const updatedPayload: DiagnosticRequestPayload = {
        ...base,
        series_cells: cells,
        resting_ocv_v: ocv,
        cell_voltages_v: Array.from({ length: cells }, () => perCell),
        pulse_current_a: Math.max(0.15, pkt.pulse_current_a ?? base.pulse_current_a),
        pulse_drop_v: Math.max(0.002, pkt.pulse_drop_v ?? base.pulse_drop_v),
        relaxation_recovery_v: Math.max(0, pkt.relaxation_recovery_v ?? base.relaxation_recovery_v),
        temp_start_c: pkt.temp_start_c ?? base.temp_start_c,
        temp_end_c: pkt.temp_end_c ?? base.temp_end_c,
        measured_curve: liveSamplesRef.current.length >= 3 ? liveSamplesRef.current : undefined,
      };
      setForm(updatedPayload);
      setRunning(true);
      setProgressLabel("Minting SHA-256 BPAN from live ADS1115 hardware telemetry...");
      try {
        const res = await onRunDiagnostic(updatedPayload);
        setResult(res.diagnostic);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Hardware diagnostic submission failed");
      } finally {
        setRunning(false);
        setProgressLabel("");
      }
    }
  };

  const handleConnectSerial = async () => {
    setError(null);
    const serialApi = (navigator as unknown as { serial?: { requestPort: () => Promise<WebSerialPort> } }).serial;
    if (!serialApi) {
      setError("USB Web Serial requires Chrome, Edge, or Arc on desktop/Android.");
      return;
    }

    try {
      const port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });
      serialPortRef.current = port;
      setSerialConnected(true);
      await sendSerialCommand(`MODE:${serialMode}`);

      if (port.readable) {
        const decoder = new TextDecoderStream();
        void port.readable.pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>).catch(() => undefined);
        const reader = decoder.readable.getReader();
        serialReaderRef.current = reader;

        void (async () => {
          let buffer = "";
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += value;
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";
              for (const raw of lines) {
                const line = raw.trim();
                if (!line.startsWith("{")) continue;
                try {
                  const parsed = JSON.parse(line) as HardwareLivePacket;
                  await handleSerialPacket(parsed);
                } catch {
                  // Ignore malformed partial serial lines
                }
              }
            }
          } catch {
            // Port closed or unplugged
          } finally {
            setSerialConnected(false);
          }
        })();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open USB serial port");
    }
  };

  const handleRunHardwarePulse = async (cmd: "START_QUICK" | "START_FULL") => {
    setError(null);
    setResult(null);
    liveSamplesRef.current = [];
    setLiveStreamCurve([]);
    setRunning(true);
    setProgressLabel(
      cmd === "START_QUICK"
        ? "Running live 15s Judge Demo pulse on ESP32-C3 + ADS1115..."
        : "Running full 180s Kelvin Workshop test on ESP32-C3..."
    );
    try {
      await sendSerialCommand(`MODE:${serialMode}`);
      await sendSerialCommand(cmd);
    } catch (err) {
      setRunning(false);
      setProgressLabel("");
      setError(err instanceof Error ? err.message : "Failed sending start command over USB Serial");
    }
  };

  const applyPreset = (key: string) => {
    setSelectedPreset(key);
    if (presets[key]) {
      setForm(structuredClone(presets[key].payload));
      setResult(null);
      setError(null);
      setLiveStreamCurve([]);
      liveSamplesRef.current = [];
    }
  };

  const handleRun = async () => {
    if (!form) return;
    setRunning(true);
    setError(null);
    setProgressLabel("Step 1/3: OCV & 8-Cell Voltage Balance Scan...");
    await new Promise((r) => setTimeout(r, 350));
    setProgressLabel("Step 2/3: Firing 4-Wire Kelvin 10A Stepped DCIR Pulse...");
    await new Promise((r) => setTimeout(r, 400));
    setProgressLabel("Step 3/3: Grading Relaxation Slope & Minting SHA-256 BPAN...");

    try {
      const res = await onRunDiagnostic(form);
      setResult(res.diagnostic);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Diagnostic run failed");
    } finally {
      setRunning(false);
      setProgressLabel("");
    }
  };

  if (!form) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
        Loading ESP32-S3 Pulse-Diag tester presets...
      </div>
    );
  }

  const liveDeltaMv = Math.round((Math.max(...form.cell_voltages_v) - Math.min(...form.cell_voltages_v)) * 1000);
  const liveDcir = ((form.pulse_drop_v / form.pulse_current_a) * 1000).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Top Hardware Spec Banner */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200/70">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pulse-Diag 3-Minute Battery Screener</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hardware Profile: ESP32-S3 • 16-bit ADS1115 ADC • 4-Wire Kelvin DCIR • LFP-First Safety Intake Gate
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {webSerialSupported && (
            serialConnected ? (
              <button
                onClick={handleDisconnectSerial}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
              >
                <Unplug className="w-3.5 h-3.5" />
                USB Tester Live
              </button>
            ) : (
              <button
                onClick={handleConnectSerial}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0B231A] text-[#BDFF69] hover:bg-[#143729] transition cursor-pointer"
              >
                <Cable className="w-3.5 h-3.5" />
                Connect USB Tester (ESP32)
              </button>
            )
          )}
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            LFP-First Intake (1S–16S)
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            Deposit ₹1,499 / Buyout ₹5,999
          </span>
        </div>
      </div>

      {/* Main Two-Column Workstation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 5 Cols: Intake + Telemetry Controls */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)] space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Select Field Sample Preset</h3>
              <p className="text-xs text-slate-500">Simulate workshop intake or adjust 4-wire Kelvin readings manually</p>
            </div>

            <div className="space-y-2">
              {Object.entries(presets).map(([key, preset]) => (
                <button
                  key={key}
                  onClick={() => applyPreset(key)}
                  className={`w-full text-left rounded-xl p-3 border transition cursor-pointer ${
                    selectedPreset === key
                      ? "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500/30"
                      : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{preset.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        preset.payload.physical_swelling
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {preset.payload.chemistry}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{preset.description}</p>
                </button>
              ))}
            </div>

            <hr className="border-slate-100" />

            {/* Intake Form */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">2. Intake & Physical Safety Screen</h3>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Retired Source Pack ID
                </label>
                <input
                  type="text"
                  value={form.source_vehicle}
                  onChange={(e) => setForm({ ...form, source_vehicle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Chemistry
                  </label>
                  <select
                    value={form.chemistry}
                    onChange={(e) => setForm({ ...form, chemistry: e.target.value as "LFP" | "NMC" })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="LFP">LFP (Preferred)</option>
                    <option value="NMC">NMC (Strict Gate)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Target Kirana Hub
                  </label>
                  <select
                    value={form.hub_id}
                    onChange={(e) => setForm({ ...form, hub_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="HUB-FANCY-01">Fancy Bazar Hub</option>
                    <option value="HUB-BEL-02">Beltola Market Hub</option>
                    <option value="HUB-PAN-03">Pan Bazar Hub</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.physical_swelling}
                    onChange={(e) => setForm({ ...form, physical_swelling: e.target.checked })}
                    className="rounded text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-xs font-medium text-slate-700">Cell Swelling</span>
                </label>

                <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.thermal_leak}
                    onChange={(e) => setForm({ ...form, thermal_leak: e.target.checked })}
                    className="rounded text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-xs font-medium text-slate-700">Electrolyte Leak</span>
                </label>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Pulse Parameters */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">3. 4-Wire Kelvin Telemetry</h3>
                <span className="font-mono-tech text-[11px] font-semibold text-emerald-700">
                  Est. {liveDcir} mΩ • Δ{liveDeltaMv}mV
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Series Cells
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={form.series_cells}
                    onChange={(e) => {
                      const count = Math.max(1, Math.min(24, Number(e.target.value) || 1));
                      const perCell = Number((form.resting_ocv_v / count).toFixed(3));
                      setForm({
                        ...form,
                        series_cells: count,
                        cell_voltages_v: Array.from({ length: count }, () => perCell),
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Resting OCV (V)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="2.0"
                    max="90.0"
                    value={form.resting_ocv_v}
                    onChange={(e) => {
                      const ocv = Number(e.target.value) || 3.2;
                      const perCell = Number((ocv / Math.max(1, form.series_cells)).toFixed(3));
                      setForm({
                        ...form,
                        resting_ocv_v: ocv,
                        cell_voltages_v: Array.from({ length: form.series_cells }, () => perCell),
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Pulse Current (A)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.2"
                    max="60"
                    value={form.pulse_current_a}
                    onChange={(e) => setForm({ ...form, pulse_current_a: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono-tech"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Pulse Sag ΔV (V)</label>
                  <input
                    type="number"
                    step="0.002"
                    min="0.002"
                    max="5.0"
                    value={form.pulse_drop_v}
                    onChange={(e) => setForm({ ...form, pulse_drop_v: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Relaxation Recovery (V)</label>
                  <input
                    type="number"
                    step="0.002"
                    min="0.0"
                    max="5.0"
                    value={form.relaxation_recovery_v}
                    onChange={(e) => setForm({ ...form, relaxation_recovery_v: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Temp Start (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.temp_start_c}
                    onChange={(e) => setForm({ ...form, temp_start_c: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Temp End (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.temp_end_c}
                    onChange={(e) => setForm({ ...form, temp_end_c: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono-tech"
                  />
                </div>
              </div>
            </div>

            {serialConnected && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-900">USB Tester Connected (115200 baud)</span>
                  <select
                    value={serialMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as "CELL3V" | "PACK12V";
                      setSerialMode(nextMode);
                      void sendSerialCommand(`MODE:${nextMode}`);
                    }}
                    className="rounded-lg border border-emerald-300 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-900"
                  >
                    <option value="CELL3V">3.2V 32700 (2.5Ω · 2:1)</option>
                    <option value="PACK12V">12V Pack (25Ω · 11:1)</option>
                  </select>
                </div>
                {liveReading && (
                  <div className="grid grid-cols-3 gap-2 text-center font-mono-tech">
                    <div className="rounded-lg bg-white p-1.5 border border-emerald-100">
                      <p className="text-[10px] text-slate-500">LIVE V</p>
                      <p className="text-xs font-bold text-slate-900">{liveReading.voltage_v.toFixed(3)}V</p>
                    </div>
                    <div className="rounded-lg bg-white p-1.5 border border-emerald-100">
                      <p className="text-[10px] text-slate-500">LIVE I</p>
                      <p className="text-xs font-bold text-slate-900">{liveReading.current_a.toFixed(2)}A</p>
                    </div>
                    <div className="rounded-lg bg-white p-1.5 border border-emerald-100">
                      <p className="text-[10px] text-slate-500">TEMP</p>
                      <p className="text-xs font-bold text-slate-900">{liveReading.temp_c.toFixed(1)}°C</p>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => handleRunHardwarePulse("START_QUICK")}
                    className="rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white py-2 px-2 text-xs font-semibold transition cursor-pointer"
                  >
                    Run 15s Judge Pulse
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => handleRunHardwarePulse("START_FULL")}
                    className="rounded-lg bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white py-2 px-2 text-xs font-semibold transition cursor-pointer"
                  >
                    Run 180s Full Pulse
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              onClick={handleRun}
              disabled={running}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B231A] hover:bg-[#123829] disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition cursor-pointer shadow-sm"
            >
              <Play className={`w-4 h-4 ${running ? "animate-spin" : ""}`} />
              {running ? progressLabel : "Run 3-Min Pulse-Diag & Mint BPAN"}
            </button>
          </div>
        </div>

        {/* Right 7 Cols: Live Cell Tap Matrix, Curve & Certificate */}
        <div className="xl:col-span-7 space-y-5">
          {/* 8-Cell String Voltage Heatmap */}
          <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">8-Cell Multiplexer Tap Matrix</h3>
                <p className="text-xs text-slate-500">Live series cell group voltages captured before stepped pulse</p>
              </div>
              <span className="font-mono-tech text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                Max Δ: {liveDeltaMv} mV
              </span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {form.cell_voltages_v.map((v, idx) => {
                const isWeak = v < 3.1;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl p-2.5 text-center border ${
                      isWeak
                        ? "bg-rose-50 border-rose-300 text-rose-800"
                        : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                    }`}
                  >
                    <p className="text-[10px] font-semibold opacity-70">C{idx + 1}</p>
                    <p className="font-mono-tech text-xs font-bold mt-0.5">{v.toFixed(2)}V</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Diagnostic Result & Oscilloscope Curve */}
          {result ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,30,25,0.04)]">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900">ADS1115 Voltage Relaxation Curve</h3>
                  </div>
                  <span className="font-mono-tech text-xs text-slate-500">
                    Recovery Ratio: {(result.relaxation_ratio * 100).toFixed(0)}%
                  </span>
                </div>
                <PulseWaveformChart curve={result.curve} />
              </div>

              {/* Pass/Reject Certificate Card */}
              <div
                className={`rounded-2xl p-6 border shadow-sm ${
                  result.passed
                    ? "bg-gradient-to-br from-emerald-50/90 to-white border-emerald-300"
                    : "bg-gradient-to-br from-rose-50/90 to-white border-rose-300"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        result.passed ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                      }`}
                    >
                      {result.passed ? <ShieldCheck className="w-5 h-5" /> : <Flame className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{result.grade_label}</h3>
                        <SafetyGradeBadge grade={result.safety_grade} />
                      </div>
                      <p className="font-mono-tech text-xs text-slate-600 mt-1">
                        Minted 21-Char BPAN:{" "}
                        <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {result.bpan_id}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                      Certified SoH
                    </p>
                    <p className="font-mono-tech text-3xl font-extrabold text-slate-900">
                      {result.soh_percent}%
                    </p>
                  </div>
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                  <div className="rounded-xl bg-white p-3 border border-slate-200/80">
                    <p className="text-[11px] text-slate-500">DC Internal Res.</p>
                    <p className="font-mono-tech text-sm font-bold text-slate-900 mt-0.5">{result.dcir_mohm} mΩ</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-slate-200/80">
                    <p className="text-[11px] text-slate-500">Cell Imbalance</p>
                    <p className="font-mono-tech text-sm font-bold text-slate-900 mt-0.5">{result.cell_imbalance_mv} mV</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-slate-200/80">
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Thermometer className="w-3 h-3" /> Thermal Rise
                    </p>
                    <p className="font-mono-tech text-sm font-bold text-slate-900 mt-0.5">+{result.thermal_rise_c}°C</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-slate-200/80">
                    <p className="text-[11px] text-slate-500">Est. Stationary Life</p>
                    <p className="text-sm font-bold text-emerald-700 mt-0.5">{result.estimated_rul_years}</p>
                  </div>
                </div>

                {!result.passed && result.rejection_reasons.length > 0 && (
                  <div className="mt-4 rounded-xl bg-rose-100/70 border border-rose-200 p-3.5 space-y-1.5">
                    <p className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" /> Safety Gate Triggers (Auto-Quarantined):
                    </p>
                    {result.rejection_reasons.map((reason, i) => (
                      <p key={i} className="text-xs text-rose-800 pl-5">
                        • {reason}
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="font-mono-tech text-[11px] text-slate-500 truncate max-w-md">
                    SHA-256 Proof: {result.sha256_hash}
                  </p>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      onClick={() => onOpenPassport(result.bpan_id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      View BPAN QR Passport
                    </button>
                    {result.passed && (
                      <button
                        onClick={() => onOpenPaygo(result.bpan_id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Deploy to ₹30 PAYGO
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : liveStreamCurve.length > 0 ? (
            <div className="rounded-2xl bg-white p-5 border border-emerald-300 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
                  <h3 className="text-sm font-bold text-slate-900">Live ADS1115 USB Stream</h3>
                </div>
                <span className="font-mono-tech text-xs font-semibold text-emerald-700">
                  {liveReading?.phase ?? "STREAMING"} • {liveStreamCurve.length} samples
                </span>
              </div>
              <PulseWaveformChart curve={liveStreamCurve} />
            </div>
          ) : (
            <div className="rounded-2xl bg-white p-10 border border-dashed border-slate-300 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Ready to Run 3-Minute Pulse Diagnostic</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Select a field preset on the left (like <span className="font-semibold text-slate-700">Raju&apos;s E-Rickshaw LFP</span> or{" "}
                <span className="font-semibold text-rose-700">Fire-Risk Scrap Pack</span>) and click{" "}
                <span className="font-semibold text-slate-800">Run 3-Min Pulse-Diag</span> to watch the live DCIR curve, safety verdict, and 21-char BPAN QR minting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

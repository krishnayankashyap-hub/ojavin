export type Chemistry = "LFP" | "NMC";
export type SafetyGrade = "GRADE_A" | "GRADE_B" | "QUARANTINED";
export type PackStatus =
  | "ACTIVE_UNLOCKED"
  | "READY_AT_HUB"
  | "CHARGING_03C"
  | "AUTO_LOCKED"
  | "TAMPER_LOCKED"
  | "QUARANTINED"
  | "RECYCLED_EPR";

export interface Hub {
  hub_id: string;
  name: string;
  area: string;
  city: string;
  keeper_name: string;
  slots_total: number;
  slots_occupied: number;
  rack_power_w: number;
  monthly_earnings_inr: number;
}

export interface BatteryPack {
  bpan_id: string;
  source_vehicle: string;
  chemistry: Chemistry;
  nominal_capacity_kwh: number;
  soh_percent: number;
  soc_percent: number;
  dcir_mohm: number;
  cell_imbalance_mv: number;
  thermal_rise_c: number;
  safety_grade: SafetyGrade;
  status: PackStatus;
  workshop_id: string;
  workshop_name: string;
  hub_id: string;
  assigned_vendor: string | null;
  last_token: string | null;
  ble_frame_hex: string | null;
  token_counter: number;
  unlocked_until: string | null;
  total_swaps: number;
  second_life_cycles: number;
  temp_c: number;
  sha256_hash: string;
  tested_at: string;
  created_at: string;
}

export interface TransactionRecord {
  id: string;
  tx_type: "UPI_SWAP" | "PASSPORT_MINT" | "DEPOSIT_LOCK" | "EPR_COMMISSION";
  bpan_id: string;
  actor_name: string;
  amount_inr: number;
  workshop_share_inr: number;
  kirana_share_inr: number;
  ojavin_share_inr: number;
  openpaygo_token: string | null;
  upi_ref: string | null;
  notes: string | null;
  created_at: string;
}

export interface EprEvent {
  id: string;
  bpan_id: string;
  recycler_name: string;
  weight_kg: number;
  commission_inr: number;
  cpcb_cert_no: string;
  created_at: string;
}

export interface PublicStatsResponse {
  active_fleet_packs: number;
  unlocked_live: number;
  quarantined_rejected: number;
  total_swaps: number;
  kwh_circular_capacity: number;
  vendor_savings_inr: number;
  co2_avoided_kg: number;
  hubs_count: number;
  hubs: Hub[];
}

export interface OverviewResponse {
  kpis: {
    total_packs: number;
    active_fleet_packs: number;
    unlocked_live: number;
    quarantined_rejected: number;
    epr_recycled: number;
    total_swaps: number;
    kwh_circular_capacity: number;
    vendor_savings_inr: number;
    co2_avoided_kg: number;
    ojavin_revenue_inr: number;
    kirana_earnings_inr: number;
    workshop_earnings_inr: number;
    gross_volume_inr: number;
  };
  hubs: Hub[];
  recent_transactions: TransactionRecord[];
  epr_events: EprEvent[];
}

export interface PulseSample {
  sec: number;
  phase: "OCV_REST" | "DCIR_PULSE" | "RELAXATION";
  voltage_v: number;
  current_a: number;
  temp_c: number;
}

export interface DiagnosticRequestPayload {
  source_vehicle: string;
  workshop_id: string;
  workshop_name: string;
  hub_id: string;
  chemistry: Chemistry;
  series_cells: number;
  nominal_capacity_kwh: number;
  physical_swelling: boolean;
  thermal_leak: boolean;
  resting_ocv_v: number;
  cell_voltages_v: number[];
  pulse_current_a: number;
  pulse_drop_v: number;
  relaxation_recovery_v: number;
  temp_start_c: number;
  temp_end_c: number;
  measured_curve?: PulseSample[];
}

export interface DiagnosticPreset {
  name: string;
  description: string;
  payload: DiagnosticRequestPayload;
}

export interface DiagnosticResult {
  bpan_id: string;
  passed: boolean;
  safety_grade: SafetyGrade;
  grade_label: string;
  soh_percent: number;
  dcir_mohm: number;
  cell_imbalance_mv: number;
  relaxation_ratio: number;
  thermal_rise_c: number;
  estimated_rul_years: string;
  rejection_reasons: string[];
  sha256_hash: string;
  tested_at: string;
  curve: PulseSample[];
}

export interface PaygoPaymentResult {
  transaction_id: string;
  upi_ref: string;
  bpan_id: string;
  vendor_name: string;
  amount_inr: number;
  split_workshop_inr: number;
  split_kirana_inr: number;
  split_ojavin_inr: number;
  openpaygo_token: string;
  ble_frame_hex: string;
  token_counter: number;
  valid_hours: number;
  unlocked_until: string;
  created_at: string;
}

export interface LedgerResponse {
  transactions: TransactionRecord[];
  epr_events: EprEvent[];
  totals: {
    gross_inr: number;
    workshop_inr: number;
    kirana_inr: number;
    ojavin_inr: number;
    upi_swaps_count: number;
    passports_minted_count: number;
    epr_kg_recycled: number;
  };
}

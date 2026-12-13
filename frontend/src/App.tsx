import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BatteryCharging,
  Coins,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import { api, getStoredAdminToken, setStoredAdminToken } from "./api";
import { AdminLoginModal } from "./components/AdminLoginModal";
import { CommandCenter } from "./components/CommandCenter";
import { LedgerModule } from "./components/LedgerModule";
import { MainWebsite, type PortalTarget } from "./components/MainWebsite";
import { PassportModule } from "./components/PassportModule";
import { PaygoModule } from "./components/PaygoModule";
import { PulseDiagModule } from "./components/PulseDiagModule";
import { RolePortalChrome } from "./components/RolePortalChrome";
import { formatInr } from "./components/StatusBadge";
import type {
  BatteryPack,
  DiagnosticPreset,
  DiagnosticRequestPayload,
  LedgerResponse,
  OverviewResponse,
  PublicStatsResponse,
} from "./types";

type AppRoute = "home" | "workshop" | "vendor" | "passport" | "admin";
type AdminTabId = "overview" | "ledger" | "diagnostics" | "passport" | "paygo";

const ADMIN_NAV_ITEMS: { id: AdminTabId; label: string; subtitle: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Command Center", subtitle: "Pilot Fleet & Hubs", icon: LayoutDashboard },
  { id: "ledger", label: "Revenue & EPR", subtitle: "Split Ledger & CPCB", icon: Coins },
  { id: "diagnostics", label: "Pulse-Diag Tester", subtitle: "ESP32-S3 4-Wire DCIR", icon: Activity },
  { id: "passport", label: "BPAN Passport", subtitle: "21-Char Battery Aadhaar", icon: QrCode },
  { id: "paygo", label: "OpenPAYGO & UPI", subtitle: "₹30 BLE Smart Lock", icon: Lock },
];

function routeFromPath(pathname: string): AppRoute {
  if (pathname.startsWith("/workshop")) return "workshop";
  if (pathname.startsWith("/vendor")) return "vendor";
  if (pathname.startsWith("/passport")) return "passport";
  if (pathname.startsWith("/admin")) return "admin";
  return "home";
}

function pathFromRoute(route: AppRoute): string {
  if (route === "home") return "/";
  return `/${route}`;
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath(window.location.pathname));
  const [adminTab, setAdminTab] = useState<AdminTabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [publicStats, setPublicStats] = useState<PublicStatsResponse | null>(null);
  const [packs, setPacks] = useState<BatteryPack[]>([]);
  const [presets, setPresets] = useState<Record<string, DiagnosticPreset>>({});

  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(() => Boolean(getStoredAdminToken()));
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingAdminOpen, setPendingAdminOpen] = useState(false);

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [selectedBpanId, setSelectedBpanId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 4000);
  };

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const targetPath = pathFromRoute(nextRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, "", targetPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const refreshPublic = useCallback(async (quiet = false) => {
    if (!quiet) setSyncing(true);
    try {
      const [pub, pk, pr] = await Promise.all([api.getPublicStats(), api.getPacks(), api.getPresets()]);
      setPublicStats(pub);
      setPacks(pk);
      setPresets(pr);
      setSelectedBpanId((curr) => curr || pk[0]?.bpan_id || null);
    } finally {
      setLoadingPublic(false);
      setSyncing(false);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!getStoredAdminToken()) {
      setAdminAuthenticated(false);
      return false;
    }
    setLoadingAdmin(true);
    try {
      const [ov, ld] = await Promise.all([api.getOverview(), api.getLedger()]);
      setOverview(ov);
      setLedger(ld);
      setAdminAuthenticated(true);
      return true;
    } catch {
      setStoredAdminToken(null);
      setAdminAuthenticated(false);
      setOverview(null);
      setLedger(null);
      return false;
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  useEffect(() => {
    refreshPublic(true);
    if (getStoredAdminToken()) {
      refreshAdminData();
    }
  }, [refreshPublic, refreshAdminData]);

  // If user opens /admin directly without a session, prompt login cleanly
  useEffect(() => {
    if (route === "admin" && !adminAuthenticated && !loadingAdmin) {
      setPendingAdminOpen(true);
      setLoginModalOpen(true);
    }
  }, [route, adminAuthenticated, loadingAdmin]);

  const handleLaunchPortal = async (target: PortalTarget) => {
    if (target === "admin") {
      if (adminAuthenticated) {
        const ok = await refreshAdminData();
        if (ok) {
          navigate("admin");
          return;
        }
      }
      setPendingAdminOpen(true);
      setLoginModalOpen(true);
      return;
    }
    navigate(target);
  };

  const handleAdminLoginSuccess = async () => {
    setLoginModalOpen(false);
    setAdminAuthenticated(true);
    await Promise.all([refreshPublic(true), refreshAdminData()]);
    if (pendingAdminOpen) {
      setPendingAdminOpen(false);
      navigate("admin");
    }
    showToast("Admin Command Centre unlocked");
  };

  const handleAdminLogout = () => {
    setStoredAdminToken(null);
    setAdminAuthenticated(false);
    setOverview(null);
    setLedger(null);
    navigate("home");
    showToast("Signed out of Admin Command Centre");
  };

  const refreshAll = async () => {
    await refreshPublic();
    if (adminAuthenticated) {
      await refreshAdminData();
    }
  };

  const handleOpenPassport = (bpanId: string) => {
    setSelectedBpanId(bpanId);
    if (route === "admin") {
      setAdminTab("passport");
    } else {
      navigate("passport");
    }
  };

  const handleOpenPaygo = (bpanId: string) => {
    setSelectedBpanId(bpanId);
    if (route === "admin") {
      setAdminTab("paygo");
    } else {
      navigate("vendor");
    }
  };

  const handleRunDiagnostic = async (payload: DiagnosticRequestPayload) => {
    const res = await api.runDiagnostic(payload);
    await refreshAll();
    setSelectedBpanId(res.diagnostic.bpan_id);
    showToast(
      res.diagnostic.passed
        ? `Certified ${res.diagnostic.bpan_id} (${res.diagnostic.soh_percent}% SoH)`
        : `Safety Gate blocked ${res.diagnostic.bpan_id} (Quarantined)`
    );
    return { diagnostic: res.diagnostic };
  };

  const handleUnlock = async (bpanId: string, vendorName: string, hours: number) => {
    const res = await api.unlockPack(bpanId, vendorName, hours);
    await refreshAll();
    showToast(`₹30 UPI split settled • BLE Token ${res.payment.openpaygo_token} active`);
    return res;
  };

  const handleTamper = async (bpanId: string, mode: "TAMPER_LOCKED" | "AUTO_LOCKED") => {
    await api.triggerTamper(bpanId, mode);
    await refreshAll();
    showToast(
      mode === "TAMPER_LOCKED"
        ? `Tamper switch tripped on ${bpanId} — output bricked`
        : `24h timer expired on ${bpanId} — MOSFET auto-locked`
    );
  };

  const handleCharge = async (bpanId: string) => {
    await api.chargeAtKirana(bpanId);
    await refreshAll();
    showToast(`${bpanId} charged at 0.3C Kirana rack (100% SoC)`);
  };

  const handleRetireEpr = async (bpanId: string) => {
    const res = await api.retireToEpr(bpanId);
    await refreshAll();
    showToast(`CPCB EPR Cert ${res.epr_event.cpcb_cert_no} issued`);
  };

  const handleBpanJump = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim().toUpperCase();
    if (!q) return;
    const match = packs.find(
      (p) => p.bpan_id.toUpperCase().includes(q) || p.source_vehicle.toUpperCase().includes(q)
    );
    if (match) {
      setSelectedBpanId(match.bpan_id);
      setAdminTab("passport");
      setSearchTerm("");
    } else {
      showToast(`No BPAN or vehicle matched "${searchTerm}"`);
    }
  };

  const toastEl = toast && (
    <div className="fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-50 rounded-xl bg-[#081A14] text-white px-4 py-3 text-xs font-semibold shadow-xl border border-emerald-500/40 flex items-center gap-2.5 max-w-sm">
      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
      <span>{toast}</span>
    </div>
  );

  const loginModalEl = (
    <AdminLoginModal
      open={loginModalOpen}
      onClose={() => {
        setLoginModalOpen(false);
        setPendingAdminOpen(false);
        if (route === "admin" && !adminAuthenticated) {
          navigate("home");
        }
      }}
      onSuccess={handleAdminLoginSuccess}
    />
  );

  // 1. MAIN CORPORATE WEBSITE
  if (route === "home") {
    return (
      <>
        <MainWebsite
          stats={publicStats}
          adminAuthenticated={adminAuthenticated}
          onLaunchPortal={handleLaunchPortal}
        />
        {loginModalEl}
        {toastEl}
      </>
    );
  }

  // 2. EV WORKSHOP SOFTWARE (Pulse-Diag Pro)
  if (route === "workshop") {
    return (
      <>
        <RolePortalChrome
          activeRole="workshop"
          title="OJAVIN Workshop Pro"
          subtitle="EV Mechanic Intake • 4-Wire Kelvin DCIR • BPAN QR Minting"
          badgeText="Workshop App"
          syncing={syncing}
          onSync={refreshAll}
          onBackHome={() => navigate("home")}
          onSwitchPortal={handleLaunchPortal}
        >
          {loadingPublic ? (
            <div className="rounded-2xl bg-white p-12 text-center text-sm text-slate-500">Loading Workshop Pro...</div>
          ) : (
            <PulseDiagModule
              presets={presets}
              onRunDiagnostic={handleRunDiagnostic}
              onOpenPassport={handleOpenPassport}
              onOpenPaygo={handleOpenPaygo}
            />
          )}
        </RolePortalChrome>
        {loginModalEl}
        {toastEl}
      </>
    );
  }

  // 3. STREET VENDOR & KIRANA HUB FIELD APP
  if (route === "vendor") {
    return (
      <>
        <RolePortalChrome
          activeRole="vendor"
          title="OJAVIN Pay & Swap"
          subtitle="Street Vendor ₹30 UPI Unlock & Kirana 0.3C Rack Management"
          badgeText="Mobile Field App"
          syncing={syncing}
          onSync={refreshAll}
          onBackHome={() => navigate("home")}
          onSwitchPortal={handleLaunchPortal}
        >
          <div className="space-y-6">
            {/* Kirana Hubs Nearby Strip */}
            {publicStats && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {publicStats.hubs.map((hub) => (
                  <div
                    key={hub.hub_id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                        <Store className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{hub.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {hub.area} • {hub.slots_occupied}/{hub.slots_total} packs
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tech text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 shrink-0">
                      {formatInr(hub.monthly_earnings_inr)}/mo
                    </span>
                  </div>
                ))}
              </div>
            )}

            <PaygoModule
              packs={packs}
              selectedBpanId={selectedBpanId}
              onSelectBpan={setSelectedBpanId}
              onUnlock={handleUnlock}
              onTamper={handleTamper}
              onCharge={handleCharge}
            />
          </div>
        </RolePortalChrome>
        {loginModalEl}
        {toastEl}
      </>
    );
  }

  // 4. PUBLIC BPAN QR PASSPORT EXPLORER
  if (route === "passport") {
    return (
      <>
        <RolePortalChrome
          activeRole="passport"
          title="BPAN Battery Aadhaar Explorer"
          subtitle="Public Safety Verification, QR Sticker Print & CPCB EPR Handover"
          badgeText="Public Registry"
          syncing={syncing}
          onSync={refreshAll}
          onBackHome={() => navigate("home")}
          onSwitchPortal={handleLaunchPortal}
        >
          <PassportModule
            packs={packs}
            selectedBpanId={selectedBpanId}
            onSelectBpan={setSelectedBpanId}
            onFetchDetail={api.getPackDetail}
            onRetireEpr={handleRetireEpr}
          />
        </RolePortalChrome>
        {loginModalEl}
        {toastEl}
      </>
    );
  }

  // 5. ADMIN COMMAND CENTRE (PASSWORD PROTECTED)
  const activeMeta = ADMIN_NAV_ITEMS.find((n) => n.id === adminTab) || ADMIN_NAV_ITEMS[0];

  if (!adminAuthenticated) {
    return (
      <div className="min-h-screen bg-[#071912] flex items-center justify-center p-4">
        <div className="text-center space-y-4 text-white max-w-sm">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center mx-auto text-emerald-300">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold">Admin Command Centre Locked</h1>
          <p className="text-xs text-emerald-100/75">
            Enter your admin credentials to access live Fleet Telemetry, Kirana Hubs, and Revenue Ledger.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => navigate("home")}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
            >
              Back to Main Web
            </button>
            <button
              onClick={() => setLoginModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-[#051B12] text-xs font-bold cursor-pointer"
            >
              Enter Password
            </button>
          </div>
        </div>
        {loginModalEl}
        {toastEl}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F3F6F4] text-[#0F1E19]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Dark Executive Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-[#081A14] text-white flex flex-col justify-between border-r border-emerald-950 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-sm text-[#062016]">
                <BatteryCharging className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-lg font-extrabold tracking-tight text-white">OJAVIN</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    ADMIN
                  </span>
                </div>
                <p className="text-[10px] font-medium tracking-wider uppercase text-emerald-200/70">
                  Command Centre
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-emerald-200/70 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3.5 space-y-1.5">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setAdminTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isActive
                      ? "bg-emerald-500/20 text-white border border-emerald-400/30 shadow-xs"
                      : "text-emerald-100/70 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-emerald-400" : "text-emerald-200/60"}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{item.label}</p>
                    <p className="text-[10px] text-emerald-200/55 truncate">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin Actions */}
        <div className="p-4 border-t border-white/10 space-y-2.5">
          <button
            onClick={() => navigate("home")}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 py-2 px-3 text-xs font-semibold text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Main Website
          </button>
          <button
            onClick={handleAdminLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 py-2 px-3 text-xs font-semibold text-rose-200 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock &amp; Sign Out
          </button>
        </div>
      </aside>

      {/* Admin Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900 truncate">{activeMeta.label}</h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">{activeMeta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleBpanJump} className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Jump to BPAN ID or cart..."
                className="w-56 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </form>

            <button
              onClick={() => refreshAll()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition cursor-pointer"
              title="Sync with FastAPI backend"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-emerald-600" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {loadingAdmin || !overview || !ledger ? (
            <div className="rounded-2xl bg-white p-14 text-center border border-slate-200/80 space-y-2">
              <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-800">Unlocking Admin Command Centre...</p>
            </div>
          ) : (
            <>
              {adminTab === "overview" && (
                <CommandCenter
                  overview={overview}
                  packs={packs}
                  onInspectPassport={handleOpenPassport}
                  onOpenPaygo={handleOpenPaygo}
                  onOpenDiagnostics={() => setAdminTab("diagnostics")}
                />
              )}
              {adminTab === "ledger" && <LedgerModule ledger={ledger} />}
              {adminTab === "diagnostics" && (
                <PulseDiagModule
                  presets={presets}
                  onRunDiagnostic={handleRunDiagnostic}
                  onOpenPassport={handleOpenPassport}
                  onOpenPaygo={handleOpenPaygo}
                />
              )}
              {adminTab === "passport" && (
                <PassportModule
                  packs={packs}
                  selectedBpanId={selectedBpanId}
                  onSelectBpan={setSelectedBpanId}
                  onFetchDetail={api.getPackDetail}
                  onRetireEpr={handleRetireEpr}
                />
              )}
              {adminTab === "paygo" && (
                <PaygoModule
                  packs={packs}
                  selectedBpanId={selectedBpanId}
                  onSelectBpan={setSelectedBpanId}
                  onUnlock={handleUnlock}
                  onTamper={handleTamper}
                  onCharge={handleCharge}
                />
              )}
            </>
          )}
        </main>
      </div>
      {loginModalEl}
      {toastEl}
    </div>
  );
}

export default App;

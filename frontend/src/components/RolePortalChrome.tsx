import type { ReactNode } from "react";
import { ArrowLeft, BatteryCharging, Lock, QrCode, RefreshCw, Smartphone, Wrench } from "lucide-react";
import type { PortalTarget } from "./MainWebsite";

interface RolePortalChromeProps {
  activeRole: "workshop" | "vendor" | "passport";
  title: string;
  subtitle: string;
  badgeText: string;
  syncing: boolean;
  onSync: () => void;
  onBackHome: () => void;
  onSwitchPortal: (target: PortalTarget) => void;
  children: ReactNode;
}

const ROLE_TABS: { id: "workshop" | "vendor" | "passport"; label: string; shortLabel: string; icon: typeof Wrench }[] = [
  { id: "workshop", label: "Workshop App", shortLabel: "Workshop", icon: Wrench },
  { id: "vendor", label: "Vendor & Kirana", shortLabel: "Vendor ₹30", icon: Smartphone },
  { id: "passport", label: "BPAN Explorer", shortLabel: "BPAN QR", icon: QrCode },
];

export function RolePortalChrome({
  activeRole,
  title,
  subtitle,
  badgeText,
  syncing,
  onSync,
  onBackHome,
  onSwitchPortal,
  children,
}: RolePortalChromeProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F4] text-[#0F1E19] pb-16 sm:pb-0">
      {/* Corporate Role Top Bar */}
      <header className="sticky top-0 z-30 bg-[#081A14] text-white border-b border-emerald-950 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:text-white transition cursor-pointer shrink-0"
              title="Back to Ojavin Main Website"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Main Web</span>
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-[#051B12] shrink-0">
                <BatteryCharging className="w-4 h-4 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-extrabold tracking-tight truncate">{title}</span>
                  <span className="hidden md:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                    {badgeText}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-100/65 truncate hidden sm:block">{subtitle}</p>
              </div>
            </div>
          </div>

          {/* Desktop Quick Portal Switcher */}
          <div className="hidden md:flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
            {ROLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeRole === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSwitchPortal(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active ? "bg-emerald-500 text-[#062016]" : "text-emerald-100/75 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onSync}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
              title="Sync live backend data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-emerald-300" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              onClick={() => onSwitchPortal("admin")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">{children}</main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#081A14]/95 backdrop-blur-md border-t border-white/10 px-2 py-1.5 grid grid-cols-4 gap-1 text-white">
        {ROLE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeRole === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSwitchPortal(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold transition ${
                active ? "bg-emerald-500/20 text-emerald-300" : "text-emerald-100/65"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              {tab.shortLabel}
            </button>
          );
        })}
        <button
          onClick={() => onSwitchPortal("admin")}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold text-amber-300"
        >
          <Lock className="w-4 h-4 mb-0.5" />
          Admin
        </button>
      </nav>
    </div>
  );
}

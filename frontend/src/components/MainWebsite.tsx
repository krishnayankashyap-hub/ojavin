import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Cpu,
  Flame,
  Lock,
  Menu,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from "lucide-react";
import type { PublicStatsResponse } from "../types";
import { formatInr } from "./StatusBadge";

export type PortalTarget = "workshop" | "vendor" | "passport" | "admin";

interface MainWebsiteProps {
  stats: PublicStatsResponse | null;
  adminAuthenticated: boolean;
  onLaunchPortal: (target: PortalTarget) => void;
}

const ROTATING_WORDS = ["Sustainable", "Safe", "Smart", "Affordable"];

const VALUE_PILLS = [
  {
    title: "Safe & Reliable",
    desc: "LFP-first intake + 4-wire Kelvin cell delta & thermal screening blocks fire hazards.",
  },
  {
    title: "Low Cost Street Power",
    desc: "₹30/day clean power replaces ₹100–₹150/evening smoky petrol & diesel generators.",
  },
  {
    title: "Maximizing Battery Value",
    desc: "Asset-light OS turns 75% retired e-rickshaw packs into 4–6 extra earning years.",
  },
  {
    title: "Energy Self-Sufficiency",
    desc: "21-char BPAN Passport + daytime Kirana 0.3C racks scale without factory CapEx.",
  },
];

const STORY_STEPS = [
  {
    num: "01",
    title: "Raju’s Pack Retires",
    tag: "70–80% SoH",
    image: "/art/stage-01-erickshaw.jpg",
    imageAlt: "Mechanic removing a retired lithium pack from an Indian electric e-rickshaw",
    sceneLabel: "STAGE 01 • E-RICKSHAW BATTERY INTAKE",
    summary:
      "After 2–3 years on Indian roads, lithium packs drop to ~75% health—too weak for flyovers, ideal for 4–6 years of lighting.",
  },
  {
    num: "02",
    title: "3-Min Pulse Check",
    tag: "Workshop Intake",
    image: "/art/stage-02-pulsediag.jpg",
    imageAlt: "Workshop Pulse-Diag tester clamped to prismatic LFP cells beside voltage recovery waveform",
    sceneLabel: "STAGE 02 • 4-WIRE KELVIN PULSE-DIAG",
    summary:
      "Mechanics connect our ESP32-S3 + 16-bit ADS1115 tester to measure DCIR & thermal rise, quarantining unsafe cells.",
  },
  {
    num: "03",
    title: "21-Char BPAN QR",
    tag: "SHA-256 Sealed",
    image: "/art/exploded-cutaway.jpg",
    imageAlt: "Ojavin second-life LFP pack assembly with Smart BMS and 21-character BPAN QR badge",
    sceneLabel: "STAGE 03 • BPAN CERTIFICATION & SMART BMS",
    summary:
      "Healthy LFP cells go into an IP65 portable box stamped with a MoRTH-aligned QR Aadhaar logging SoH and origin.",
  },
  {
    num: "04",
    title: "Kirana 0.3C Rack",
    tag: "₹6/Swap Hub",
    image: "/art/stage-04-kirana.jpg",
    imageAlt: "Indian neighborhood kirana shop counter with 10-slot daytime battery charging rack",
    sceneLabel: "STAGE 04 • DAYTIME KIRANA CHARGING HUB",
    summary:
      "Boxes charge cool during daytime hours inside a nearby kirana shop—street vendors need zero home electricity.",
  },
  {
    num: "05",
    title: "Ramesh ₹30 UPI",
    tag: "Offline BLE 5.0",
    image: "/art/street-cart-drawing.jpg",
    imageAlt: "Ramesh's evening momo and tea cart glowing cleanly with an Ojavin battery box",
    sceneLabel: "STAGE 05 • ₹30/DAY CLEAN CART POWER",
    summary:
      "At 5 PM, Ramesh scans the QR, pays ₹30 on UPI, and pushes an HMAC OpenPAYGO token via Bluetooth for 24h power.",
  },
];

const CUTAWAY_HOTSPOTS = [
  {
    id: 1,
    label: "IP65 Rugged Enclosure & Tamper BPAN",
    spec: "UL94 V-0 Shell • 21-Char QR • Tamper Micro-Switch",
    detail:
      "Monsoon-ready sealed polycarbonate casing with an internal pry-detection switch. Opening the box trips the Smart BMS and locks power output immediately.",
  },
  {
    id: 2,
    label: "ESP32-C3 OpenPAYGO + Smart BMS",
    spec: "Zero-SIM BLE 5.0 • HMAC-SHA256 • 55°C Thermal Cutoff",
    detail:
      "Replaces costly ₹60/month IoT SIM cards with offline 9-digit OpenPAYGO tokens relayed over Bluetooth from any phone, paired with hardware RTC auto-lock.",
  },
  {
    id: 3,
    label: "Graded Second-Life LFP Cell Modules",
    spec: "1.2 kWh Stationary • 4-Wire Kelvin DCIR Certified",
    detail:
      "Only balanced LFP modules passing strict internal resistance (<48 mΩ) and cell-delta checks are re-packed, delivering 4–6 years of reliable street power.",
  },
  {
    id: 4,
    label: "Copper Busbars & IP65 Base Tray",
    spec: "Welded Cu Links • Silicone Perimeter Gasket • Dual NTC",
    detail:
      "High-conductivity copper interconnects inside a reinforced bottom tray with dual 55°C NTC thermistors and compressed silicone gasket sealing.",
  },
];

interface CadCalloutBadgeProps {
  id: number;
  title: string;
  subtitle: string;
  activeHotspot: number;
  onSelect: (id: number) => void;
  className: string;
}

/** Uniform clickable engineering CAD part callout badge attached to leader lines. */
function CadCalloutBadge({ id, title, subtitle, activeHotspot, onSelect, className }: CadCalloutBadgeProps) {
  const isActive = activeHotspot === id;
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className={`pointer-events-auto absolute z-30 text-left rounded-lg sm:rounded-xl px-1.5 sm:px-2.5 py-1 sm:py-1.5 border shadow-md transition-all cursor-pointer max-w-[90px] sm:max-w-[172px] ${
        isActive
          ? "bg-[#132528] text-white border-[#BDFF69] ring-2 ring-[#BDFF69]/40"
          : "bg-white/95 text-[#132528] border-[#132528]/25 hover:border-[#132528]"
      } ${className}`}
    >
      <div className="flex items-center gap-1 font-mono-tech text-[8px] sm:text-[10px] font-bold leading-none">
        <span
          className={`inline-flex items-center justify-center w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full shrink-0 ${
            isActive ? "bg-[#BDFF69] text-[#132528]" : "bg-[#132528] text-white"
          }`}
        >
          {id}
        </span>
        <span className="truncate">{title}</span>
      </div>
      <p
        className={`text-[7.5px] sm:text-[9.5px] leading-tight mt-0.5 truncate ${
          isActive ? "text-[#DBE1D2]/85" : "text-[#4A5754]"
        }`}
      >
        {subtitle}
      </p>
    </button>
  );
}

function DualArrowBadge({
  bgClass = "bg-[#BDFF69]",
  textClass = "text-[#132528]",
}: {
  bgClass?: string;
  textClass?: string;
}) {
  return (
    <span className={`w-7 h-7 rounded-full ${bgClass} ${textClass} shrink-0 voltpile-arrow-track`}>
      <span className="arrow-pair">
        <span className="w-7 h-7 flex items-center justify-center shrink-0">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
        <span className="w-7 h-7 flex items-center justify-center shrink-0">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </span>
    </span>
  );
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function MainWebsite({ stats, adminAuthenticated, onLaunchPortal }: MainWebsiteProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);
  const [prevWordIndex, setPrevWordIndex] = useState<number | null>(null);
  const [wordWidth, setWordWidth] = useState<number | undefined>(undefined);
  const wordMeasureRef = useRef<HTMLSpanElement | null>(null);

  const [activeHotspot, setActiveHotspot] = useState<number>(2);
  const [activeStory, setActiveStory] = useState<number>(0);

  // Nav pill visibility (updated only on crossing Hero boundary via IntersectionObserver — zero scroll churn)
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  // Direct DOM refs for 60/120fps butter-smooth GPU scroll choreography (0 React re-renders per frame)
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const venetianSectionRef = useRef<HTMLElement | null>(null);
  const slatRefs = useRef<(HTMLDivElement | null)[]>([]);
  const venetianTextRef = useRef<HTMLDivElement | null>(null);

  const storySectionRef = useRef<HTMLElement | null>(null);
  const storyParallaxRef = useRef<HTMLDivElement | null>(null);

  const hardwareSectionRef = useRef<HTMLElement | null>(null);
  const lidLayerRef = useRef<HTMLDivElement | null>(null);
  const pcbLayerRef = useRef<HTMLDivElement | null>(null);
  const cellsLayerRef = useRef<HTMLDivElement | null>(null);
  const railsRef = useRef<HTMLDivElement | null>(null);
  const lidCalloutRef = useRef<HTMLDivElement | null>(null);
  const pcbCalloutRef = useRef<HTMLDivElement | null>(null);
  const cellsCalloutRef = useRef<HTMLDivElement | null>(null);
  const hwStatusRef = useRef<HTMLSpanElement | null>(null);
  const hwScrubInputRef = useRef<HTMLInputElement | null>(null);

  const footerRef = useRef<HTMLElement | null>(null);
  const footerContentRef = useRef<HTMLDivElement | null>(null);

  // Inertial smoothing state + seamless manual scrubber override
  const dampedHwRef = useRef(0);
  const dampedVenetianRef = useRef(0);
  const manualHwOverrideRef = useRef<number | null>(null);
  const manualScrollAnchorRef = useRef(0);
  const kickAnimRef = useRef<(() => void) | null>(null);

  // 1. Nunam-exact rotating first word cycle (~2.15s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setWordIndex((curr) => {
        setPrevWordIndex(curr);
        return (curr + 1) % ROTATING_WORDS.length;
      });
    }, 2150);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (wordMeasureRef.current) {
      setWordWidth(wordMeasureRef.current.offsetWidth);
    }
  }, [wordIndex]);

  // 2. Scroll-triggered card reveal + Hero sticky-nav boundary via IntersectionObserver
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal-card").forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const els = Array.from(document.querySelectorAll(".reveal-card"));
    const cardObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            cardObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => cardObserver.observe(el));

    let heroObserver: IntersectionObserver | null = null;
    if (heroSectionRef.current) {
      heroObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setScrolledPastHero(!entry.isIntersecting && window.scrollY > 180);
          }
        },
        { threshold: 0.15 }
      );
      heroObserver.observe(heroSectionRef.current);
    }

    return () => {
      cardObserver.disconnect();
      heroObserver?.disconnect();
    };
  }, []);

  // 3. Inertial GPU-composited scroll engine (idle-stops when settled -> zero jank)
  useEffect(() => {
    let rafId = 0;

    const applyHardwareTransforms = (rawHw: number) => {
      const eased = rawHw < 0.5 ? 2 * rawHw * rawHw : 1 - Math.pow(-2 * rawHw + 2, 2) / 2;
      const amp = window.innerWidth < 640 ? 0.54 : 1.0;

      // Sealed (0): lid sits cleanly atop lower cell tray (-28px vs +20px); Exploded (1): separated cleanly
      const lidY = lerp(-28, -124, eased) * amp;
      const lidScale = lerp(1.0, 0.94, eased);

      const pcbY = lerp(10, -4, eased) * amp;
      const pcbScale = lerp(0.76, 0.9, eased);
      const pcbOpacity = Math.max(0, Math.min(1, (eased - 0.14) / 0.36));

      const cellsY = lerp(20, 108, eased) * amp;
      const cellsScale = lerp(1.0, 0.94, eased);

      const railsOpacity = Math.max(0, Math.min(0.65, (eased - 0.16) / 0.42));
      const internalCalloutOpacity = Math.max(0, Math.min(1, (eased - 0.34) / 0.34));
      const lidCalloutOpacity = Math.max(0.32, Math.min(1, eased * 1.45));

      if (cellsLayerRef.current) {
        cellsLayerRef.current.style.transform = `translate3d(0, ${cellsY.toFixed(1)}px, 0) scale(${cellsScale.toFixed(3)})`;
      }
      if (pcbLayerRef.current) {
        pcbLayerRef.current.style.transform = `translate3d(0, ${pcbY.toFixed(1)}px, 0) scale(${pcbScale.toFixed(3)})`;
        pcbLayerRef.current.style.opacity = pcbOpacity.toFixed(3);
      }
      if (lidLayerRef.current) {
        lidLayerRef.current.style.transform = `translate3d(0, ${lidY.toFixed(1)}px, 0) scale(${lidScale.toFixed(3)})`;
      }
      if (railsRef.current) {
        railsRef.current.style.opacity = railsOpacity.toFixed(3);
      }
      if (lidCalloutRef.current) {
        lidCalloutRef.current.style.opacity = lidCalloutOpacity.toFixed(3);
      }
      if (pcbCalloutRef.current) {
        pcbCalloutRef.current.style.opacity = internalCalloutOpacity.toFixed(3);
      }
      if (cellsCalloutRef.current) {
        cellsCalloutRef.current.style.opacity = internalCalloutOpacity.toFixed(3);
      }
      if (hwScrubInputRef.current && document.activeElement !== hwScrubInputRef.current) {
        hwScrubInputRef.current.value = String(Math.round(rawHw * 100));
      }
      if (hwStatusRef.current) {
        hwStatusRef.current.textContent =
          eased < 0.16
            ? "SEALED PACK • SCROLL OR SCRUB TO DISASSEMBLE"
            : eased > 0.84
              ? "EXPLODED CAD • TAP ANY PART LABEL"
              : `DISASSEMBLING • ${Math.round(eased * 100)}%`;
      }
    };

    const tick = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;
      let needsAnotherFrame = false;

      if (manualHwOverrideRef.current !== null && Math.abs(window.scrollY - manualScrollAnchorRef.current) > 48) {
        manualHwOverrideRef.current = null;
      }

      // A. Venetian 10-slat reveal
      if (venetianSectionRef.current) {
        const rect = venetianSectionRef.current.getBoundingClientRect();
        const totalRunway = Math.max(1, rect.height - vh);
        const targetV = Math.min(1, Math.max(0, -rect.top / totalRunway));
        const currV = dampedVenetianRef.current;
        const nextV = Math.abs(targetV - currV) < 0.0015 ? targetV : currV + (targetV - currV) * 0.24;
        dampedVenetianRef.current = nextV;
        if (Math.abs(targetV - nextV) > 0.0015) needsAnotherFrame = true;

        slatRefs.current.forEach((slatEl, idx) => {
          if (!slatEl) return;
          const start = idx * 0.045;
          const local = Math.min(1, Math.max(0, (nextV - start) / 0.42));
          slatEl.style.transform = `scaleY(${(1 - local).toFixed(4)})`;
        });
        if (venetianTextRef.current) {
          const textOp = Math.max(0, 1 - nextV * 2.4);
          venetianTextRef.current.style.opacity = textOp.toFixed(3);
          venetianTextRef.current.style.transform = `translate3d(0, ${(nextV * -24).toFixed(1)}px, 0)`;
        }
      }

      // B. Circular story gentle GPU parallax
      if (storySectionRef.current && storyParallaxRef.current) {
        const rect = storySectionRef.current.getBoundingClientRect();
        const offset = Math.max(-20, Math.min(20, (rect.top - vh * 0.42) * -0.045));
        storyParallaxRef.current.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }

      // C. Hardware CAD Assemble / Disassemble
      if (hardwareSectionRef.current) {
        const rect = hardwareSectionRef.current.getBoundingClientRect();
        const runway = Math.max(1, rect.height - vh);
        const scrollTarget = Math.min(1, Math.max(0, (-rect.top + vh * 0.16) / (runway * 0.88 + vh * 0.16)));
        const targetHw = manualHwOverrideRef.current !== null ? manualHwOverrideRef.current : scrollTarget;
        const currHw = dampedHwRef.current;
        const nextHw = Math.abs(targetHw - currHw) < 0.0015 ? targetHw : currHw + (targetHw - currHw) * 0.2;
        dampedHwRef.current = nextHw;
        if (Math.abs(targetHw - nextHw) > 0.0015) needsAnotherFrame = true;
        applyHardwareTransforms(nextHw);
      }

      // D. Curtain footer subtle rise
      if (footerRef.current && footerContentRef.current) {
        const rect = footerRef.current.getBoundingClientRect();
        const visibleRatio = Math.min(1, Math.max(0, (vh - rect.top) / Math.max(200, rect.height)));
        const fy = (1 - visibleRatio) * -18;
        footerContentRef.current.style.transform = `translate3d(0, ${fy.toFixed(1)}px, 0)`;
      }

      if (needsAnotherFrame) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const kick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    kickAnimRef.current = kick;
    tick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick, { passive: true });
    return () => {
      kickAnimRef.current = null;
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  /** Allow clicking a CAD callout or slider to smoothly assemble/explode the pack. */
  const setManualHardwarePose = (value: number) => {
    manualHwOverrideRef.current = Math.max(0, Math.min(1, value));
    manualScrollAnchorRef.current = window.scrollY;
    kickAnimRef.current?.();
  };

  /** Selecting an internal CAD layer auto-explodes the enclosure if currently sealed. */
  const handleSelectHotspot = (id: number) => {
    setActiveHotspot(id);
    if (id > 1 && dampedHwRef.current < 0.72) {
      setManualHardwarePose(1);
    }
  };

  const currentHotspot = CUTAWAY_HOTSPOTS.find((h) => h.id === activeHotspot) ?? CUTAWAY_HOTSPOTS[1];
  const currentWord = ROTATING_WORDS[wordIndex];
  const previousWord = prevWordIndex !== null ? ROTATING_WORDS[prevWordIndex] : null;
  const currentStory = STORY_STEPS[activeStory];

  return (
    <div className="min-h-screen bg-white text-[#132528] overflow-x-clip">
      {/* =================================================================== */}
      {/* VOLTPILE FLOATING STICKY PILL NAV (Appears smoothly on scroll)      */}
      {/* =================================================================== */}
      <div
        className={`fixed top-3 sm:top-5 right-3 sm:right-8 z-50 flex items-center gap-2 transition-all duration-300 ${
          scrolledPastHero
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        <button
          onClick={() => setMobileNavOpen(true)}
          className="voltpile-menu-btn hidden sm:inline-flex items-center gap-3 px-5 py-3 rounded-full bg-[#132528]/90 backdrop-blur-md border border-[#DBE1D2]/30 text-white text-xs font-semibold shadow-lg cursor-pointer"
        >
          <span>Menu</span>
          <span className="flex flex-col gap-[3px]">
            <span className="menu-bar bar-1 w-5 h-[2px] bg-[#DBE1D2] rounded-full block" />
            <span className="menu-bar bar-2 w-5 h-[2px] bg-[#DBE1D2] rounded-full block" />
            <span className="menu-bar bar-3 w-5 h-[2px] bg-[#DBE1D2] rounded-full block" />
            <span className="menu-bar bar-4 w-5 h-[2px] bg-[#DBE1D2] rounded-full block" />
          </span>
        </button>

        <button
          onClick={() => onLaunchPortal("admin")}
          className="voltpile-cta inline-flex items-center gap-2 pl-4 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-[#132528] text-white border border-[#DBE1D2]/25 text-[11px] sm:text-xs font-bold shadow-xl cursor-pointer hover:bg-[#1b3539] transition"
        >
          <span>{adminAuthenticated ? "Command Centre" : "Admin Console"}</span>
          <DualArrowBadge />
        </button>
      </div>

      {/* Global Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 bg-[#132528]/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-sm bg-[#132528] text-white h-full p-6 sm:p-8 flex flex-col justify-between border-l border-[#DBE1D2]/15 animate-fade-up">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-white/10">
                <span className="font-nunam text-2xl font-extrabold lowercase tracking-tight text-white">ojavin</span>
                <button
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 rounded-full border border-white/20 text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close navigation drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-6 flex flex-col gap-3 text-lg font-nunam font-medium text-[#DBE1D2]">
                <a href="#top" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Home
                </a>
                <a href="#value" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Why Second Life
                </a>
                <a href="#problem-reveal" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Street Cart Impact
                </a>
                <a href="#story" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Circular Economy
                </a>
                <a href="#hardware" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Hardware Cutaway
                </a>
                <a href="#portals" onClick={() => setMobileNavOpen(false)} className="hover:text-[#BDFF69] transition">
                  Software Portals
                </a>
              </div>
            </div>

            <div className="space-y-2.5 pt-6 border-t border-white/10">
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  onLaunchPortal("workshop");
                }}
                className="w-full py-2.5 px-4 rounded-full bg-white/10 text-xs font-semibold text-white text-left cursor-pointer"
              >
                Pulse-Diag Pro (Workshop)
              </button>
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  onLaunchPortal("vendor");
                }}
                className="w-full py-2.5 px-4 rounded-full bg-white/10 text-xs font-semibold text-white text-left cursor-pointer"
              >
                Ojavin Pay &amp; Swap (Vendor ₹30)
              </button>
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  onLaunchPortal("admin");
                }}
                className="w-full py-3 px-4 rounded-full bg-[#BDFF69] text-xs font-bold text-[#132528] text-center cursor-pointer"
              >
                Admin Command Centre 🔒
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 1: FULL-SCREEN-ADAPTIVE NUNAM INSET HERO (1% edge margins)   */}
      {/* =================================================================== */}
      <section ref={heroSectionRef} id="top" className="bg-white pt-2.5 sm:pt-4 px-2.5 sm:px-5 lg:px-6">
        <div className="w-full relative rounded-[20px] overflow-hidden min-h-[380px] sm:min-h-[540px] lg:min-h-[76vh] lg:max-h-[820px] flex flex-col justify-between bg-[#0E1A18] shadow-[0_20px_60px_rgba(19,37,40,0.12)]">
          {/* Background Raw 35mm Documentary Photograph */}
          <img
            src="/art/hero-raw-street.jpg"
            alt="Authentic Indian evening street with solar rooftops, warmly lit street stalls, and e-rickshaw at twilight"
            className="absolute inset-0 w-full h-full object-cover object-center scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/55 to-black/75" />

          {/* Header Overlaid Inside Top Edge of Hero Card */}
          <header className="relative z-20 px-4 sm:px-10 lg:px-14 pt-4 sm:pt-7 flex items-center justify-between gap-4">
            <a
              href="#top"
              className="font-nunam text-[26px] sm:text-[34px] font-extrabold lowercase tracking-[-0.04em] text-white leading-none select-none"
            >
              ojavin
            </a>

            <nav className="hidden lg:flex items-center gap-7 font-nunam text-[15px] font-medium text-white">
              <a href="#top" className="nunam-nav-link nunam-nav-link-active py-1">
                Home
              </a>
              <a href="#value" className="nunam-nav-link py-1">
                Impact
              </a>
              <a href="#hardware" className="nunam-nav-link py-1">
                Technology
              </a>
              <button onClick={() => onLaunchPortal("workshop")} className="nunam-nav-link py-1 cursor-pointer">
                Workshop
              </button>
              <button onClick={() => onLaunchPortal("vendor")} className="nunam-nav-link py-1 cursor-pointer">
                Vendor App
              </button>
              <button onClick={() => onLaunchPortal("passport")} className="nunam-nav-link py-1 cursor-pointer">
                BPAN QR
              </button>
              <button
                onClick={() => onLaunchPortal("admin")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-xs font-bold text-white transition cursor-pointer"
              >
                <Lock className="w-3 h-3 text-[#BDFF69]" />
                {adminAuthenticated ? "Command Centre" : "Admin"}
              </button>
            </nav>

            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-semibold text-white cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
              Menu
            </button>
          </header>

          {/* Center Nunam-Exact Animated Rotating Headline */}
          <div className="relative z-10 px-4 sm:px-12 py-7 sm:py-16 text-center max-w-6xl mx-auto">
            <span
              ref={wordMeasureRef}
              aria-hidden="true"
              className="font-nunam font-extrabold text-[28px] sm:text-[52px] lg:text-[68px] leading-[1.2] invisible absolute pointer-events-none whitespace-nowrap"
            >
              {currentWord}
            </span>

            <h1 className="font-nunam font-light text-[28px] sm:text-[52px] lg:text-[68px] leading-[1.15] text-white tracking-[-0.015em]">
              <span
                className="inline-block relative align-bottom text-center"
                style={{
                  perspective: "300px",
                  width: wordWidth ? `${wordWidth + 6}px` : "auto",
                  transition: "width 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
                  height: "1.22em",
                }}
              >
                {previousWord && previousWord !== currentWord && (
                  <span
                    key={`exit-${prevWordIndex}-${wordIndex}`}
                    className="nunam-drop-exit font-extrabold text-white absolute inset-0 whitespace-nowrap"
                  >
                    {previousWord}
                  </span>
                )}
                <span
                  key={`enter-${wordIndex}`}
                  className="nunam-drop-enter font-extrabold text-white inline-block whitespace-nowrap"
                >
                  {currentWord}
                </span>
              </span>{" "}
              <span className="font-light text-white">batteries</span>
            </h1>

            <p className="font-nunam font-light text-sm sm:text-[26px] lg:text-[32px] leading-[1.3] text-white/95 mt-2.5 sm:mt-4 drop-shadow-[0_0_29px_rgba(0,0,0,0.4)]">
              Affordable &amp; Clean Second-Life Street Power Solutions
            </p>

            <div className="mt-5 sm:mt-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <a
                href="#portals"
                className="voltpile-cta inline-flex items-center gap-2.5 sm:gap-3 pl-4 sm:pl-6 pr-2 py-2 sm:py-2.5 rounded-full bg-white text-[#132528] text-[11px] sm:text-xs font-bold shadow-lg hover:bg-[#DBE1D2] transition"
              >
                <span>Open Role Portals</span>
                <DualArrowBadge />
              </a>
              <button
                onClick={() => onLaunchPortal("vendor")}
                className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-full border border-white/40 hover:bg-white/15 text-[11px] sm:text-xs font-semibold text-white transition cursor-pointer"
              >
                Try ₹30 Vendor App
              </button>
            </div>
          </div>

          {/* Subtle Bottom Pilot Bar Inside Hero Card */}
          <div className="relative z-10 px-4 sm:px-10 lg:px-14 pb-3.5 sm:pb-5 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono-tech text-white/75">
            <span>ASSAM PILOT • LFP-FIRST • 21-CHAR BPAN</span>
            <span className="text-[#BDFF69]">
              {stats ? `${stats.active_fleet_packs} Active Packs • ${stats.total_swaps} Swaps Live` : "System Live"}
            </span>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: NUNAM WHITE VALUE PROP (Compact 2-col on mobile)         */}
      {/* =================================================================== */}
      <section id="value" className="bg-white py-10 sm:py-20 lg:py-24">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-8 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-4 sm:space-y-6 reveal-card">
            <h2 className="font-nunam text-2xl sm:text-[38px] lg:text-[44px] font-semibold text-[#20552F] leading-[1.24]">
              Enabling low-cost, clean street power from retired EV batteries
            </h2>
            <p className="font-nunam text-sm sm:text-lg text-[#6A7370] leading-relaxed">
              Every retired 2W &amp; 3W lithium battery retains 70–80% health. Ojavin certifies it in 3 minutes and
              delivers silent ₹30/day electricity to roadside micro-enterprises.
            </p>
            <blockquote className="rounded-2xl bg-[#F4F9EC] border border-[#20552F]/20 border-l-4 border-l-[#20552F] px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_8px_24px_rgba(32,85,47,0.08)]">
              <p className="text-xs sm:text-[17px] font-semibold leading-relaxed text-[#132528]">
                <span className="ojavin-quote-mark">
                  &ldquo;Jis EV battery ko duniya &lsquo;dead kachra&rsquo; samajh ke phenk deti hai &mdash; Ojavin usi ko
                  3 minute mein test aur certify karke, ek street vendor ke liye ₹30/day ki clean roshni aur rozgaar
                  mein badal deta hai.&rdquo;
                </span>
              </p>
            </blockquote>
            <div className="pt-1">
              <button
                onClick={() => onLaunchPortal("workshop")}
                className="voltpile-cta inline-flex items-center gap-3 px-5 sm:px-6 py-2.5 sm:py-3 rounded-[6px] bg-black hover:bg-[#20552F] text-white font-nunam text-sm sm:text-base font-medium shadow-[0_10px_28px_rgba(0,0,0,0.14)] transition cursor-pointer"
              >
                <span>Know More &amp; Test Pack</span>
                <DualArrowBadge bgClass="bg-[#BDFF69]" textClass="text-black" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-2.5 sm:gap-5">
            {VALUE_PILLS.map((pill, idx) => (
              <div
                key={pill.title}
                style={{ transitionDelay: `${idx * 80}ms` }}
                className="reveal-card rounded-[16px] sm:rounded-[20px] bg-white p-3.5 sm:p-6 border border-slate-100 shadow-[0_12px_36px_rgba(19,37,40,0.07)] hover:-translate-y-1 transition-all"
              >
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-red-50 border border-red-200/80 text-red-600 flex items-center justify-center mb-2.5 sm:mb-4">
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.75]" />
                </div>
                <h3 className="font-nunam text-sm sm:text-lg font-bold text-black leading-snug">{pill.title}</h3>
                <p className="font-nunam text-[11px] sm:text-sm text-[#878787] mt-1 sm:mt-1.5 leading-snug sm:leading-relaxed">
                  {pill.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 3: VOLTPILE 10-SLAT VENETIAN-BLIND SCROLL REVEAL (CART ART) */}
      {/* =================================================================== */}
      <section ref={venetianSectionRef} id="problem-reveal" className="relative h-[112vh] sm:h-[155vh] bg-[#132528]">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#EFF1E8]">
          <div className="relative w-full h-full flex items-center justify-center px-4 sm:px-8 lg:px-14">
            <div className="w-full max-w-[1760px] grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center">
              <div className="lg:col-span-7">
                <img
                  src="/art/street-cart-drawing.jpg"
                  alt="Editorial drawing of Ramesh's street food cart powered silently by an Ojavin portable battery"
                  className="w-full h-auto max-h-[30vh] sm:max-h-[68vh] object-contain rounded-2xl shadow-lg border border-[#132528]/10 mx-auto"
                />
              </div>

              <div className="lg:col-span-5 space-y-3 sm:space-y-5">
                <span className="font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#20552F]">
                  Meet Ramesh • Street Vendor Reality
                </span>
                <h2 className="font-display text-xl sm:text-4xl font-bold text-[#132528] leading-tight">
                  Two bulbs, a fan, a UPI soundbox—zero diesel smoke.
                </h2>
                <p className="text-xs sm:text-base text-[#4A5754] leading-relaxed">
                  Roadside vendors spend <strong>₹100–₹150 every night</strong> on noisy petrol generators. With Ojavin,
                  Ramesh scans a box at a kirana shop and unlocks 24h silent power for <strong>₹30 via UPI</strong>.
                </p>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-xl sm:rounded-2xl bg-white p-3 sm:p-4 border border-slate-200">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase text-slate-500 flex items-center gap-1">
                      <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-600" /> Before
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold text-[#132528] mt-0.5 sm:mt-1">
                      ₹125/night
                    </p>
                    <p className="text-[10px] sm:text-xs text-slate-500">Fuel fumes &amp; noise</p>
                  </div>
                  <div className="rounded-xl sm:rounded-2xl bg-[#132528] text-white p-3 sm:p-4">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase text-[#BDFF69] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> With Ojavin
                    </p>
                    <p className="font-display text-base sm:text-xl font-bold mt-0.5 sm:mt-1">₹30/day</p>
                    <p className="text-[10px] sm:text-xs text-[#DBE1D2]/80">Saves ₹2,100–₹3,600/mo</p>
                  </div>
                </div>

                <button
                  onClick={() => onLaunchPortal("vendor")}
                  className="voltpile-cta inline-flex items-center gap-3 pl-4 sm:pl-5 pr-2 py-2 rounded-full bg-[#132528] hover:bg-[#20552F] text-white text-xs font-bold transition cursor-pointer"
                >
                  <span>Launch Vendor ₹30 App</span>
                  <DualArrowBadge />
                </button>
              </div>
            </div>
          </div>

          {/* 10 Voltpile Venetian-Blind Horizontal Slats (GPU-driven via DOM refs) */}
          <div className="absolute inset-0 pointer-events-none flex flex-col z-20">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  slatRefs.current[idx] = el;
                }}
                className="flex-1 w-full bg-[#132528] origin-top"
                style={{ willChange: "transform" }}
              />
            ))}
          </div>

          <div
            ref={venetianTextRef}
            className="absolute inset-0 z-30 pointer-events-none flex flex-col items-center justify-center px-6 text-center"
          >
            <span className="font-mono-tech text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#BDFF69] mb-3 sm:mb-4">
              128 GWh Waste Wave vs 81L+ Street Vendors
            </span>
            <h2 className="font-display text-2xl sm:text-5xl lg:text-6xl font-medium text-white max-w-4xl leading-[1.08]">
              Current battery disposal is wasteful. Street power is dirty.
            </h2>
            <p className="font-mono-tech text-[11px] sm:text-xs text-[#DBE1D2]/75 mt-5 animate-bounce">
              SCROLL TO OPEN &darr;
            </p>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 4: INTERACTIVE 5-STAGE CIRCULAR LOOP (Compact on mobile!)   */}
      {/* =================================================================== */}
      <section ref={storySectionRef} id="story" className="bg-white py-10 sm:py-20 lg:py-24">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-8 lg:px-14">
          <div className="rounded-[20px] bg-[#F4F5F7] p-4 sm:p-8 lg:p-10 space-y-5 sm:space-y-8 reveal-card">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-2 sm:gap-4">
              <div className="space-y-1 sm:space-y-2 max-w-2xl">
                <span className="font-nunam text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#20552F]">
                  Circular Economy Architecture • Meet Raju &amp; Das Kirana Hub
                </span>
                <h2 className="font-nunam text-xl sm:text-4xl font-bold text-black">
                  From Retired E-Rickshaw to Neighborhood Micro-Utility
                </h2>
              </div>
              <p className="font-nunam text-xs sm:text-sm text-[#878787] max-w-md">
                Click any stage below to follow a battery across its 5-step second-life journey.
              </p>
            </div>

            {/* Dynamic 5-Stage Visual Scene Viewer */}
            <div
              ref={storyParallaxRef}
              className={`relative overflow-hidden rounded-2xl border border-slate-200/70 aspect-[16/9] max-h-[240px] sm:max-h-[450px] w-full mx-auto transition-colors duration-500 ${
                activeStory === 2
                  ? "bg-[#DBE1D2]"
                  : activeStory === 4
                    ? "bg-[#EFF1E8]"
                    : "bg-[#F4F5F7]"
              }`}
              style={{ willChange: "transform" }}
            >
              {STORY_STEPS.map((st, idx) => {
                const isCurrent = idx === activeStory;
                return (
                  <img
                    key={st.num}
                    src={st.image}
                    alt={st.imageAlt}
                    className={`absolute inset-0 w-full h-full object-contain p-2 sm:p-4 transition-all duration-500 ease-out ${
                      isCurrent ? "opacity-100 scale-100" : "opacity-0 scale-[1.03] pointer-events-none"
                    }`}
                  />
                );
              })}
              <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-10 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#132528]/90 backdrop-blur-xs text-[#BDFF69] font-mono-tech text-[9px] sm:text-[11px] font-semibold shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BDFF69]" />
                {currentStory.sceneLabel}
              </div>
            </div>

            {/* Mobile Compact 5-Pill Selector + Single Card (Saves ~450px scroll on phone!) */}
            <div className="sm:hidden space-y-2.5">
              <div className="grid grid-cols-5 gap-1.5">
                {STORY_STEPS.map((st, idx) => {
                  const active = idx === activeStory;
                  return (
                    <button
                      key={st.num}
                      onClick={() => setActiveStory(idx)}
                      className={`py-2 rounded-xl font-mono-tech text-xs font-bold transition cursor-pointer focus:outline-none ${
                        active
                          ? "bg-[#132528] text-[#BDFF69] shadow-xs"
                          : "bg-white text-[#132528] border border-slate-200"
                      }`}
                    >
                      {st.num}
                    </button>
                  );
                })}
              </div>
              <div className="rounded-2xl bg-[#132528] text-white p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-nunam text-sm font-bold">{currentStory.title}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-[#BDFF69]">
                    {currentStory.tag}
                  </span>
                </div>
                <p className="text-xs text-[#DBE1D2]/85 leading-relaxed">{currentStory.summary}</p>
              </div>
            </div>

            {/* Desktop/Tablet Full 5-Step Grid */}
            <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {STORY_STEPS.map((st, idx) => {
                const active = idx === activeStory;
                return (
                  <button
                    key={st.num}
                    onClick={() => setActiveStory(idx)}
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#20552F] ${
                      active
                        ? "bg-[#132528] text-white border-[#132528] shadow-md -translate-y-0.5"
                        : "bg-white hover:bg-[#EFF1E8] text-[#132528] border-slate-200/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-tech text-xs font-bold ${
                          active ? "text-[#BDFF69]" : "text-[#20552F]"
                        }`}
                      >
                        {st.num}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          active ? "bg-white/15 text-[#DBE1D2]" : "bg-[#F4F5F7] text-[#5E6B68]"
                        }`}
                      >
                        {st.tag}
                      </span>
                    </div>
                    <h3 className="font-nunam text-sm font-bold mt-2 leading-snug">{st.title}</h3>
                    <p className={`text-xs mt-1.5 leading-relaxed ${active ? "text-[#DBE1D2]/85" : "text-[#6B7673]"}`}>
                      {st.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 5: VOLTPILE MARQUEE + SCROLL ASSEMBLE / DISASSEMBLE CUTAWAY */}
      {/* =================================================================== */}
      <div className="border-y border-[#132528]/15 bg-[#DBE1D2] py-3 sm:py-4 overflow-hidden">
        <div className="animate-marquee-slow gap-10 items-center font-display text-xl sm:text-4xl font-semibold text-[#132528]/80 lowercase">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span>the ojavin difference</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#20552F]" />
              <span>lfp-first safety</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#20552F]" />
            </span>
          ))}
        </div>
      </div>

      <section
        ref={hardwareSectionRef}
        id="hardware"
        className="relative h-[165vh] lg:h-[195vh] bg-[#DBE1D2]"
      >
        <div className="sticky top-0 h-screen flex items-center py-4 sm:py-10 overflow-hidden">
          <div className="w-full max-w-[1760px] mx-auto px-3 sm:px-8 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-6 lg:gap-10 items-center">
            {/* Left: Interactive 3-Layer Scroll & Scrubber CAD Disassembly Stage */}
            <div className="lg:col-span-7 flex flex-col items-center gap-2.5 sm:gap-3">
              <div className="relative w-full max-w-[650px] h-[295px] sm:h-[510px] rounded-[20px] sm:rounded-[26px] bg-gradient-to-b from-[#DFE5D7] to-[#D2DAC7] border border-[#132528]/15 flex items-center justify-center overflow-hidden shadow-inner">
                {/* Assembly Status Badge */}
                <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-40 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-[#132528]/90 text-[#BDFF69] font-mono-tech text-[9px] sm:text-[11px] font-semibold shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#BDFF69]" />
                  <span ref={hwStatusRef}>SEALED PACK • SCROLL OR SCRUB TO DISASSEMBLE</span>
                </div>

                {/* Vertical Dashed CAD Axis Guide Rails */}
                <div
                  ref={railsRef}
                  className="absolute inset-y-10 sm:inset-y-14 left-1/2 -translate-x-1/2 w-[42%] sm:w-[44%] pointer-events-none flex justify-between"
                  style={{ opacity: 0, willChange: "opacity" }}
                >
                  <div className="border-l border-dashed border-[#132528]/35 h-full" />
                  <div className="border-r border-dashed border-[#132528]/35 h-full" />
                </div>

                {/* Layer 3 (Bottom): LFP Cell Tray + Copper Busbars (Pins & Leader Callouts 3 & 4) */}
                <div
                  ref={cellsLayerRef}
                  className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none"
                  style={{ willChange: "transform" }}
                >
                  <div className="relative w-[42%] sm:w-[48%] flex items-center justify-center">
                    {/* Subtle ground shadow without heavy CSS filter repaint */}
                    <div className="absolute -bottom-2 w-[86%] h-5 rounded-full bg-[#132528]/20 blur-md pointer-events-none" />
                    <img
                      src="/art/cutaway-cells.png"
                      width={969}
                      height={820}
                      decoding="sync"
                      alt="Graded second-life LFP prismatic cells inside lower enclosure tray"
                      className="w-full h-auto relative z-10 select-none"
                    />

                    {/* CAD Leader Lines + Interactive Part Callouts 3 & 4 */}
                    <div ref={cellsCalloutRef} className="absolute inset-0 z-20" style={{ opacity: 0, willChange: "opacity" }}>
                      <svg
                        viewBox="0 0 100 84"
                        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                      >
                        {/* 03: Left LFP Cell Array */}
                        <polyline
                          points="34,42 -1,26 -9,26"
                          fill="none"
                          stroke="#132528"
                          strokeWidth="1.2"
                          strokeDasharray="2.5 2"
                        />
                        <circle cx="34" cy="42" r="2.6" fill="#BDFF69" stroke="#132528" strokeWidth="1.2" />
                        {/* 04: Right Copper Busbars & Tray */}
                        <polyline
                          points="68,54 101,40 109,40"
                          fill="none"
                          stroke="#132528"
                          strokeWidth="1.2"
                          strokeDasharray="2.5 2"
                        />
                        <circle cx="68" cy="54" r="2.6" fill="#BDFF69" stroke="#132528" strokeWidth="1.2" />
                      </svg>

                      <CadCalloutBadge
                        id={3}
                        title="LFP Cells"
                        subtitle="<48mΩ • 1.2kWh"
                        activeHotspot={activeHotspot}
                        onSelect={handleSelectHotspot}
                        className="right-[104%] sm:right-[116%] top-[14%]"
                      />
                      <CadCalloutBadge
                        id={4}
                        title="Cu Busbars"
                        subtitle="Gasket + 55°C NTC"
                        activeHotspot={activeHotspot}
                        onSelect={handleSelectHotspot}
                        className="left-[104%] sm:left-[116%] top-[32%]"
                      />
                    </div>
                  </div>
                </div>

                {/* Layer 2 (Middle): Smart BMS + ESP32-C3 PCB (Pin & Leader Callout 2) */}
                <div
                  ref={pcbLayerRef}
                  className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
                  style={{ opacity: 0, willChange: "transform, opacity" }}
                >
                  <div className="relative w-[38%] sm:w-[42%] flex items-center justify-center">
                    <img
                      src="/art/cutaway-pcb.png"
                      width={934}
                      height={761}
                      decoding="sync"
                      alt="Smart BMS and ESP32-C3 OpenPAYGO circuit board"
                      className="w-full h-auto relative z-10 select-none"
                    />
                    <div ref={pcbCalloutRef} className="absolute inset-0 z-20" style={{ opacity: 0, willChange: "opacity" }}>
                      <svg
                        viewBox="0 0 100 81"
                        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                      >
                        <polyline
                          points="64,38 104,24 122,24"
                          fill="none"
                          stroke="#20552F"
                          strokeWidth="1.35"
                          strokeDasharray="2.5 2"
                        />
                        <circle cx="64" cy="38" r="2.8" fill="#BDFF69" stroke="#132528" strokeWidth="1.3" />
                      </svg>

                      <CadCalloutBadge
                        id={2}
                        title="ESP32-C3"
                        subtitle="BLE 5.0 OpenPAYGO"
                        activeHotspot={activeHotspot}
                        onSelect={handleSelectHotspot}
                        className="left-[116%] sm:left-[118%] top-[10%]"
                      />
                    </div>
                  </div>
                </div>

                {/* Layer 1 (Top): IP65 Top Lid + QR Badge (Pin & Leader Callout 1) */}
                <div
                  ref={lidLayerRef}
                  className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
                  style={{ willChange: "transform" }}
                >
                  <div className="relative w-[40%] sm:w-[46%] flex items-center justify-center">
                    <img
                      src="/art/cutaway-lid.png"
                      width={869}
                      height={542}
                      decoding="sync"
                      alt="IP65 ruggedized battery enclosure lid with QR passport badge"
                      className="w-full h-auto relative z-10 select-none"
                    />
                    <div ref={lidCalloutRef} className="absolute inset-0 z-20" style={{ opacity: 0.35, willChange: "opacity" }}>
                      <svg
                        viewBox="0 0 100 62"
                        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                      >
                        <polyline
                          points="30,31 -2,21 -12,21"
                          fill="none"
                          stroke="#132528"
                          strokeWidth="1.25"
                          strokeDasharray="2.5 2"
                        />
                        <circle cx="30" cy="31" r="2.7" fill="#BDFF69" stroke="#132528" strokeWidth="1.25" />
                      </svg>

                      <CadCalloutBadge
                        id={1}
                        title="IP65 Lid"
                        subtitle="21-Char BPAN QR Seal"
                        activeHotspot={activeHotspot}
                        onSelect={handleSelectHotspot}
                        className="right-[106%] sm:right-[116%] top-[16%]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Assemble <-> Explode Scrubber Bar (Works on Mobile & Desktop anytime) */}
              <div className="w-full max-w-[650px] rounded-full bg-white/80 border border-[#132528]/15 px-3 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3 shadow-xs">
                <button
                  type="button"
                  onClick={() => setManualHardwarePose(0)}
                  className="px-2.5 py-1 rounded-full bg-[#EFF1E8] hover:bg-[#132528] hover:text-white text-[#132528] font-mono-tech text-[10px] sm:text-[11px] font-bold transition cursor-pointer shrink-0"
                >
                  Assemble
                </button>
                <input
                  ref={hwScrubInputRef}
                  type="range"
                  min={0}
                  max={100}
                  defaultValue={0}
                  onInput={(e) => setManualHardwarePose(Number(e.currentTarget.value) / 100)}
                  aria-label="Scrub battery box assembly and disassembly"
                  className="ojavin-hw-slider flex-1 min-w-[80px]"
                />
                <button
                  type="button"
                  onClick={() => setManualHardwarePose(1)}
                  className="px-2.5 py-1 rounded-full bg-[#132528] hover:bg-[#20552F] text-[#BDFF69] font-mono-tech text-[10px] sm:text-[11px] font-bold transition cursor-pointer shrink-0"
                >
                  Explode
                </button>
              </div>
            </div>

            {/* Right: Dynamic Technical Layer Card */}
            <div className="lg:col-span-5 space-y-2.5 sm:space-y-5">
              <div className="space-y-1 sm:space-y-2">
                <span className="font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#20552F]">
                  Scroll or Drag Slider • Tap Callouts 1–4
                </span>
                <h2 className="font-display text-lg sm:text-3xl lg:text-4xl font-bold text-[#132528] leading-tight">
                  Engineered for Safety, Zero SIM Cost &amp; Theft Prevention
                </h2>
              </div>

              <div className="rounded-[16px] sm:rounded-[20px] bg-[#132528] text-white p-3.5 sm:p-6 space-y-1.5 sm:space-y-2.5 shadow-lg transition-all">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[10px] sm:text-xs font-bold text-[#BDFF69]">
                    PART 0{currentHotspot.id}
                  </span>
                  <Cpu className="w-4 h-4 text-[#BDFF69]" />
                </div>
                <h3 className="font-display text-sm sm:text-xl font-bold text-white">{currentHotspot.label}</h3>
                <p className="font-mono-tech text-[10px] sm:text-[11px] text-[#DBE1D2]/75">{currentHotspot.spec}</p>
                <p className="text-[11px] sm:text-sm text-[#DBE1D2]/90 leading-snug sm:leading-relaxed line-clamp-3 sm:line-clamp-none">
                  {currentHotspot.detail}
                </p>
              </div>

              <div className="hidden sm:flex flex-wrap gap-2">
                {CUTAWAY_HOTSPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => handleSelectHotspot(spot.id)}
                    className={`px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-full text-[10px] sm:text-xs font-semibold transition cursor-pointer ${
                      spot.id === activeHotspot
                        ? "bg-[#132528] text-[#BDFF69]"
                        : "bg-white/80 hover:bg-white text-[#132528]"
                    }`}
                  >
                    {spot.id}. {spot.label.split(" ")[0]} {spot.label.split(" ")[1]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 6: NUNAM BENTO CARDS — 4 PORTALS (2-col compact on mobile!) */}
      {/* =================================================================== */}
      <section id="portals" className="bg-white py-10 sm:py-20 lg:py-24">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-8 lg:px-14 space-y-6 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2 sm:gap-4 reveal-card">
            <div className="space-y-1 sm:space-y-2 max-w-xl">
              <span className="font-nunam text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#20552F]">
                Live Role-Based Software Portals
              </span>
              <h2 className="font-nunam text-2xl sm:text-5xl font-bold text-black leading-tight">
                Different software for every stakeholder.
              </h2>
            </div>
            <p className="font-nunam text-xs sm:text-sm text-[#878787] max-w-md">
              Launch any role-specific application below—each connected live to FastAPI &amp; our BPAN SQLite core.
            </p>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5">
            {/* 1. Workshop */}
            <div className="reveal-card rounded-[16px] sm:rounded-[20px] bg-[#F4F5F7] p-3.5 sm:p-7 flex flex-col justify-between hover:bg-[#EFF1E8] transition">
              <div>
                <div className="flex items-center justify-between mb-3 sm:mb-5">
                  <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white text-[#132528] flex items-center justify-center shadow-xs">
                    <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="font-mono-tech text-[10px] sm:text-[11px] font-semibold text-[#20552F]">
                    /workshop
                  </span>
                </div>
                <h3 className="font-nunam text-sm sm:text-xl font-bold text-black">Pulse-Diag Pro</h3>
                <p className="text-[11px] sm:text-xs font-semibold text-[#20552F] mt-0.5">For EV Mechanics</p>
                <p className="hidden sm:block font-nunam text-sm text-[#6B7673] leading-relaxed mt-3">
                  Run 4-wire Kelvin DCIR tests, inspect 8-cell string balance, quarantine unsafe packs, and mint 21-char
                  BPAN QR tags.
                </p>
              </div>
              <button
                onClick={() => onLaunchPortal("workshop")}
                className="voltpile-cta mt-4 sm:mt-7 w-full inline-flex items-center justify-between pl-3 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-[#132528] hover:bg-[#20552F] text-white text-[11px] sm:text-xs font-bold transition cursor-pointer"
              >
                <span className="truncate">Open Workshop</span>
                <DualArrowBadge />
              </button>
            </div>

            {/* 2. Vendor & Kirana */}
            <div
              style={{ transitionDelay: "80ms" }}
              className="reveal-card rounded-[16px] sm:rounded-[20px] bg-[#F4F5F7] p-3.5 sm:p-7 flex flex-col justify-between hover:bg-[#EFF1E8] transition"
            >
              <div>
                <div className="flex items-center justify-between mb-3 sm:mb-5">
                  <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white text-[#132528] flex items-center justify-center shadow-xs">
                    <Smartphone className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="font-mono-tech text-[10px] sm:text-[11px] font-semibold text-[#20552F]">
                    /vendor
                  </span>
                </div>
                <h3 className="font-nunam text-sm sm:text-xl font-bold text-black">Ojavin Pay</h3>
                <p className="text-[11px] sm:text-xs font-semibold text-[#20552F] mt-0.5">For Carts &amp; Kirana</p>
                <p className="hidden sm:block font-nunam text-sm text-[#6B7673] leading-relaxed mt-3">
                  Mobile-ready ₹30 UPI scan, instant 9-digit BLE unlock token, cart load estimator, and 0.3C rack
                  recharging.
                </p>
              </div>
              <button
                onClick={() => onLaunchPortal("vendor")}
                className="voltpile-cta mt-4 sm:mt-7 w-full inline-flex items-center justify-between pl-3 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-[#132528] hover:bg-[#20552F] text-white text-[11px] sm:text-xs font-bold transition cursor-pointer"
              >
                <span className="truncate">Open Vendor</span>
                <DualArrowBadge />
              </button>
            </div>

            {/* 3. Public BPAN Explorer */}
            <div
              style={{ transitionDelay: "160ms" }}
              className="reveal-card rounded-[16px] sm:rounded-[20px] bg-[#F4F5F7] p-3.5 sm:p-7 flex flex-col justify-between hover:bg-[#EFF1E8] transition"
            >
              <div>
                <div className="flex items-center justify-between mb-3 sm:mb-5">
                  <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white text-[#132528] flex items-center justify-center shadow-xs">
                    <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="font-mono-tech text-[10px] sm:text-[11px] font-semibold text-[#20552F]">
                    /passport
                  </span>
                </div>
                <h3 className="font-nunam text-sm sm:text-xl font-bold text-black">BPAN QR</h3>
                <p className="text-[11px] sm:text-xs font-semibold text-[#20552F] mt-0.5">Regulators &amp; EPR</p>
                <p className="hidden sm:block font-nunam text-sm text-[#6B7673] leading-relaxed mt-3">
                  Verify any 21-char Battery Aadhaar QR certificate, inspect SHA-256 history, print stickers, and log
                  CPCB EPR recycling.
                </p>
              </div>
              <button
                onClick={() => onLaunchPortal("passport")}
                className="voltpile-cta mt-4 sm:mt-7 w-full inline-flex items-center justify-between pl-3 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-[#132528] hover:bg-[#20552F] text-white text-[11px] sm:text-xs font-bold transition cursor-pointer"
              >
                <span className="truncate">Open BPAN</span>
                <DualArrowBadge />
              </button>
            </div>

            {/* 4. Admin Command Centre */}
            <div
              style={{ transitionDelay: "240ms" }}
              className="reveal-card rounded-[16px] sm:rounded-[20px] bg-[#132528] text-white p-3.5 sm:p-7 flex flex-col justify-between shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between mb-3 sm:mb-5">
                  <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#BDFF69]/15 border border-[#BDFF69]/30 text-[#BDFF69] flex items-center justify-center">
                    <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="font-mono-tech text-[9px] sm:text-[11px] font-semibold text-[#BDFF69]">
                    {adminAuthenticated ? "OPEN" : "LOCKED"}
                  </span>
                </div>
                <h3 className="font-nunam text-sm sm:text-xl font-bold text-white">Command Centre</h3>
                <p className="text-[11px] sm:text-xs font-semibold text-[#BDFF69] mt-0.5">Founders &amp; Ops</p>
                <p className="hidden sm:block font-nunam text-sm text-[#DBE1D2]/80 leading-relaxed mt-3">
                  Protected control room: live fleet health, hub payouts, ₹18/₹6/₹6 settlement ledger, and 10,000-pack
                  scale simulator.
                </p>
              </div>
              <button
                onClick={() => onLaunchPortal("admin")}
                className="voltpile-cta mt-4 sm:mt-7 w-full inline-flex items-center justify-between pl-3 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-[#BDFF69] hover:bg-white text-[#132528] text-[11px] sm:text-xs font-bold transition cursor-pointer"
              >
                <span className="truncate">{adminAuthenticated ? "Enter Ops" : "Unlock Ops"}</span>
                <DualArrowBadge bgClass="bg-[#132528]" textClass="text-[#BDFF69]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 7: VOLTPILE DARK HAIRLINE METRICS (2-col compact on mobile) */}
      {/* =================================================================== */}
      <section className="bg-[#132528] text-white py-10 sm:py-20 lg:py-24 border-t border-[#DBE1D2]/15 relative z-10">
        <div className="w-full max-w-[1760px] mx-auto px-4 sm:px-8 lg:px-14 space-y-6 sm:space-y-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2 sm:gap-4 reveal-card">
            <div>
              <span className="font-mono-tech text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#BDFF69]">
                Verified Macro Proof &amp; Pilot Impact
              </span>
              <h2 className="font-display text-2xl sm:text-5xl font-medium text-white mt-1 sm:mt-2">
                Real policy urgency. Measurable unit economics.
              </h2>
            </div>
            <span className="font-mono-tech text-[11px] sm:text-xs text-[#DBE1D2]/75">
              Live Assam DB:{" "}
              {stats ? `${stats.total_swaps} Swaps • ${formatInr(stats.vendor_savings_inr)} Vendor Saved` : "Active"}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DBE1D2]/20 rounded-[16px] sm:rounded-[20px] overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#DBE1D2]/20 reveal-card">
            <div className="p-4 sm:p-7 space-y-1.5 sm:space-y-3 bg-white/[0.02]">
              <span className="font-mono-tech text-[10px] sm:text-xs text-[#BDFF69]">[01] NITI / NRDC</span>
              <p className="font-display text-2xl sm:text-4xl font-semibold text-white">128 GWh</p>
              <p className="text-[11px] sm:text-sm text-[#DBE1D2]/80 leading-snug sm:leading-relaxed">
                EoL Li-ion wave by 2030 vs ~2 GWh formal recycling capacity.
              </p>
            </div>

            <div className="p-4 sm:p-7 space-y-1.5 sm:space-y-3 bg-white/[0.02] border-l border-[#DBE1D2]/20 sm:border-l-0">
              <span className="font-mono-tech text-[10px] sm:text-xs text-[#BDFF69]">[02] CSEP SEPT 2026</span>
              <p className="font-display text-2xl sm:text-4xl font-semibold text-white">₹1.01L Cr</p>
              <p className="text-[11px] sm:text-sm text-[#DBE1D2]/80 leading-snug sm:leading-relaxed">
                Recoverable economic value from retired Indian EV batteries.
              </p>
            </div>

            <div className="p-4 sm:p-7 space-y-1.5 sm:space-y-3 bg-white/[0.02]">
              <span className="font-mono-tech text-[10px] sm:text-xs text-[#BDFF69]">[03] PM SVANIDHI</span>
              <p className="font-display text-2xl sm:text-4xl font-semibold text-white">81 Lakh+</p>
              <p className="text-[11px] sm:text-sm text-[#DBE1D2]/80 leading-snug sm:leading-relaxed">
                Digitized urban street vendors (46% women) needing clean power.
              </p>
            </div>

            <div className="p-4 sm:p-7 space-y-1.5 sm:space-y-3 bg-white/[0.02] border-l border-[#DBE1D2]/20 sm:border-l-0">
              <span className="font-mono-tech text-[10px] sm:text-xs text-[#BDFF69]">[04] OJAVIN SCALE</span>
              <p className="font-display text-2xl sm:text-4xl font-semibold text-[#BDFF69]">₹15.6L/mo</p>
              <p className="text-[11px] sm:text-sm text-[#DBE1D2]/80 leading-snug sm:leading-relaxed">
                Recurring PAYG revenue at 10,000 packs + 12 MWh diverted.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Voltpile Curtain-Reveal Footer */}
      <footer ref={footerRef} className="bg-[#0B1719] text-[#DBE1D2]/80 py-10 sm:py-14 border-t border-[#DBE1D2]/15 overflow-hidden">
        <div
          ref={footerContentRef}
          className="w-full max-w-[1760px] mx-auto px-4 sm:px-8 lg:px-14 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 sm:gap-8"
          style={{ willChange: "transform" }}
        >
          <div className="space-y-2 sm:space-y-3">
            <span className="font-nunam text-3xl sm:text-6xl font-extrabold lowercase tracking-[-0.04em] text-white block">
              ojavin
            </span>
            <p className="font-nunam text-xs sm:text-sm text-[#DBE1D2]/90 max-w-xl">
              Dead EV batteries ko second life, aur Bharat ke har street vendor ko ₹30/day ki clean bijli.
            </p>
            <p className="font-mono-tech text-[10px] sm:text-xs text-[#DBE1D2]/50">
              Assam Pilot Ready • UN SDGs 1, 7, 8, 11, 12, 13 • ojavinsecondlife@gmail.com
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-xs font-semibold">
            <button onClick={() => onLaunchPortal("workshop")} className="hover:text-[#BDFF69] transition cursor-pointer">
              Workshop App
            </button>
            <button onClick={() => onLaunchPortal("vendor")} className="hover:text-[#BDFF69] transition cursor-pointer">
              Vendor ₹30 App
            </button>
            <button onClick={() => onLaunchPortal("passport")} className="hover:text-[#BDFF69] transition cursor-pointer">
              BPAN Explorer
            </button>
            <button
              onClick={() => onLaunchPortal("admin")}
              className="inline-flex items-center gap-1.5 text-[#BDFF69] hover:text-white transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Command Centre
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

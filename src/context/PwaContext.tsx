"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  Share,
  PlusSquare,
  Smartphone,
  Monitor,
  CheckCircle2,
  MoreVertical,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type DevicePlatform = "ios" | "android" | "desktop";

interface PwaContextValue {
  canPromptInstall: boolean;
  isInstalled: boolean;
  platform: DevicePlatform;
  triggerInstall: () => Promise<void>;
  openInstallModal: () => void;
  closeInstallModal: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function detectPlatform(): DevicePlatform {
  if (typeof window === "undefined") return "desktop";
  const ua = window.navigator.userAgent.toLowerCase();
  const isIos =
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  if (isIos) return "ios";
  if (/android/.test(ua)) return "android";
  return "desktop";
}

function checkStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaMatch = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return Boolean(mediaMatch || iosStandalone);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform>("desktop");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setPlatform(detectPlatform());
      setIsInstalled(checkStandalone());
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setModalOpen(false);
    };

    const mql = window.matchMedia?.("(display-mode: standalone)");
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    mql?.addEventListener("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mql?.removeEventListener("change", handleDisplayModeChange);
    };
  }, []);

  const openInstallModal = useCallback(() => setModalOpen(true), []);
  const closeInstallModal = useCallback(() => setModalOpen(false), []);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setDeferredPrompt(null);
          setModalOpen(false);
        }
        return;
      } catch {
        // Fall through to interactive guide modal if prompt throws
      }
    }
    setModalOpen(true);
  }, [deferredPrompt]);

  return (
    <PwaContext.Provider
      value={{
        canPromptInstall: Boolean(deferredPrompt),
        isInstalled,
        platform,
        triggerInstall,
        openInstallModal,
        closeInstallModal,
      }}
    >
      {children}
      <InstallAppModal
        isOpen={modalOpen}
        onClose={closeInstallModal}
        canPromptInstall={Boolean(deferredPrompt)}
        isInstalled={isInstalled}
        platform={platform}
        onNativeInstall={triggerInstall}
      />
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used within PwaProvider");
  }
  return ctx;
}

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptInstall: boolean;
  isInstalled: boolean;
  platform: DevicePlatform;
  onNativeInstall: () => Promise<void>;
}

function InstallAppModal({
  isOpen,
  onClose,
  canPromptInstall,
  isInstalled,
  platform,
  onNativeInstall,
}: InstallAppModalProps) {
  const { lang } = useLanguage();
  const isBn = lang === "bn";
  const [selectedTab, setSelectedTab] = useState<DevicePlatform | null>(null);
  const activeTab = selectedTab ?? platform;

  const handleClose = useCallback(() => {
    setSelectedTab(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  const stepsByPlatform: Record<
    DevicePlatform,
    Array<{ icon: React.ReactNode; title: string; desc: string }>
  > = {
    ios: [
      {
        icon: <Share size={16} className="text-brand-red" />,
        title: isBn ? "১. Share আইকনে ট্যাপ করুন" : "1. Tap the Share button",
        desc: isBn
          ? "Safari ব্রাউজারের নিচের বা উপরের Share (বক্স ও তীর) বাটনে ট্যাপ করুন।"
          : "Open this site in Safari and tap the Share icon in the browser bar.",
      },
      {
        icon: <PlusSquare size={16} className="text-brand-red" />,
        title: isBn ? "২. 'Add to Home Screen' সিলেক্ট করুন" : "2. Choose 'Add to Home Screen'",
        desc: isBn
          ? "মেনু স্ক্রল করে 'Add to Home Screen' অপশনে ক্লিক করুন।"
          : "Scroll down the share sheet and tap 'Add to Home Screen'.",
      },
      {
        icon: <CheckCircle2 size={16} className="text-emerald-600" />,
        title: isBn ? "৩. 'Add' চাপুন এবং অ্যাপ চালু করুন" : "3. Tap 'Add' to install",
        desc: isBn
          ? "হোম স্ক্রিনে Antor Biswas অ্যাপ আইকন চলে আসবে!"
          : "Antor Biswas will appear as a native full-screen app on your home screen.",
      },
    ],
    android: [
      {
        icon: <MoreVertical size={16} className="text-brand-red" />,
        title: isBn ? "১. ব্রাউজার মেনু (⋮) খুলুন" : "1. Open browser menu (⋮)",
        desc: isBn
          ? "Chrome বা Edge-এ উপরের ডান কোণায় থাকা তিন ডট মেনুতে ট্যাপ করুন।"
          : "Open this page in Chrome and tap the three-dot menu in the top right.",
      },
      {
        icon: <Download size={16} className="text-brand-red" />,
        title: isBn ? "২. 'Install app' বা 'Add to Home screen' চাপুন" : "2. Tap 'Install app'",
        desc: isBn
          ? "তালিকা থেকে 'Install app' বা 'Add to Home screen' অপশনটি বেছে নিন।"
          : "Select 'Install app' (or 'Add to Home screen') from the dropdown list.",
      },
      {
        icon: <CheckCircle2 size={16} className="text-emerald-600" />,
        title: isBn ? "৩. 'Install' কনফার্ম করুন" : "3. Confirm installation",
        desc: isBn
          ? "আপনার ফোনের অ্যাপ ড্রয়ারে পোর্টফোলিও অ্যাপটি ইনস্টল হয়ে যাবে।"
          : "Confirm to add Antor Biswas directly to your phone's app drawer.",
      },
    ],
    desktop: [
      {
        icon: <Monitor size={16} className="text-brand-red" />,
        title: isBn ? "১. অ্যাড্রেস বারের Install আইকনে ক্লিক করুন" : "1. Click the Install icon in the address bar",
        desc: isBn
          ? "Chrome বা Edge ব্রাউজারের ডান পাশে (URL বারের ভেতর) ইনস্টল আইকনটি দেখুন।"
          : "Look for the computer/download install icon on the right side of the URL bar.",
      },
      {
        icon: <Download size={16} className="text-brand-red" />,
        title: isBn ? "২. বা ব্রাউজার মেনু > Install Antor Biswas" : "2. Or open Menu > Cast, save, and share > Install",
        desc: isBn
          ? "ব্রাউজারের ডান পাশের মেনু থেকে 'Install Antor Biswas' নির্বাচন করুন।"
          : "Alternatively open the browser menu and select 'Install Antor Biswas'.",
      },
      {
        icon: <CheckCircle2 size={16} className="text-emerald-600" />,
        title: isBn ? "৩. ডেস্কটপ অ্যাপ হিসেবে ব্যবহার করুন" : "3. Launch anytime from Dock or Start Menu",
        desc: isBn
          ? "macOS বা Windows-এ আলাদা অ্যাপ উইন্ডোতে দ্রুত ওপেন হবে।"
          : "Runs in its own standalone window on macOS and Windows with offline caching.",
      },
    ],
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[100] bg-foreground/50 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#f7f3ec] border border-border shadow-2xl overflow-hidden text-foreground"
          >
            {/* Header Banner */}
            <div className="relative p-6 pb-5 bg-white/80 border-b border-border/80 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-[#f7f3ec] border border-border shadow-sm p-1.5 shrink-0 flex items-center justify-center">
                  <Image
                    src="/icons/icon-192.png"
                    alt="Antor Biswas App Icon"
                    width={48}
                    height={48}
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-red">
                    <Smartphone size={11} />
                    {isBn ? "অফিসিয়াল ওয়েব অ্যাপ" : "Official Portfolio App"}
                  </span>
                  <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                    Antor Biswas
                  </h3>
                  <p className="text-xs text-muted">
                    {isBn ? "অফলাইন সাপোর্ট • ফুল-স্ক্রিন অভিজ্ঞতা" : "Fast standalone app · Offline ready"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-background/80 border border-border flex items-center justify-center text-muted hover:text-foreground hover:border-foreground/30 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {isInstalled ? (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 flex items-center gap-3">
                  <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {isBn ? "অ্যাপটি ইতিমধ্যেই ইনস্টল করা আছে" : "App is already installed"}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {isBn
                        ? "আপনি এখন স্ট্যান্ডঅ্যালোন অ্যাপ মোডে পোর্টফোলিও ব্যবহার করছেন।"
                        : "You are viewing the standalone app experience."}
                    </p>
                  </div>
                </div>
              ) : canPromptInstall ? (
                <button
                  type="button"
                  onClick={onNativeInstall}
                  className="w-full py-3.5 px-5 rounded-2xl bg-brand-red text-white font-bold text-sm shadow-lg shadow-brand-red/25 hover:bg-brand-red/90 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Download size={18} />
                  <span>{isBn ? "এখনই অ্যাপ ইনস্টল করুন" : "Install App Now"}</span>
                </button>
              ) : null}

              {/* Platform Switcher */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted mb-2.5">
                  {isBn ? "আপনার ডিভাইস অনুযায়ী ধাপসমূহ" : "Quick Install Guide"}
                </p>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/70 border border-border/80 mb-4">
                  {(
                    [
                      { id: "android", label: "Android" },
                      { id: "ios", label: "iPhone / iPad" },
                      { id: "desktop", label: "Mac / PC" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedTab(tab.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === tab.id
                          ? "bg-foreground text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {stepsByPlatform[activeTab].map((step) => (
                    <div
                      key={step.title}
                      className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/80 border border-border/70"
                    >
                      <div className="w-8 h-8 rounded-xl bg-brand-red/10 flex items-center justify-center shrink-0 mt-0.5">
                        {step.icon}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground">{step.title}</p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import { usePwa } from "@/context/PwaContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  ArrowUp,
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  Download,
  Smartphone,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  Link2,
} from "lucide-react";
import { CONTACT_INFO, getWhatsAppUrl } from "@/config/contact";

export default function FooterSection() {
  const { t, lang } = useLanguage();
  const { isInstalled, canPromptInstall, triggerInstall } = usePwa();
  const [linksOpen, setLinksOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("https://antorcs.vercel.app");
  const isBn = lang === "bn";

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      queueMicrotask(() => setShareUrl(window.location.origin));
    }
  }, []);

  const copyPortfolioLink = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : shareUrl;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    const url = typeof window !== "undefined" ? window.location.origin : shareUrl;
    const shareTitle = `${CONTACT_INFO.name} — Creative Designer & Animator`;
    const shareText = isBn
      ? `${CONTACT_INFO.name}-এর পোর্টফোলিও ওয়েবসাইট দেখুন:`
      : `Explore ${CONTACT_INFO.name}'s portfolio & creative works:`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    await copyPortfolioLink();
  };

  const encodedShareUrl = encodeURIComponent(shareUrl);
  const encodedShareText = encodeURIComponent(
    isBn
      ? `${CONTACT_INFO.name}-এর পোর্টফোলিও দেখুন — ${shareUrl}`
      : `Check out ${CONTACT_INFO.name}'s Creative Portfolio — ${shareUrl}`
  );
  const displayHost = shareUrl.replace(/^https?:\/\//, "");

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full bg-white/80 backdrop-blur-xl border-t border-border/80 pt-16 md:pt-20 pb-10 relative">
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-brand-tan/[0.05] to-brand-red/[0.04] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-12 mb-12 md:mb-16">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="inline-block mb-6 hover:opacity-80 transition-opacity">
              <Image
                src="/logo.png"
                alt="Antor Logo"
                width={120}
                height={40}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="text-muted max-w-sm text-sm leading-relaxed">{t("footer.desc")}</p>

            {/* Direct Contact Details (Desktop view) */}
            <div className="hidden md:flex flex-col gap-2 mt-6 text-xs text-muted">
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="inline-flex items-center gap-2 hover:text-brand-red transition-colors w-fit"
              >
                <Mail size={14} className="text-brand-red" />
                <span>{CONTACT_INFO.email}</span>
              </a>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-emerald-500 transition-colors w-fit"
              >
                <Phone size={14} className="text-emerald-500" />
                <span>{CONTACT_INFO.phoneDisplay}</span>
              </a>
              <span className="inline-flex items-center gap-2 w-fit">
                <MapPin size={14} className="text-muted" />
                <span>{CONTACT_INFO.address}</span>
              </span>
            </div>

            {/* Premium Touch Actions Card for Mobile view */}
            <div className="flex md:hidden mt-8 p-5 bg-background/50 border border-border rounded-2xl items-center justify-between gap-4 backdrop-blur-md shadow-sm">
              <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-[0.2em] text-muted font-bold block">
                  {t("nav.journal") || "Let's connect"}
                </span>
                <span className="text-sm font-bold text-foreground mt-0.5">{CONTACT_INFO.email}</span>
                <span className="text-[11px] text-muted mt-0.5">{CONTACT_INFO.phoneDisplay}</span>
              </div>
              <div className="flex gap-2.5">
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="w-10 h-10 rounded-xl bg-brand-red/10 flex items-center justify-center text-brand-red border border-brand-red/15 hover:bg-brand-red hover:text-white transition-all active:scale-95"
                  title="Email"
                >
                  <Mail size={16} />
                </a>
                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/15 hover:bg-emerald-500 hover:text-white transition-all active:scale-95"
                  title="WhatsApp"
                >
                  <MessageCircle size={16} />
                </a>
              </div>
            </div>

            {/* Portfolio App Download CTA Button */}
            <div className="mt-6 max-w-sm">
              <button
                type="button"
                onClick={triggerInstall}
                className="group relative w-full overflow-hidden rounded-2xl border border-border/90 bg-gradient-to-br from-[#f7f3ec] via-white to-[#f7f3ec] p-3.5 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-red/40 hover:shadow-lg hover:shadow-brand-red/10 active:scale-[0.99] cursor-pointer"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-brand-red/[0.07] blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-11 w-11 shrink-0 rounded-xl border border-border bg-[#f7f3ec] p-1 shadow-xs">
                      <Image
                        src="/icons/icon-192.png"
                        alt="Antor Biswas App"
                        width={40}
                        height={40}
                        className="h-full w-full rounded-lg object-contain"
                      />
                      <span
                        className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          isInstalled ? "bg-emerald-500" : "bg-brand-red"
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-red">
                        <Smartphone size={11} />
                        {isBn ? "অ্যাপ ভার্সন" : "Android · iOS · PC"}
                      </span>
                      <p className="truncate text-sm font-bold text-foreground">
                        {isInstalled
                          ? isBn
                            ? "অ্যাপ ইনস্টল করা আছে"
                            : "Portfolio App Installed"
                          : isBn
                            ? "পোর্টফোলিও অ্যাপ ডাউনলোড"
                            : "Download Portfolio App"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-300 ${
                      isInstalled
                        ? "bg-emerald-500/12 text-emerald-700 border border-emerald-500/20"
                        : "bg-foreground text-white shadow-sm group-hover:bg-brand-red"
                    }`}
                  >
                    {isInstalled ? (
                      <>
                        <CheckCircle2 size={14} />
                        <span>{isBn ? "চালু" : "Active"}</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} className="transition-transform duration-300 group-hover:translate-y-0.5" />
                        <span>
                          {canPromptInstall
                            ? isBn
                              ? "ইনস্টল"
                              : "Install"
                            : isBn
                              ? "অ্যাপ নিন"
                              : "Get App"}
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </button>
            </div>

            {/* Share Portfolio Link Card */}
            <div className="mt-3 max-w-sm rounded-2xl border border-border/80 bg-white/75 backdrop-blur-md p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-brand-red/10 text-brand-red flex items-center justify-center shrink-0">
                    <Link2 size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {isBn ? "পোর্টফোলিও লিংক শেয়ার করুন" : "Share Portfolio Link"}
                    </p>
                    <p className="text-[11px] text-muted truncate">{displayHost}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={copyPortfolioLink}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
                      copied
                        ? "bg-emerald-500/15 text-emerald-700 border border-emerald-500/25"
                        : "bg-background hover:bg-foreground hover:text-white text-foreground border border-border"
                    }`}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>
                      {copied
                        ? isBn
                          ? "কপি হয়েছে"
                          : "Copied"
                        : isBn
                          ? "লিংক কপি"
                          : "Copy"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    title={isBn ? "সবার সাথে শেয়ার করুন" : "Share with others"}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-brand-red/90 transition-all cursor-pointer active:scale-95"
                  >
                    <Share2 size={12} />
                    <span>{isBn ? "শেয়ার" : "Share"}</span>
                  </button>
                </div>
              </div>

              {/* Quick Social Share Links */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-border/50 text-[11px]">
                <span className="text-muted font-medium mr-1">
                  {isBn ? "সরাসরি পাঠান:" : "Send via:"}
                </span>
                <a
                  href={`https://wa.me/?text=${encodedShareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500 hover:text-white font-semibold transition-colors"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedShareUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 rounded-lg bg-blue-500/10 text-blue-700 hover:bg-blue-600 hover:text-white font-semibold transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedShareUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 rounded-lg bg-sky-500/10 text-sky-700 hover:bg-sky-600 hover:text-white font-semibold transition-colors"
                >
                  LinkedIn
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Links (Desktop list, Mobile Accordion) */}
          <div className="border-b border-border/40 md:border-b-0 pb-4 md:pb-0">
            {/* Desktop Header */}
            <h4 className="hidden md:block font-bold mb-6 text-sm uppercase tracking-wider text-foreground">
              {t("footer.links_title")}
            </h4>
            {/* Mobile Header (Accordion Trigger) */}
            <button
              onClick={() => setLinksOpen(!linksOpen)}
              className="flex md:hidden w-full items-center justify-between py-2 text-left font-bold text-sm uppercase tracking-wider text-foreground"
            >
              <span>{t("footer.links_title")}</span>
              <span className="text-muted transition-transform duration-300">
                {linksOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {/* Desktop Links View */}
            <div className="hidden md:flex flex-col gap-3 text-sm text-muted">
              <Link href="/about" className="hover:text-brand-red transition-colors w-fit">{t("nav.about")}</Link>
              <Link href="/portfolio" className="hover:text-brand-red transition-colors w-fit">{t("nav.works")}</Link>
              <Link href="/services" className="hover:text-brand-red transition-colors w-fit">{t("nav.services")}</Link>
              <Link href="/journal" className="hover:text-brand-red transition-colors w-fit">{t("nav.journal")}</Link>
            </div>

            {/* Mobile Accordion Links View */}
            <AnimatePresence>
              {linksOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden md:hidden flex flex-col gap-3 text-sm text-muted pt-2 pb-4"
                >
                  <Link href="/about" className="hover:text-brand-red py-1 transition-colors">{t("nav.about")}</Link>
                  <Link href="/portfolio" className="hover:text-brand-red py-1 transition-colors">{t("nav.works")}</Link>
                  <Link href="/services" className="hover:text-brand-red py-1 transition-colors">{t("nav.services")}</Link>
                  <Link href="/journal" className="hover:text-brand-red py-1 transition-colors">{t("nav.journal")}</Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Column 3: Legal (Desktop list, Mobile Accordion) */}
          <div className="border-b border-border/40 md:border-b-0 pb-4 md:pb-0">
            {/* Desktop Header */}
            <h4 className="hidden md:block font-bold mb-6 text-sm uppercase tracking-wider text-foreground">
              {t("footer.legal_title")}
            </h4>
            {/* Mobile Header (Accordion Trigger) */}
            <button
              onClick={() => setLegalOpen(!legalOpen)}
              className="flex md:hidden w-full items-center justify-between py-2 text-left font-bold text-sm uppercase tracking-wider text-foreground"
            >
              <span>{t("footer.legal_title")}</span>
              <span className="text-muted transition-transform duration-300">
                {legalOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </span>
            </button>

            {/* Desktop Legal Links */}
            <div className="hidden md:flex flex-col gap-3 text-sm text-muted">
              <Link href="/hire" className="hover:text-brand-red transition-colors w-fit">{t("footer.hire")}</Link>
              <a href={CONTACT_INFO.cvPath} download={CONTACT_INFO.cvFileName} className="hover:text-brand-red transition-colors w-fit">{t("footer.cv")}</a>
              <Link href="/contact" className="hover:text-brand-red transition-colors w-fit">{t("footer.contact")}</Link>
              <a href="https://www.behance.net/antorkumarbiswas" target="_blank" rel="noopener noreferrer" className="hover:text-brand-red transition-colors w-fit">{t("footer.behance")}</a>
            </div>

            {/* Mobile Accordion Legal Links */}
            <AnimatePresence>
              {legalOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden md:hidden flex flex-col gap-3 text-sm text-muted pt-2 pb-4"
                >
                  <Link href="/hire" className="hover:text-brand-red py-1 transition-colors">{t("footer.hire")}</Link>
                  <a href={CONTACT_INFO.cvPath} download={CONTACT_INFO.cvFileName} className="hover:text-brand-red py-1 transition-colors">{t("footer.cv")}</a>
                  <Link href="/contact" className="hover:text-brand-red py-1 transition-colors">{t("footer.contact")}</Link>
                  <a href="https://www.behance.net/antorkumarbiswas" target="_blank" rel="noopener noreferrer" className="hover:text-brand-red py-1 transition-colors">{t("footer.behance")}</a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer Bottom (Copyright, Socials, Back to Top button) */}
        <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-muted">
          <p className="text-center md:text-left order-3 md:order-1">
            © {new Date().getFullYear()} {CONTACT_INFO.name}. {t("footer.rights")}
          </p>

          {/* Social Icons row */}
          <div className="flex gap-6 order-2 md:order-2">
            <a href="https://www.behance.net/antorkumarbiswas" target="_blank" rel="noopener noreferrer" className="hover:text-brand-red transition-all duration-300 hover:-translate-y-0.5">Behance</a>
            <a href={getWhatsAppUrl()} target="_blank" rel="noopener noreferrer" className="hover:text-brand-red transition-all duration-300 hover:-translate-y-0.5">WhatsApp</a>
            <a href={`mailto:${CONTACT_INFO.email}`} className="hover:text-brand-red transition-all duration-300 hover:-translate-y-0.5">Email</a>
          </div>

          {/* Elegant Back to Top button */}
          <div className="order-1 md:order-3 w-full md:w-auto flex justify-center md:justify-end">
            <button
              onClick={scrollToTop}
              className="flex items-center gap-2 px-4 py-2.5 bg-background hover:bg-brand-red text-muted hover:text-white rounded-full transition-all border border-border hover:border-brand-red group shadow-sm active:scale-95 cursor-pointer font-bold text-xs uppercase tracking-wider"
              aria-label="Scroll to top"
            >
              <span>{t("nav.home") || "Top"}</span>
              <ArrowUp size={14} className="group-hover:-translate-y-0.5 transition-transform duration-300" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

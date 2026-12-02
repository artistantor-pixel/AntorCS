"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { PortfolioProject } from "@/lib/portfolio-loader";

import HeroSection from "@/components/home/HeroSection";
import SocialProofSection from "@/components/home/SocialProofSection";
import RecentProjectsSection from "@/components/home/RecentProjectsSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import ServicesSection from "@/components/home/ServicesSection";
import ExperienceSection from "@/components/home/ExperienceSection";
import ProcessSection from "@/components/home/ProcessSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import FaqSection from "@/components/home/FaqSection";
import CtaSection from "@/components/home/CtaSection";
import FooterSection from "@/components/home/FooterSection";

interface HomeSectionItem {
  id: string;
  enabled: boolean;
  order: number;
}

const DEFAULT_SECTIONS: HomeSectionItem[] = [
  { id: "hero", enabled: true, order: 1 },
  { id: "socialProof", enabled: true, order: 2 },
  { id: "recentProjects", enabled: true, order: 3 },
  { id: "experience", enabled: true, order: 4 },
  { id: "features", enabled: true, order: 5 },
  { id: "services", enabled: true, order: 6 },
  { id: "process", enabled: true, order: 7 },
  { id: "testimonials", enabled: true, order: 8 },
  { id: "faqs", enabled: true, order: 9 },
  { id: "cta", enabled: true, order: 10 },
  { id: "footer", enabled: true, order: 11 },
];

export default function HomeClient({
  initialProjects,
}: {
  initialProjects: PortfolioProject[];
}) {
  const { t } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sectionsConfig, setSectionsConfig] =
    useState<HomeSectionItem[]>(DEFAULT_SECTIONS);

  const faqs = [
    { q: t("faq.q1"), a: t("faq.a1") },
    { q: t("faq.q2"), a: t("faq.a2") },
    { q: t("faq.q3"), a: t("faq.a3") },
    { q: t("faq.q4"), a: t("faq.a4") },
  ];

  useEffect(() => {
    fetch("/api/visitors", { method: "POST" }).catch(() => {});

    fetch("/api/home-config")
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) return;
        const hasRecent = data.some((s: HomeSectionItem) => s.id === "recentProjects");
        if (hasRecent) {
          setSectionsConfig(data);
        } else {
          // Ensure recentProjects still renders gracefully right after socialProof if DB/file lacked it
          const normalized = data.map((s: HomeSectionItem) => ({
            ...s,
            order: s.order >= 3 ? s.order + 1 : s.order,
          }));
          normalized.push({ id: "recentProjects", enabled: true, order: 3 });
          setSectionsConfig(normalized);
        }
      })
      .catch(() => {});
  }, []);

  const sectionsMap: Record<string, React.ReactNode> = {
    hero: <HeroSection />,
    socialProof: <SocialProofSection />,
    recentProjects: <RecentProjectsSection projects={initialProjects} />,
    features: <FeaturesSection />,
    services: <ServicesSection />,
    experience: <ExperienceSection />,
    process: <ProcessSection />,
    testimonials: <TestimonialsSection />,
    faqs: <FaqSection faqs={faqs} openFaq={openFaq} setOpenFaq={setOpenFaq} />,
    cta: <CtaSection />,
    footer: <FooterSection />,
  };

  const ordered = sectionsConfig
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <main className="min-h-screen flex flex-col items-center overflow-hidden bg-transparent">
      {ordered.map((s) => (
        <section key={s.id} className="w-full">
          {sectionsMap[s.id]}
        </section>
      ))}
    </main>
  );
}

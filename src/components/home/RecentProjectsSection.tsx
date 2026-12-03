"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Layers, Play, Sparkles, FileText } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import DriveAutoplayVideo from "@/components/ui/DriveAutoplayVideo";
import type { PortfolioProject } from "@/lib/portfolio-loader";

function getBadgeLabel(project: PortfolioProject): string {
  if (project.videos?.length) return `${project.videos.length} Videos`;
  if (project.pdfPreviewUrl) return "PDF Dossier";
  if (project.gallery?.length) return `${project.gallery.length} Works`;
  return "Case Study";
}

function SpotlightCard({ project }: { project: PortfolioProject }) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const leadVideo = project.videos?.[0];
  const isVideo = Boolean(leadVideo);
  const isPdf = Boolean(project.pdfPreviewUrl);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
      className="h-full"
    >
      <Link
        href={`/portfolio/${project.slug}`}
        className="group relative flex flex-col justify-between h-full rounded-[2rem] bg-white/85 backdrop-blur-xl border border-border/80 hover:border-brand-red/35 overflow-hidden shadow-[0_20px_50px_rgba(28,27,24,0.05)] hover:shadow-[0_26px_60px_rgba(234,63,64,0.10)] transition-all duration-500"
      >
        {/* Natural-aspect framed preview area (autoplay video with zero overlay when video project) */}
        <div className="relative w-full bg-gradient-to-br from-surface-heavy/45 via-background/50 to-surface-heavy/20 p-4 sm:p-6 flex items-center justify-center overflow-hidden min-h-[260px] sm:min-h-[340px]">
          {leadVideo ? (
            <DriveAutoplayVideo
              video={leadVideo}
              maxHeightClass="max-h-[420px]"
              className="rounded-2xl shadow-md"
            />
          ) : (
            <>
              {!loaded && !error && (
                <div className="absolute inset-0 bg-gradient-to-r from-surface-heavy/20 via-surface-heavy/45 to-surface-heavy/20 animate-pulse" />
              )}

              {!error && project.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={project.image}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoaded(true)}
                  onError={() => setError(true)}
                  className={`w-full h-auto max-h-[400px] object-contain rounded-2xl shadow-md transition-transform duration-700 group-hover:scale-[1.03] ${
                    loaded ? "opacity-100" : "opacity-0"
                  }`}
                />
              ) : (
                <div className="py-20 flex flex-col items-center gap-2 text-muted">
                  <Layers size={28} className="text-brand-red" />
                  <span className="text-xs font-bold">{project.catId}</span>
                </div>
              )}

              {/* Top Floating Pills (kept only on static artwork cards, never on videos) */}
              <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-widest shadow-md">
                  <Sparkles size={11} />
                  <span>Featured</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-border text-[10px] font-bold uppercase tracking-wider text-foreground shadow-sm">
                  {isPdf && <FileText size={10} className="text-brand-red" />}
                  <span>{getBadgeLabel(project)}</span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Bottom Editorial Details */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 bg-white/90">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted font-medium">
              <div className="flex items-center gap-2">
                <span className="text-brand-red font-bold uppercase tracking-wider text-[11px]">
                  {project.catId}
                </span>
                {isVideo && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-red/10 text-brand-red text-[10px] font-bold uppercase tracking-wider">
                    <Play size={9} className="fill-current" />
                    <span>{getBadgeLabel(project)}</span>
                  </span>
                )}
              </div>
              <span className="font-mono">
                {project.client ? `${project.client} · ` : ""}
                {project.year}
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-foreground leading-tight group-hover:text-brand-red transition-colors">
              {project.title}
            </h3>

            {project.overview && (
              <p className="text-sm text-muted leading-relaxed line-clamp-2">
                {project.overview}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-border/70">
            <div className="flex flex-wrap gap-1.5">
              {(project.tools || []).slice(0, 3).map((tool) => (
                <span
                  key={tool}
                  className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-background border border-border text-foreground/80"
                >
                  {tool}
                </span>
              ))}
            </div>

            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-foreground text-background group-hover:bg-brand-red group-hover:text-white transition-all duration-300 shrink-0">
              <ArrowUpRight size={17} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function CompactProjectCard({
  project,
  index,
}: {
  project: PortfolioProject;
  index: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const leadVideo = project.videos?.[0];
  const isVideo = Boolean(leadVideo);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.24) }}
      className="h-full"
    >
      <Link
        href={`/portfolio/${project.slug}`}
        className="group h-full flex flex-col justify-between rounded-3xl bg-white/85 backdrop-blur-md border border-border/80 hover:border-brand-red/35 colorful-card overflow-hidden shadow-[0_8px_30px_rgba(28,27,24,0.03)] p-4 sm:p-5 gap-4"
      >
        <div className="relative w-full rounded-2xl overflow-hidden bg-surface-heavy/30 flex items-center justify-center min-h-[180px]">
          {leadVideo ? (
            <DriveAutoplayVideo
              video={leadVideo}
              maxHeightClass="max-h-[280px]"
              className="rounded-2xl"
            />
          ) : (
            <>
              {!loaded && !error && (
                <div className="absolute inset-0 bg-gradient-to-r from-surface-heavy/25 via-surface-heavy/50 to-surface-heavy/25 animate-pulse" />
              )}

              {!error && project.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={project.image}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  onLoad={() => setLoaded(true)}
                  onError={() => setError(true)}
                  className={`w-full h-auto max-h-[250px] object-contain block transition-transform duration-500 group-hover:scale-[1.03] ${
                    loaded ? "opacity-100" : "opacity-0"
                  }`}
                  loading="lazy"
                />
              ) : (
                <div className="py-12 flex items-center justify-center text-brand-red">
                  <Layers size={22} />
                </div>
              )}

              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <span className="px-2.5 py-1 rounded-full bg-white/95 border border-border text-[9px] font-bold uppercase tracking-wider text-foreground shadow-sm">
                  {project.catId}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-foreground/90 text-background text-[9px] font-bold uppercase tracking-wider shadow-sm">
                  <span>{getBadgeLabel(project)}</span>
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col flex-1 justify-between gap-3 px-1">
          <div>
            {isVideo && (
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-red">
                  {project.catId}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-foreground/90 text-background text-[9px] font-bold uppercase tracking-wider">
                  <Play size={8} className="fill-current" />
                  <span>{getBadgeLabel(project)}</span>
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted font-medium mb-1">
              <span className="truncate">{project.client || project.role || "Antor Biswas"}</span>
              <span className="font-mono shrink-0">{project.year}</span>
            </div>
            <h3 className="text-lg font-serif font-bold text-foreground leading-snug line-clamp-2 group-hover:text-brand-red transition-colors">
              {project.title}
            </h3>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted group-hover:text-brand-red transition-colors">
            <span>Inspect Work</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function RecentProjectsSection({
  projects,
}: {
  projects: PortfolioProject[];
}) {
  const { lang } = useLanguage();
  const isBn = lang === "bn";
  const [selectedCat, setSelectedCat] = useState("All");

  const availableCats = useMemo(() => {
    const cats = Array.from(new Set(projects.map((p) => p.catId).filter(Boolean)));
    return ["All", ...cats.slice(0, 5)];
  }, [projects]);

  const displayed = useMemo(() => {
    const base =
      selectedCat === "All"
        ? projects
        : projects.filter((p) => p.catId === selectedCat);
    return base.slice(0, 6);
  }, [projects, selectedCat]);

  if (!projects || projects.length === 0) return null;

  const leadProject = displayed[0];
  const sideProjects = displayed.slice(1, 3);
  const bottomProjects = displayed.slice(3, 6);

  return (
    <section className="w-full max-w-7xl mx-auto px-6 mb-32 relative">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-border text-[11px] font-bold uppercase tracking-[0.2em] text-brand-red shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
            <span>{isBn ? "সাম্প্রতিক পোর্টফোলিও" : "Recent Showcase"}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight text-foreground leading-tight">
            {isBn ? "সাম্প্রতিক" : "Recent"}{" "}
            <span className="text-brand-red">
              {isBn ? "নির্বাচিত প্রজেক্ট" : "Selected Works"}
            </span>
          </h2>

          <p className="text-muted text-sm md:text-base leading-relaxed">
            {isBn
              ? "ব্র্যান্ড আইডেন্টিটি, মোশন অ্যানিমেশন, সোশ্যাল ক্যাম্পেইন ও ইলাস্ট্রেশনের সাম্প্রতিক কাজগুলো দেখুন।"
              : "A visual glimpse into my newest branding systems, motion reels, AI storytelling, and digital illustrations — synced live from studio archives."}
          </p>
        </div>

        <Link
          href="/portfolio"
          className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-foreground text-background hover:bg-brand-red hover:text-white transition-all duration-300 text-xs font-bold uppercase tracking-wider shadow-sm w-fit shrink-0"
        >
          <span>{isBn ? "সব কাজ দেখুন" : "View All Projects"}</span>
          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-8">
        {availableCats.map((cat) => {
          const active = selectedCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? "bg-brand-red text-white border-brand-red shadow-[0_6px_16px_rgba(234,63,64,0.22)]"
                  : "bg-white/75 text-muted border-border hover:border-brand-red/35 hover:text-foreground"
              }`}
            >
              {cat === "All" && isBn ? "সবগুলো" : cat}
            </button>
          );
        })}
      </div>

      {/* Bento Showcase Grid */}
      {leadProject && (
        <div className="space-y-6">
          {/* Top Row: Lead Spotlight + 2 Side Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className={sideProjects.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
              <SpotlightCard project={leadProject} />
            </div>

            {sideProjects.length > 0 && (
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
                {sideProjects.map((proj, i) => (
                  <CompactProjectCard key={proj.slug} project={proj} index={i + 1} />
                ))}
              </div>
            )}
          </div>

          {/* Bottom Row: Additional 3 Showcase Cards */}
          {bottomProjects.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bottomProjects.map((proj, i) => (
                <CompactProjectCard key={proj.slug} project={proj} index={i + 3} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

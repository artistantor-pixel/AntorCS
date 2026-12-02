import prisma from "@/lib/prisma";
import { drivePortfolioProjects, type DriveVideoItem } from "@/lib/driveData";
import {
  getLiveDrivePortfolioProjects,
  type CustomDriveSource,
} from "@/lib/drive-sync";
import localProjectsJson from "@/data/projects.json";

export interface PortfolioProject {
  id: string | number;
  title: string;
  slug: string;
  image: string;
  year: string;
  catId: string;
  role?: string;
  client?: string;
  overview?: string;
  challenge?: string;
  solution?: string;
  liveLink?: string;
  link?: string;
  tools?: string[];
  deliverables?: string[];
  results?: Array<{ label: string; value: string }>;
  gallery?: string[];
  videos?: DriveVideoItem[];
  pdfPreviewUrl?: string;
  blocks?: unknown[];
  themeBackground?: string;
  source?: "curated" | "drive" | "db";
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("/") ||
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:")
  );
}

function normalizeCuratedProject(raw: Record<string, unknown>): PortfolioProject | null {
  const title = normalizeText(raw.title);
  const slug = normalizeText(raw.slug);
  const image = normalizeText(raw.image);
  if (!title || !slug || !isValidImageUrl(image)) return null;

  return {
    id: (raw.id as string | number) ?? slug,
    title,
    slug,
    image,
    year: normalizeText(raw.year) || "2024",
    catId: normalizeText(raw.catId) || "Creative Direction",
    role: normalizeText(raw.role),
    client: normalizeText(raw.client),
    overview: normalizeText(raw.overview),
    challenge: normalizeText(raw.challenge),
    solution: normalizeText(raw.solution),
    liveLink: normalizeText(raw.liveLink),
    tools: Array.isArray(raw.tools) ? (raw.tools as string[]) : [],
    deliverables: Array.isArray(raw.deliverables) ? (raw.deliverables as string[]) : [],
    results: Array.isArray(raw.results)
      ? (raw.results as Array<{ label: string; value: string }>)
      : [],
    gallery: Array.isArray(raw.gallery) ? (raw.gallery as string[]) : [],
    blocks: Array.isArray(raw.blocks) ? raw.blocks : undefined,
    themeBackground: normalizeText(raw.themeBackground) || undefined,
    source: "curated",
  };
}

async function getCustomDriveSources(): Promise<CustomDriveSource[]> {
  try {
    const rec = await prisma.content.findUnique({ where: { id: "drive_sources" } });
    const data = rec?.data;
    if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      "sources" in data &&
      Array.isArray((data as { sources?: unknown }).sources)
    ) {
      return (data as { sources: CustomDriveSource[] }).sources;
    }
    return [];
  } catch {
    return [];
  }
}

/** Loads and merges Admin-connected Google Drive links, live Drive collections, and curated studio case studies. */
export async function getAllPortfolioProjects(): Promise<PortfolioProject[]> {
  const customSources = await getCustomDriveSources();
  const liveDriveProjects = await getLiveDrivePortfolioProjects(customSources).catch(
    () => drivePortfolioProjects
  );

  const seenSlugs = new Set<string>();
  const merged: PortfolioProject[] = [];

  const pushUnique = (project: PortfolioProject) => {
    const slug = project.slug.toLowerCase();
    if (!slug || seenSlugs.has(slug)) return;
    seenSlugs.add(slug);
    merged.push(project);
  };

  // 1. Live Google Drive showcases (Admin Drive Links + My Work collections)
  for (const driveItem of liveDriveProjects) {
    pushUnique({
      ...driveItem,
      source: "drive",
    });
  }

  // 2. Curated local studio case studies from src/data/projects.json
  const curatedRaw = (localProjectsJson as { projects?: Record<string, unknown>[] }).projects ?? [];
  for (const raw of curatedRaw) {
    const normalized = normalizeCuratedProject(raw);
    if (normalized) {
      pushUnique(normalized);
    }
  }

  return merged;
}

export async function getPortfolioProjectBySlug(slug: string): Promise<{
  project: PortfolioProject | null;
  nextProject: PortfolioProject | null;
}> {
  const all = await getAllPortfolioProjects();
  const idx = all.findIndex((p) => p.slug === slug);
  if (idx === -1) return { project: null, nextProject: null };
  const nextProject = all.length > 1 ? all[(idx + 1) % all.length] : null;
  return { project: all[idx], nextProject };
}

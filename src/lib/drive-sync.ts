import {
  aiAnimationProject,
  cartoonIllustrationProject,
  corporatePortfolioBookProject,
  driveFolder,
  drivePortfolioProjects,
  drivePreview,
  driveThumb,
  driveView,
  montMarteProject,
  motionAnimationProject,
  socialMediaProject,
  type DriveShowcaseProject,
  type DriveVideoItem,
} from "@/lib/driveData";

export interface CustomDriveSource {
  id: string;
  folderId: string;
  kind: "folder" | "file";
  url: string;
  title: string;
  catId: string;
  client?: string;
  year?: string;
  role?: string;
  overview?: string;
  enabled: boolean;
  addedAt: string;
}

export interface DriveLinkPreview {
  kind: "folder" | "file";
  id: string;
  canonicalUrl: string;
  detectedTitle: string;
  imageCount: number;
  videoCount: number;
  isPdf: boolean;
  sampleThumbs: string[];
  warning?: string;
}

interface RawDriveEntry {
  id: string;
  href: string;
  title: string;
  isFolder: boolean;
}

const ROOT_WORK_FOLDER_ID = "11gnUtx_ekf8B67Fuxs4-FK31roBToq6C";
const IGNORED_ROOT_FOLDERS = new Set([
  "1ARz6tfxcr9iwQzuZ7UBcrI2726j5UmhI", // CV
  "1Sip8S-EbXy71jmIijvqJMaCXGgsAsfAk", // Mont Marte Branding
  "1L39aUis62S2VxBkDxA2YVIqJghM1fF9M", // Motion And Animation
  "1kiWsJDxv0MwhK1065BdLTY9toPXqXsYO", // Social Media Post design
  "1NYciQEIQ29hLoi6VYIfLQLOa2xb5hEUi", // Cartoon and Illustration
  "1_7D46IpltgCj0aLpFTYWgoj9_e7roxKc", // AI Animation
]);

const NON_IMAGE_EXT =
  /\.(psd|psb|ai|eps|cdr|indd|sketch|fig|xd|zip|rar|7z|pdf|doc|docx|txt|mp4|mov|webm|m4v|avi|mkv)$/i;
const VIDEO_EXT = /\.(mp4|mov|webm|m4v|avi|mkv)$/i;
const PDF_EXT = /\.pdf$/i;

const FALLBACK_PDF_COVER =
  "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

export function extractDriveSources(data: unknown): CustomDriveSource[] {
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    "sources" in data &&
    Array.isArray((data as { sources?: unknown }).sources)
  ) {
    return (data as { sources: unknown[] }).sources as unknown as CustomDriveSource[];
  }
  return [];
}

/** Parses any Google Drive folder link, file link, open?id= link, or raw Drive ID. */
export function parseDriveLink(
  rawUrl: string
): { kind: "folder" | "file"; id: string; canonicalUrl: string } | null {
  const input = rawUrl.trim();
  if (!input) return null;

  const folderMatch = input.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) {
    const id = folderMatch[1];
    return { kind: "folder", id, canonicalUrl: driveFolder(id) };
  }

  const fileMatch = input.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) {
    const id = fileMatch[1];
    return { kind: "file", id, canonicalUrl: driveView(id) };
  }

  const queryIdMatch = input.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryIdMatch) {
    const id = queryIdMatch[1];
    const kind = input.includes("folder") ? "folder" : "folder";
    return { kind, id, canonicalUrl: driveFolder(id) };
  }

  if (/^[a-zA-Z0-9_-]{20,}$/.test(input)) {
    return { kind: "folder", id: input, canonicalUrl: driveFolder(input) };
  }

  return null;
}

function formatVideoTitle(
  id: string,
  rawTitle: string,
  fallbackIndex: number,
  knownTitles: Map<string, string>
): string {
  const existing = knownTitles.get(id);
  if (existing) return existing;
  const cleaned = rawTitle
    .replace(VIDEO_EXT, "")
    .replace(/^Copy of\s+/i, "")
    .trim();
  if (!cleaned || /^AQ[A-Za-z0-9_-]{20,}$/.test(cleaned) || cleaned.length > 48) {
    return `Motion Clip #${fallbackIndex + 1}`;
  }
  return cleaned;
}

function slugifyFolder(name: string, id: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base ? `${base}-${id.slice(-4).toLowerCase()}` : `drive-${id.slice(0, 8).toLowerCase()}`;
}

export function inferCategory(folderName: string, hasVideos: boolean): string {
  const n = folderName.toLowerCase();
  if (n.includes("brand") || n.includes("logo") || n.includes("identity")) return "Branding";
  if (n.includes("3d") || n.includes("ai animation")) return "3D Animation";
  if (n.includes("motion") || n.includes("video") || n.includes("reel") || hasVideos)
    return "Motion Design";
  if (n.includes("ui") || n.includes("ux") || n.includes("web") || n.includes("app"))
    return "UI/UX";
  if (n.includes("social") || n.includes("post") || n.includes("ad"))
    return "Social Media Design";
  return "Creative Direction";
}

async function fetchDriveFolderData(
  folderId: string,
  noCache = false
): Promise<{ title: string; entries: RawDriveEntry[] } | null> {
  try {
    const fetchOpts: RequestInit & { next?: { revalidate?: number } } = {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AntorPortfolioSync/1.0)",
      },
      signal: AbortSignal.timeout(5000),
      ...(noCache ? { cache: "no-store" } : { next: { revalidate: 60 } }),
    };

    const res = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${folderId}#list`,
      fetchOpts
    );
    if (!res.ok) return null;

    const html = await res.text();
    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : "";
    const cleanTitle = rawTitle.replace(/\s*-\s*Google Drive$/i, "").trim();

    const entries: RawDriveEntry[] = [];
    const entryRegex =
      /<div class="flip-entry"[^>]*id="entry-([^"]+)"[^>]*>[\s\S]*?<a href="([^"]+)"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>/g;

    let match: RegExpExecArray | null;
    while ((match = entryRegex.exec(html)) !== null) {
      const id = match[1].trim();
      const href = decodeHtmlEntities(match[2]);
      const title = decodeHtmlEntities(match[3]);
      if (!id || !title) continue;
      entries.push({
        id,
        href,
        title,
        isFolder: href.includes("/drive/folders/"),
      });
    }
    return { title: cleanTitle, entries };
  } catch (err) {
    console.warn(`Live Drive sync skipped for folder ${folderId}:`, err);
    return null;
  }
}

async function fetchDriveFileTitle(fileId: string, noCache = false): Promise<string> {
  try {
    const fetchOpts: RequestInit & { next?: { revalidate?: number } } = {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AntorPortfolioSync/1.0)",
      },
      signal: AbortSignal.timeout(4500),
      ...(noCache ? { cache: "no-store" } : { next: { revalidate: 300 } }),
    };
    const res = await fetch(`https://drive.google.com/file/d/${fileId}/view`, fetchOpts);
    if (!res.ok) return "";
    const html = await res.text();
    const m = html.match(/<title>([\s\S]*?)<\/title>/i);
    if (!m) return "";
    return decodeHtmlEntities(m[1]).replace(/\s*-\s*Google Drive$/i, "").trim();
  } catch {
    return "";
  }
}

function buildLiveImageGallery(entries: RawDriveEntry[]): string[] {
  return entries
    .filter((e) => !e.isFolder && !NON_IMAGE_EXT.test(e.title))
    .map((e) => driveThumb(e.id));
}

function buildLiveVideoList(
  entries: RawDriveEntry[],
  knownTitles: Map<string, string>
): DriveVideoItem[] {
  return entries
    .filter((e) => !e.isFolder && VIDEO_EXT.test(e.title))
    .map((e, idx) => ({
      id: e.id,
      title: formatVideoTitle(e.id, e.title, idx, knownTitles),
      embedUrl: drivePreview(e.id),
      thumbnailUrl: driveThumb(e.id),
      viewUrl: driveView(e.id),
    }));
}

/** Collects images & videos from a Drive folder, also scanning 1 subfolder level if root is only folders. */
async function collectFolderMedia(
  folderId: string,
  noCache = false
): Promise<{ title: string; images: string[]; videos: DriveVideoItem[]; reachable: boolean }> {
  const data = await fetchDriveFolderData(folderId, noCache);
  if (!data) {
    return { title: "", images: [], videos: [], reachable: false };
  }

  let images = buildLiveImageGallery(data.entries);
  let videos = buildLiveVideoList(data.entries, new Map());

  // If the pasted folder organizes items in subfolders, inspect top 6 subfolders automatically
  if (images.length === 0 && videos.length === 0) {
    const subfolders = data.entries.filter(
      (e) => e.isFolder && e.title.trim().toLowerCase() !== "cv"
    );
    if (subfolders.length > 0) {
      const subResults = await Promise.all(
        subfolders.slice(0, 6).map((sf) => fetchDriveFolderData(sf.id, noCache))
      );
      for (const sub of subResults) {
        if (!sub) continue;
        images = [...images, ...buildLiveImageGallery(sub.entries)];
        videos = [...videos, ...buildLiveVideoList(sub.entries, new Map())];
      }
    }
  }

  return { title: data.title, images, videos, reachable: true };
}

/** Inspects any Google Drive folder or file link live (used in Admin preview & validation). */
export async function inspectDriveLink(rawUrl: string): Promise<DriveLinkPreview | null> {
  const parsed = parseDriveLink(rawUrl);
  if (!parsed) return null;

  if (parsed.kind === "file") {
    const fileTitle = (await fetchDriveFileTitle(parsed.id, true)) || "Google Drive Artwork";
    const isVideo = VIDEO_EXT.test(fileTitle);
    const isPdf = PDF_EXT.test(fileTitle);
    const thumb = isPdf ? FALLBACK_PDF_COVER : driveThumb(parsed.id);
    return {
      kind: "file",
      id: parsed.id,
      canonicalUrl: parsed.canonicalUrl,
      detectedTitle: fileTitle.replace(/\.[^.]+$/, ""),
      imageCount: isVideo || isPdf ? 0 : 1,
      videoCount: isVideo ? 1 : 0,
      isPdf,
      sampleThumbs: [thumb],
    };
  }

  const collected = await collectFolderMedia(parsed.id, true);
  if (!collected.reachable) {
    return {
      kind: "folder",
      id: parsed.id,
      canonicalUrl: parsed.canonicalUrl,
      detectedTitle: "Google Drive Folder",
      imageCount: 0,
      videoCount: 0,
      isPdf: false,
      sampleThumbs: [],
      warning:
        'Could not read files from this Drive link. Please check that sharing is set to "Anyone with the link can view".',
    };
  }

  const sampleThumbs = [
    ...collected.images.slice(0, 6),
    ...collected.videos.map((v) => v.thumbnailUrl).slice(0, 4),
  ].slice(0, 6);

  const total = collected.images.length + collected.videos.length;
  return {
    kind: "folder",
    id: parsed.id,
    canonicalUrl: parsed.canonicalUrl,
    detectedTitle: collected.title || "Drive Portfolio Collection",
    imageCount: collected.images.length,
    videoCount: collected.videos.length,
    isPdf: false,
    sampleThumbs,
    ...(total === 0
      ? {
          warning:
            "Folder is public, but no images or videos were found inside it yet.",
        }
      : {}),
  };
}

async function resolveCustomSourceToProject(
  src: CustomDriveSource
): Promise<DriveShowcaseProject | null> {
  if (!src.enabled) return null;

  if (src.kind === "file") {
    const liveTitle = src.title.trim() || (await fetchDriveFileTitle(src.folderId)) || "Drive Work";
    const isVideo = VIDEO_EXT.test(liveTitle) || src.catId.toLowerCase().includes("motion");
    const isPdf = PDF_EXT.test(liveTitle);
    const cleanTitle = liveTitle.replace(/\.[^.]+$/, "");

    return {
      id: src.id,
      title: cleanTitle,
      slug: slugifyFolder(cleanTitle, src.folderId),
      image: isPdf ? FALLBACK_PDF_COVER : driveThumb(src.folderId),
      year: src.year || String(new Date().getFullYear()),
      catId: src.catId || (isVideo ? "Motion Design" : "Creative Direction"),
      role: src.role || "Creative Designer & Visual Storyteller",
      client: src.client || "Google Drive Work",
      overview:
        src.overview ||
        `${cleanTitle} showcase synced directly from Google Drive.`,
      tools: ["Adobe Creative Cloud", "Visual Direction"],
      deliverables: [isPdf ? "Interactive PDF Document" : isVideo ? "Playable Drive Video" : "High-Resolution Artwork"],
      results: [{ label: "Source", value: "Live Drive" }],
      gallery: isVideo || isPdf ? [] : [driveThumb(src.folderId)],
      ...(isVideo
        ? {
            videos: [
              {
                id: src.folderId,
                title: cleanTitle,
                embedUrl: drivePreview(src.folderId),
                thumbnailUrl: driveThumb(src.folderId),
                viewUrl: driveView(src.folderId),
              },
            ],
          }
        : {}),
      ...(isPdf ? { pdfPreviewUrl: drivePreview(src.folderId) } : {}),
      liveLink: src.url || driveView(src.folderId),
      source: "drive",
    };
  }

  const collected = await collectFolderMedia(src.folderId, false);
  const title = src.title.trim() || collected.title || "Drive Portfolio Collection";
  const images = collected.images;
  const videos = collected.videos;
  const totalItems = images.length + videos.length;
  const cover = images[0] || videos[0]?.thumbnailUrl || FALLBACK_PDF_COVER;
  const catId = src.catId || inferCategory(title, videos.length > images.length);

  return {
    id: src.id,
    title,
    slug: slugifyFolder(title, src.folderId),
    image: cover,
    year: src.year || String(new Date().getFullYear()),
    catId,
    role: src.role || "Creative Designer & Visual Storyteller",
    client: src.client || "Google Drive Archive",
    overview:
      src.overview ||
      (totalItems > 0
        ? `${title} showcase synced directly from Google Drive (${totalItems} live works).`
        : `${title} collection linked from Google Drive.`),
    tools: videos.length > 0 ? ["After Effects", "Premiere Pro", "Motion Graphics"] : ["Adobe Illustrator", "Adobe Photoshop", "Brand Design"],
    deliverables: [
      ...(images.length > 0 ? [`${images.length} Curated Visual Artworks`] : []),
      ...(videos.length > 0 ? [`${videos.length} Playable Video Reels`] : []),
    ],
    results: [
      ...(images.length > 0 ? [{ label: "Artworks", value: `${images.length}` }] : []),
      ...(videos.length > 0 ? [{ label: "Videos", value: `${videos.length}` }] : []),
      { label: "Sync", value: "Live Drive" },
    ],
    gallery: images,
    ...(videos.length > 0 ? { videos } : {}),
    liveLink: src.url || driveFolder(src.folderId),
    source: "drive",
  };
}

async function syncImageProject(
  base: DriveShowcaseProject,
  folderId: string,
  countLabel: string,
  keepHeroFirst = false
): Promise<DriveShowcaseProject> {
  const data = await fetchDriveFolderData(folderId);
  if (!data) return base;

  const liveGallery = buildLiveImageGallery(data.entries);
  if (liveGallery.length === 0) return base;

  const orderedGallery =
    keepHeroFirst && base.image && liveGallery.includes(base.image)
      ? [base.image, ...liveGallery.filter((u) => u !== base.image)]
      : liveGallery;

  return {
    ...base,
    image: orderedGallery[0],
    gallery: orderedGallery,
    results: [
      { label: countLabel, value: `${orderedGallery.length}` },
      ...(base.results.slice(1) ?? []),
    ],
  };
}

async function syncVideoProject(
  base: DriveShowcaseProject,
  folderId: string,
  countLabel: string
): Promise<DriveShowcaseProject> {
  const data = await fetchDriveFolderData(folderId);
  if (!data) return { ...base, gallery: [] };

  const knownTitles = new Map((base.videos ?? []).map((v) => [v.id, v.title]));
  const liveVideos = buildLiveVideoList(data.entries, knownTitles);
  if (liveVideos.length === 0) return { ...base, gallery: [] };

  const heroThumb =
    base.image && liveVideos.some((v) => v.thumbnailUrl === base.image)
      ? base.image
      : liveVideos[0].thumbnailUrl;

  return {
    ...base,
    image: heroThumb,
    gallery: [],
    videos: liveVideos,
    results: [
      { label: countLabel, value: `${liveVideos.length}` },
      ...(base.results.slice(1) ?? []),
    ],
  };
}

async function discoverExtraFolders(): Promise<DriveShowcaseProject[]> {
  const rootData = await fetchDriveFolderData(ROOT_WORK_FOLDER_ID);
  if (!rootData) return [];

  const extraFolders = rootData.entries.filter(
    (e) =>
      e.isFolder &&
      !IGNORED_ROOT_FOLDERS.has(e.id) &&
      e.title.trim().toLowerCase() !== "cv"
  );
  if (extraFolders.length === 0) return [];

  const settled = await Promise.all(
    extraFolders.map(async (folder): Promise<DriveShowcaseProject | null> => {
      const subData = await fetchDriveFolderData(folder.id);
      if (!subData || subData.entries.length === 0) return null;

      const images = buildLiveImageGallery(subData.entries);
      const videos = buildLiveVideoList(subData.entries, new Map());
      if (images.length === 0 && videos.length === 0) return null;

      const cover = images[0] || videos[0]?.thumbnailUrl;
      if (!cover) return null;

      const cleanTitle = folder.title.trim();
      const catId = inferCategory(cleanTitle, videos.length > images.length);
      const totalItems = images.length + videos.length;

      return {
        id: `drive-folder-${folder.id}`,
        title: cleanTitle,
        slug: slugifyFolder(cleanTitle, folder.id),
        image: cover,
        year: String(new Date().getFullYear()),
        catId,
        role: "Creative Designer & Visual Storyteller",
        client: "Live Google Drive Archive",
        overview: `${cleanTitle} showcase synced directly from Google Drive (${totalItems} creative assets).`,
        tools: ["Adobe Creative Cloud", "Visual Direction"],
        deliverables: [`${totalItems} Live Google Drive Assets`],
        results: [
          {
            label: videos.length > 0 ? "Clips & Works" : "Design Pieces",
            value: `${totalItems}`,
          },
          { label: "Sync", value: "Live Drive" },
        ],
        gallery: images,
        ...(videos.length > 0 ? { videos } : {}),
        liveLink: driveFolder(folder.id),
        source: "drive",
      };
    })
  );

  return settled.filter((p): p is DriveShowcaseProject => p !== null);
}

/**
 * Loads live Google Drive projects: any custom Drive links added via Admin appear first,
 * followed by the synced built-in My Work Drive collections and any newly discovered subfolders.
 */
export async function getLiveDrivePortfolioProjects(
  customSources: CustomDriveSource[] = []
): Promise<DriveShowcaseProject[]> {
  const enabledCustom = customSources.filter((s) => s.enabled);

  const [customProjects, montMarte, motion, aiAnim, social, cartoon, extras] =
    await Promise.all([
      Promise.all(enabledCustom.map(resolveCustomSourceToProject)),
      syncImageProject(montMarteProject, "1Sip8S-EbXy71jmIijvqJMaCXGgsAsfAk", "Brand Plates"),
      syncVideoProject(motionAnimationProject, "1L39aUis62S2VxBkDxA2YVIqJghM1fF9M", "Video Reels"),
      syncVideoProject(aiAnimationProject, "1_7D46IpltgCj0aLpFTYWgoj9_e7roxKc", "Episodes"),
      syncImageProject(socialMediaProject, "1kiWsJDxv0MwhK1065BdLTY9toPXqXsYO", "Design Pieces"),
      syncImageProject(
        cartoonIllustrationProject,
        "1NYciQEIQ29hLoi6VYIfLQLOa2xb5hEUi",
        "Artworks",
        true
      ),
      discoverExtraFolders(),
    ]);

  const validCustom = customProjects.filter(
    (p): p is DriveShowcaseProject => p !== null
  );

  return [
    ...validCustom,
    montMarte,
    motion,
    aiAnim,
    social,
    cartoon,
    ...extras,
    corporatePortfolioBookProject,
  ];
}

export function getBuiltInDriveSummary() {
  return drivePortfolioProjects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    catId: p.catId,
    liveLink: p.liveLink,
    image: p.image,
    countLabel: p.videos?.length
      ? `${p.videos.length} Videos`
      : p.pdfPreviewUrl
      ? "Interactive PDF"
      : `${p.gallery.length} Artworks`,
  }));
}

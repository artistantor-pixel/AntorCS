import {
  aiAnimationProject,
  cartoonIllustrationProject,
  corporatePortfolioBookProject,
  driveFolder,
  drivePreview,
  driveThumb,
  driveView,
  montMarteProject,
  motionAnimationProject,
  socialMediaProject,
  type DriveShowcaseProject,
  type DriveVideoItem,
} from "@/lib/driveData";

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

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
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
  // Replace opaque Facebook/CDN hash strings with a clean sequential title
  if (!cleaned || /^AQ[A-Za-z0-9_-]{20,}$/.test(cleaned) || cleaned.length > 48) {
    return `Motion Clip #${fallbackIndex + 1}`;
  }
  return cleaned;
}

function slugifyFolder(name: string, folderId: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base ? `drive-${base}` : `drive-${folderId.slice(0, 8)}`;
}

function inferCategory(folderName: string, hasVideos: boolean): string {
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

/** Fetches entries inside a public Google Drive folder via embeddedfolderview. */
async function fetchDriveFolderEntries(folderId: string): Promise<RawDriveEntry[] | null> {
  try {
    const res = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${folderId}#list`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AntorPortfolioSync/1.0)",
        },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return null;

    const html = await res.text();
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
    return entries;
  } catch (err) {
    console.warn(`Live Drive sync skipped for folder ${folderId}:`, err);
    return null;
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

async function syncImageProject(
  base: DriveShowcaseProject,
  folderId: string,
  countLabel: string,
  keepHeroFirst = false
): Promise<DriveShowcaseProject> {
  const entries = await fetchDriveFolderEntries(folderId);
  if (!entries) return base;

  const liveGallery = buildLiveImageGallery(entries);
  if (liveGallery.length === 0) return base;

  // Optionally preserve the curated cover at position 0 while including every new image cleanly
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
  const entries = await fetchDriveFolderEntries(folderId);
  if (!entries) return base;

  const knownTitles = new Map((base.videos ?? []).map((v) => [v.id, v.title]));
  const liveVideos = buildLiveVideoList(entries, knownTitles);
  if (liveVideos.length === 0) return base;

  const heroThumb =
    base.image && liveVideos.some((v) => v.thumbnailUrl === base.image)
      ? base.image
      : liveVideos[0].thumbnailUrl;

  return {
    ...base,
    image: heroThumb,
    gallery: liveVideos.map((v) => v.thumbnailUrl),
    videos: liveVideos,
    results: [
      { label: countLabel, value: `${liveVideos.length}` },
      ...(base.results.slice(1) ?? []),
    ],
  };
}

async function discoverExtraFolders(): Promise<DriveShowcaseProject[]> {
  const rootEntries = await fetchDriveFolderEntries(ROOT_WORK_FOLDER_ID);
  if (!rootEntries) return [];

  const extraFolders = rootEntries.filter(
    (e) =>
      e.isFolder &&
      !IGNORED_ROOT_FOLDERS.has(e.id) &&
      e.title.trim().toLowerCase() !== "cv"
  );
  if (extraFolders.length === 0) return [];

  const settled = await Promise.all(
    extraFolders.map(async (folder): Promise<DriveShowcaseProject | null> => {
      const children = await fetchDriveFolderEntries(folder.id);
      if (!children || children.length === 0) return null;

      const images = buildLiveImageGallery(children);
      const videos = buildLiveVideoList(children, new Map());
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
 * Loads live file lists directly from Antor's public Google Drive folders (cached 60s),
 * automatically discovering newly uploaded images, videos, and new root subfolders.
 * Falls back cleanly to the curated snapshot in driveData.ts on network errors.
 */
export async function getLiveDrivePortfolioProjects(): Promise<DriveShowcaseProject[]> {
  const [montMarte, motion, aiAnim, social, cartoon, extras] = await Promise.all([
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

  return [
    montMarte,
    motion,
    aiAnim,
    social,
    cartoon,
    ...extras,
    corporatePortfolioBookProject,
  ];
}

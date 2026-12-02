import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  getBuiltInDriveSummary,
  inspectDriveLink,
  parseDriveLink,
  inferCategory,
  type CustomDriveSource,
} from "@/lib/drive-sync";

export const dynamic = "force-dynamic";

const CONTENT_ID = "drive_sources";

function extractSources(data: unknown): CustomDriveSource[] {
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
}

async function readStoredSources(): Promise<CustomDriveSource[]> {
  try {
    const rec = await prisma.content.findUnique({ where: { id: CONTENT_ID } });
    return extractSources(rec?.data);
  } catch (err) {
    console.error("Failed reading drive_sources:", err);
    return [];
  }
}

async function persistSources(sources: CustomDriveSource[]): Promise<void> {
  const payload = JSON.parse(JSON.stringify({ sources })) as Prisma.InputJsonValue;
  await prisma.content.upsert({
    where: { id: CONTENT_ID },
    update: { data: payload },
    create: { id: CONTENT_ID, data: payload },
  });
  revalidatePath("/portfolio");
  revalidatePath("/");
}

export async function GET() {
  const sources = await readStoredSources();
  return NextResponse.json({
    sources,
    builtIn: getBuiltInDriveSummary(),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: string;
      url?: string;
      title?: string;
      catId?: string;
      client?: string;
      year?: string;
      role?: string;
      overview?: string;
    };

    const rawUrl = (body.url || "").trim();
    if (!rawUrl) {
      return NextResponse.json(
        { error: "Please paste a Google Drive link." },
        { status: 400 }
      );
    }

    const parsed = parseDriveLink(rawUrl);
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "Invalid Google Drive URL. Paste a Drive folder link (drive.google.com/drive/folders/...) or file link.",
        },
        { status: 400 }
      );
    }

    // Live preview mode before saving
    if (body.action === "preview") {
      const preview = await inspectDriveLink(rawUrl);
      return NextResponse.json({ ok: true, preview });
    }

    const preview = await inspectDriveLink(rawUrl);
    const existing = await readStoredSources();

    const detectedTitle =
      (body.title || "").trim() ||
      preview?.detectedTitle ||
      "Drive Portfolio Showcase";

    const chosenCat =
      (body.catId || "").trim() ||
      inferCategory(detectedTitle, (preview?.videoCount ?? 0) > (preview?.imageCount ?? 0));

    const duplicateIdx = existing.findIndex((s) => s.folderId === parsed.id);
    const entry: CustomDriveSource = {
      id: duplicateIdx >= 0 ? existing[duplicateIdx].id : `drive-${parsed.id}-${Date.now().toString(36)}`,
      folderId: parsed.id,
      kind: parsed.kind,
      url: parsed.canonicalUrl,
      title: detectedTitle,
      catId: chosenCat,
      client: (body.client || "").trim() || undefined,
      year: (body.year || "").trim() || String(new Date().getFullYear()),
      role: (body.role || "").trim() || undefined,
      overview: (body.overview || "").trim() || undefined,
      enabled: true,
      addedAt: duplicateIdx >= 0 ? existing[duplicateIdx].addedAt : new Date().toISOString(),
    };

    const updated =
      duplicateIdx >= 0
        ? existing.map((item, i) => (i === duplicateIdx ? entry : item))
        : [entry, ...existing];

    await persistSources(updated);

    return NextResponse.json({
      success: true,
      source: entry,
      preview,
      sources: updated,
    });
  } catch (err) {
    console.error("Failed saving Drive source:", err);
    return NextResponse.json(
      { error: "Failed to save Google Drive link." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as Partial<CustomDriveSource> & { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Source ID is required." }, { status: 400 });
    }

    const existing = await readStoredSources();
    const updated = existing.map((item) => {
      if (item.id !== body.id) return item;
      return {
        ...item,
        ...(typeof body.enabled === "boolean" ? { enabled: body.enabled } : {}),
        ...(typeof body.title === "string" && body.title.trim() ? { title: body.title.trim() } : {}),
        ...(typeof body.catId === "string" && body.catId.trim() ? { catId: body.catId.trim() } : {}),
        ...(typeof body.client === "string" ? { client: body.client.trim() || undefined } : {}),
        ...(typeof body.year === "string" ? { year: body.year.trim() || undefined } : {}),
        ...(typeof body.overview === "string" ? { overview: body.overview.trim() || undefined } : {}),
      };
    });

    await persistSources(updated);
    return NextResponse.json({ success: true, sources: updated });
  } catch (err) {
    console.error("Failed updating Drive source:", err);
    return NextResponse.json({ error: "Failed to update Drive source." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id query parameter." }, { status: 400 });
    }

    const existing = await readStoredSources();
    const updated = existing.filter((s) => s.id !== id);
    await persistSources(updated);

    return NextResponse.json({ success: true, sources: updated });
  } catch (err) {
    console.error("Failed deleting Drive source:", err);
    return NextResponse.json({ error: "Failed to delete Drive source." }, { status: 500 });
  }
}

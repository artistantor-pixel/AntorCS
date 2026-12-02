"use client";

import { useState } from "react";
import {
  Cloud,
  ExternalLink,
  Eye,
  FolderPlus,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Power,
  RefreshCw,
  Trash2,
  Video,
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Save,
  X,
} from "lucide-react";
import type { CustomDriveSource, DriveLinkPreview } from "@/lib/drive-sync";

export interface BuiltInDriveSummary {
  id: string;
  slug: string;
  title: string;
  catId: string;
  liveLink: string;
  image: string;
  countLabel: string;
}

const CATEGORIES = [
  "Branding",
  "Motion Design",
  "3D Animation",
  "Creative Direction",
  "UI/UX",
  "Social Media Design",
];

export default function AdminDriveSourcesTab({
  sources,
  builtIn,
  onSourcesChange,
  addToast,
}: {
  sources: CustomDriveSource[];
  builtIn: BuiltInDriveSummary[];
  onSourcesChange: (next: CustomDriveSource[]) => void;
  addToast: (msg: string, type: "success" | "error" | "info") => void;
}) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [catId, setCatId] = useState("");
  const [client, setClient] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [overview, setOverview] = useState("");

  const [preview, setPreview] = useState<DriveLinkPreview | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    catId: string;
    client: string;
    year: string;
    overview: string;
  } | null>(null);

  const handleInspect = async () => {
    if (!url.trim()) {
      addToast("Please paste a Google Drive link first.", "error");
      return;
    }
    setIsInspecting(true);
    try {
      const res = await fetch("/api/admin/drive-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview", url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Could not inspect this Drive link.", "error");
        setPreview(null);
        return;
      }
      setPreview(data.preview);
      if (data.preview?.detectedTitle && !title.trim()) {
        setTitle(data.preview.detectedTitle);
      }
      if (data.preview?.warning) {
        addToast(data.preview.warning, "info");
      } else {
        addToast("Drive folder scanned successfully!", "success");
      }
    } catch {
      addToast("Network error while inspecting Drive link.", "error");
    } finally {
      setIsInspecting(false);
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      addToast("Please paste a Google Drive link first.", "error");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/drive-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          title: title.trim(),
          catId: catId.trim(),
          client: client.trim(),
          year: year.trim(),
          overview: overview.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || "Failed to add Drive link.", "error");
        return;
      }
      onSourcesChange(data.sources || []);
      setUrl("");
      setTitle("");
      setCatId("");
      setClient("");
      setOverview("");
      setPreview(null);
      addToast(
        `Added "${data.source?.title || "Drive Showcase"}" to your Works section!`,
        "success"
      );
    } catch {
      addToast("Network error saving Drive link.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (source: CustomDriveSource) => {
    try {
      const res = await fetch("/api/admin/drive-sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: source.id, enabled: !source.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      onSourcesChange(data.sources || []);
      addToast(
        `${source.title} is now ${!source.enabled ? "visible in Works" : "hidden"}.`,
        "success"
      );
    } catch {
      addToast("Failed to update visibility.", "error");
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editDraft) return;
    try {
      const res = await fetch("/api/admin/drive-sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...editDraft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      onSourcesChange(data.sources || []);
      setEditingId(null);
      setEditDraft(null);
      addToast("Drive showcase details updated!", "success");
    } catch {
      addToast("Failed to update details.", "error");
    }
  };

  const handleDelete = async (source: CustomDriveSource) => {
    if (!confirm(`Remove "${source.title}" from your Works section?`)) return;
    try {
      const res = await fetch(`/api/admin/drive-sources?id=${encodeURIComponent(source.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      onSourcesChange(data.sources || []);
      addToast(`Removed "${source.title}".`, "success");
    } catch {
      addToast("Failed to remove Drive link.", "error");
    }
  };

  const handleForceRevalidate = async () => {
    addToast("Refreshing live Drive works cache...", "info");
    try {
      await fetch("/api/revalidate", { method: "POST" });
      addToast("Works page refreshed with latest Drive files!", "success");
    } catch {
      addToast("Works cache refresh attempted.", "info");
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-[#E2E8F0] pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-brand-red bg-brand-red/10 px-3 py-1 rounded-full mb-2">
            <Cloud size={12} /> Live Google Drive Portfolio Sync
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827] font-serif">
            Google Drive Works Manager
          </h2>
          <p className="text-[#6B7280] text-xs font-semibold mt-1">
            Paste any public Google Drive folder (or file) link below — images &amp; videos inside it appear automatically in your Works section.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleForceRevalidate}
            className="bg-white border border-[#E2E8F0] hover:border-brand-red/40 text-[#111827] px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 text-xs shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw size={14} className="text-brand-red" /> Refresh Live Cache
          </button>
          <a
            href="/portfolio"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#111827] hover:bg-brand-red text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 text-xs shadow-sm transition-all"
          >
            <Eye size={14} /> View Works Page
          </a>
        </div>
      </div>

      {/* Add Any Drive Link Card */}
      <form
        onSubmit={handleAddSource}
        className="bg-white border border-[#E2E8F0] rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center shrink-0">
              <FolderPlus size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#111827]">
                Connect a New Google Drive Link
              </h3>
              <p className="text-xs text-[#6B7280]">
                Make sure sharing in Google Drive is set to{" "}
                <span className="font-bold text-[#111827]">&quot;Anyone with the link can view&quot;</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Link URL Row */}
        <div className="space-y-2">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            Google Drive Folder or File URL *
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <LinkIcon
                size={15}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
              />
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-2xl pl-11 pr-4 py-3 text-xs text-[#111827] font-mono outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleInspect}
              disabled={isInspecting || !url.trim()}
              className="px-5 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-xs font-bold text-[#111827] flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isInspecting ? (
                <>
                  <Loader2 size={14} className="animate-spin text-brand-red" /> Scanning...
                </>
              ) : (
                <>
                  <RefreshCw size={14} className="text-brand-red" /> Scan &amp; Preview
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Scan Preview Result */}
        {preview && (
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              preview.warning
                ? "bg-amber-50/70 border-amber-200"
                : "bg-emerald-50/60 border-emerald-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {preview.warning ? (
                  <AlertTriangle size={18} className="text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                )}
                <div>
                  <p className="text-sm font-bold text-[#111827]">{preview.detectedTitle}</p>
                  <p className="text-xs text-[#4B5563]">
                    {preview.warning
                      ? preview.warning
                      : `Detected ${preview.imageCount} image${preview.imageCount === 1 ? "" : "s"} & ${preview.videoCount} playable video${preview.videoCount === 1 ? "" : "s"}${preview.isPdf ? " (PDF Document)" : ""}.`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#111827]">
                  <ImageIcon size={12} className="text-brand-red" /> {preview.imageCount}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#111827]">
                  <Video size={12} className="text-blue-600" /> {preview.videoCount}
                </span>
              </div>
            </div>

            {preview.sampleThumbs.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {preview.sampleThumbs.map((thumb, idx) => (
                  <div
                    key={idx}
                    className="aspect-square rounded-xl overflow-hidden bg-white border border-[#E2E8F0]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={`Preview ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Optional Metadata Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Showcase Title (Auto if blank)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Packaging & Box Design 2026"
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-xl px-3.5 py-2.5 text-xs text-[#111827] outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Category (Auto if blank)
            </label>
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-xl px-3.5 py-2.5 text-xs text-[#111827] outline-none"
            >
              <option value="">Auto Detect Category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Client / Context
            </label>
            <input
              type="text"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="e.g. Studio / Commercial Client"
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-xl px-3.5 py-2.5 text-xs text-[#111827] outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Year
            </label>
            <input
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="2026"
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-xl px-3.5 py-2.5 text-xs text-[#111827] font-mono outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Short Description (Optional)
            </label>
            <input
              type="text"
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="Briefly describe the works inside this Drive folder..."
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-brand-red rounded-xl px-3.5 py-2.5 text-xs text-[#111827] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSaving || !url.trim()}
            className="bg-brand-red hover:bg-blood-red text-white px-7 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(234,63,64,0.25)] transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Syncing Link...
              </>
            ) : (
              <>
                <FolderPlus size={14} /> Add to Works Section
              </>
            )}
          </button>
        </div>
      </form>

      {/* Connected Custom Drive Links */}
      <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#111827] font-serif">
              Your Added Google Drive Links ({sources.length})
            </h3>
            <p className="text-xs text-[#6B7280]">
              Any public file uploaded inside these Drive folders updates live on your Works page.
            </p>
          </div>
        </div>

        {sources.length === 0 ? (
          <div className="border-2 border-dashed border-[#E2E8F0] rounded-2xl py-10 px-6 text-center space-y-2">
            <Cloud size={28} className="mx-auto text-[#9CA3AF]" />
            <p className="text-sm font-bold text-[#111827]">No custom Drive links added yet</p>
            <p className="text-xs text-[#6B7280] max-w-md mx-auto">
              Paste any Google Drive folder link above to instantly showcase its artworks and videos on your website.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((src) => {
              const isEditing = editingId === src.id && editDraft;
              return (
                <div
                  key={src.id}
                  className={`rounded-2xl border p-5 transition-all space-y-4 ${
                    src.enabled
                      ? "bg-[#F8FAFC] border-[#E2E8F0]"
                      : "bg-[#F8FAFC]/50 border-[#E2E8F0]/70 opacity-65"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editDraft.title}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, title: e.target.value })
                        }
                        className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs font-bold text-[#111827]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={editDraft.catId}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, catId: e.target.value })
                          }
                          className="bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#111827]"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editDraft.year}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, year: e.target.value })
                          }
                          placeholder="Year"
                          className="bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#111827]"
                        />
                      </div>
                      <input
                        type="text"
                        value={editDraft.overview}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, overview: e.target.value })
                        }
                        placeholder="Short description..."
                        className="w-full bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#111827]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditDraft(null);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-xs font-bold text-[#6B7280] flex items-center gap-1 cursor-pointer"
                        >
                          <X size={12} /> Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(src.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-brand-red text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Save size={12} /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-red/10 text-brand-red">
                              {src.catId}
                            </span>
                            <span className="text-[10px] font-mono text-[#6B7280]">
                              {src.year || "2026"}
                            </span>
                          </div>
                          <h4 className="text-base font-bold text-[#111827] truncate">
                            {src.title}
                          </h4>
                          <p className="text-[11px] font-mono text-[#6B7280] truncate mt-0.5">
                            {src.url}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggle(src)}
                          title={src.enabled ? "Visible on Works page" : "Hidden"}
                          className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                            src.enabled
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700"
                              : "bg-white border-[#E2E8F0] text-[#9CA3AF]"
                          }`}
                        >
                          <Power size={13} />
                          <span>{src.enabled ? "Live" : "Paused"}</span>
                        </button>
                      </div>

                      {src.overview && (
                        <p className="text-xs text-[#4B5563] line-clamp-2">{src.overview}</p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B5563] hover:text-brand-red transition-colors"
                        >
                          <ExternalLink size={12} /> Open Folder in Drive
                        </a>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(src.id);
                              setEditDraft({
                                title: src.title,
                                catId: src.catId,
                                client: src.client || "",
                                year: src.year || "",
                                overview: src.overview || "",
                              });
                            }}
                            className="p-2 rounded-xl bg-white border border-[#E2E8F0] hover:border-brand-red text-[#4B5563] hover:text-brand-red cursor-pointer"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(src)}
                            className="p-2 rounded-xl bg-white border border-[#E2E8F0] hover:border-red-500 text-red-500 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Core Built-In Drive Collections Reference */}
      <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#111827] font-serif">
            Core &quot;My Work&quot; Drive Collections (Auto-Synced)
          </h3>
          <p className="text-xs text-[#6B7280]">
            Your main Google Drive folders that automatically sync new uploads every 60 seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {builtIn.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex items-center gap-3.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover bg-white border border-[#E2E8F0] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-brand-red block">
                  {item.catId} · {item.countLabel}
                </span>
                <p className="text-xs font-bold text-[#111827] truncate">{item.title}</p>
                <div className="flex items-center gap-3 mt-1">
                  <a
                    href={`/portfolio/${item.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold text-[#4B5563] hover:text-brand-red"
                  >
                    View on Site
                  </a>
                  <a
                    href={item.liveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold text-[#6B7280] hover:text-brand-red"
                  >
                    Drive Folder
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

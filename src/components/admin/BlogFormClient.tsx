"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Columns2,
  Images,
  LayoutTemplate,
  Pencil,
  Plus,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import type { BlogPost } from "@/lib/db/schema";
import { uploadFile } from "@/lib/upload-client";
import { slugify } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";

const LAST_AUTHOR_KEY = "shopos_last_blog_author";

interface BlogBlock {
  id: string;
  kind: "text" | "split" | "gallery" | "callout";
  heading: string;
  body: string;
  images: string[];
  side: "right" | "left";
  gap: "sm" | "md" | "lg";
  fit: "contain" | "cover";
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function compileBlocksToHtml(blocks: BlogBlock[]): string {
  return blocks
    .map((b) => {
      const gapClass = `blog-gap-${b.gap}`;
      const fitClass = b.fit === "cover" ? "blog-media-frame blog-media-cover" : "blog-media-frame";
      const headingHtml = b.heading.trim() ? `<h2>${escapeHtmlText(b.heading.trim())}</h2>` : "";
      const bodyParas = b.body
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtmlText(p).replace(/\n/g, "<br/>")}</p>`)
        .join("");

      if (b.kind === "text") {
        return `<div class="blog-section">${headingHtml}${bodyParas}</div>`;
      }
      if (b.kind === "callout") {
        return `<div class="blog-callout">${headingHtml}${bodyParas}</div>`;
      }
      if (b.kind === "gallery") {
        const imgsHtml = b.images
          .map(
            (url) =>
              `<div class="${fitClass}"><img src="${escapeHtmlText(url)}" alt="Blog image" /></div>`
          )
          .join("");
        return `${headingHtml}<div class="blog-gallery-row ${gapClass}">${imgsHtml}</div>${bodyParas}`;
      }
      // split
      const splitClass =
        b.side === "left" ? `blog-split blog-split-reverse ${gapClass}` : `blog-split ${gapClass}`;
      const imgsHtml = b.images
        .map(
          (url) =>
            `<div class="${fitClass}"><img src="${escapeHtmlText(url)}" alt="Blog image" /></div>`
        )
        .join("");
      return `<div class="${splitClass}"><div>${headingHtml}${bodyParas}</div><div class="blog-gallery-row ${gapClass}">${imgsHtml}</div></div>`;
    })
    .join("\n");
}

interface Props {
  post?: BlogPost;
}

export function BlogFormClient({ post }: Props) {
  const router = useRouter();
  const isEdit = !!post;

  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string>(post?.coverImageUrl || "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(post?.slug));
  const [authorName, setAuthorName] = useState(post?.authorName ?? "Store Editorial");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? true);
  const [editorMode, setEditorMode] = useState<"builder" | "html">("html");
  const [blocks, setBlocks] = useState<BlogBlock[]>([]);

  function openModal() {
    setErrorMsg(null);
    if (post) {
      setTitle(post.title);
      setSlug(post.slug);
      setSlugManuallyEdited(true);
      setAuthorName(post.authorName);
      setExcerpt(post.excerpt ?? "");
      setContent(post.content ?? "");
      setCoverImagePreview(post.coverImageUrl ?? "");
      setCoverImageFile(null);
      setIsPublished(post.isPublished);
      setEditorMode("html");
      setBlocks([]);
    } else {
      setTitle("");
      setSlug("");
      setSlugManuallyEdited(false);
      setExcerpt("");
      setContent("");
      setCoverImagePreview("");
      setCoverImageFile(null);
      setIsPublished(true);
      setEditorMode("builder");
      setBlocks([
        {
          id: `blk-${Date.now()}`,
          kind: "split",
          heading: "",
          body: "",
          images: [],
          side: "right",
          gap: "md",
          fit: "contain",
        },
      ]);
      try {
        const savedAuthor = localStorage.getItem(LAST_AUTHOR_KEY);
        if (savedAuthor) setAuthorName(savedAuthor);
      } catch {
        // ignore storage errors
      }
    }
    setIsOpen(true);
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugManuallyEdited) {
      setSlug(slugify(val));
    }
  }

  function addBlock(kind: BlogBlock["kind"]) {
    setBlocks((prev) => [
      ...prev,
      {
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        heading: "",
        body: "",
        images: [],
        side: "right",
        gap: "md",
        fit: "contain",
      },
    ]);
  }

  function updateBlock(id: string, patch: Partial<BlogBlock>) {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function moveBlock(idx: number, dir: -1 | 1) {
    setBlocks((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  async function uploadBlockImages(blockId: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (const f of Array.from(files)) {
        const res = await uploadFile(f, "product");
        uploadedUrls.push(res.url);
      }
      setBlocks((prev) =>
        prev.map((b) =>
          b.id === blockId ? { ...b, images: [...b.images, ...uploadedUrls] } : b
        )
      );
    } catch {
      setErrorMsg("Block image upload failed");
    } finally {
      setUploadingImage(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      let finalImageUrl = coverImagePreview;

      if (coverImageFile) {
        setUploadingImage(true);
        try {
          const udata = await uploadFile(coverImageFile, "product");
          finalImageUrl = udata.url;
        } catch {
          setErrorMsg("Image upload failed");
          setIsSaving(false);
          setUploadingImage(false);
          return;
        }
        setUploadingImage(false);
      }

      const finalContent =
        editorMode === "builder" && blocks.length > 0
          ? compileBlocksToHtml(blocks)
          : content;

      if (!finalContent.trim()) {
        setErrorMsg("Please add some content or blocks before saving.");
        setIsSaving(false);
        return;
      }

      const cleanAuthor = authorName.trim() || "Store Editorial";
      try {
        localStorage.setItem(LAST_AUTHOR_KEY, cleanAuthor);
      } catch {
        // ignore storage errors
      }

      const finalSlug = slugify(slug.trim() || title.trim()) || `post-${Date.now()}`;
      const data = {
        title: title.trim(),
        slug: finalSlug,
        excerpt: excerpt.trim(),
        content: finalContent,
        coverImageUrl: finalImageUrl,
        authorName: cleanAuthor,
        isPublished,
        publishedAt: isPublished
          ? post?.publishedAt
            ? new Date(post.publishedAt).toISOString()
            : new Date().toISOString()
          : null,
      };

      const url = isEdit ? `/api/blog/${post.id}` : "/api/blog";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Failed to save post");
      }
      setIsOpen(false);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save post");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {isEdit ? (
        <button
          type="button"
          onClick={openModal}
          aria-label="Edit post"
          className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors shadow-sm"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="btn-primary text-sm px-4 py-2 flex items-center gap-1.5 shadow-brand/20"
        >
          <Plus className="w-4 h-4" /> Add Post
        </button>
      )}

      {isOpen && (
        <Modal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          title={isEdit ? "Edit Blog Post" : "New Blog Post"}
          size="xl"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Title *</label>
                <input
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  required
                  placeholder="e.g. Summer Style Guide 2026"
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">
                  Slug (Auto-created)
                </label>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="auto-generated-from-title"
                  className="input w-full font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Author Name *</label>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  required
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Cover Image</label>
                <div className="relative w-full h-12 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden hover:border-accent bg-surface cursor-pointer group">
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setCoverImageFile(f);
                        setCoverImagePreview(URL.createObjectURL(f));
                      }
                    }}
                  />
                  {coverImagePreview ? (
                    <div className="absolute inset-0 flex items-center justify-between px-3">
                      <img src={coverImagePreview} alt="Preview" className="h-8 w-8 object-contain rounded-md bg-white" />
                      <span className="text-xs font-bold text-brand bg-white/90 px-2 py-1 rounded">Change</span>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-muted group-hover:text-accent">Upload Cover Image</span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-brand mb-1">Excerpt (Short description)</label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="input w-full h-16"
              />
            </div>

            {/* Mode Switcher: Visual Layout Builder vs HTML */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold text-brand">Article Layout &amp; Content *</label>
                <div className="inline-flex rounded-xl bg-glass border border-border p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setEditorMode("builder")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors ${
                      editorMode === "builder" ? "bg-accent text-white" : "text-muted hover:text-text"
                    }`}
                  >
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    Visual Builder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editorMode === "builder" && blocks.length > 0) {
                        setContent(compileBlocksToHtml(blocks));
                      }
                      setEditorMode("html");
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors ${
                      editorMode === "html" ? "bg-accent text-white" : "text-muted hover:text-text"
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    HTML Mode
                  </button>
                </div>
              </div>

              {editorMode === "builder" ? (
                <div className="space-y-3 p-3 sm:p-4 rounded-2xl border border-border bg-glass">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => addBlock("split")}
                      className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                    >
                      <Columns2 className="w-3.5 h-3.5 text-accent" /> Text + Image(s) Split
                    </button>
                    <button
                      type="button"
                      onClick={() => addBlock("gallery")}
                      className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                    >
                      <Images className="w-3.5 h-3.5 text-accent" /> Image Row (with Gap)
                    </button>
                    <button
                      type="button"
                      onClick={() => addBlock("text")}
                      className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                    >
                      <Type className="w-3.5 h-3.5 text-accent" /> Text Block
                    </button>
                    <button
                      type="button"
                      onClick={() => addBlock("callout")}
                      className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-accent" /> Callout Box
                    </button>
                  </div>

                  {blocks.length === 0 ? (
                    <p className="text-xs text-muted py-4 text-center">
                      Add a layout block above or switch to HTML Mode.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {blocks.map((blk, idx) => (
                        <div
                          key={blk.id}
                          className="p-3 rounded-xl border border-border bg-surface space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-brand uppercase">
                              {idx + 1}. {blk.kind === "split" ? "Split (Text + Images)" : blk.kind === "gallery" ? "Image Row" : blk.kind}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {(blk.kind === "split" || blk.kind === "gallery") && (
                                <>
                                  {blk.kind === "split" && (
                                    <select
                                      value={blk.side}
                                      onChange={(e) =>
                                        updateBlock(blk.id, { side: e.target.value as "left" | "right" })
                                      }
                                      className="text-[11px] font-semibold px-2 py-1 rounded border border-border bg-card-bg"
                                    >
                                      <option value="right">Images Right / Text Left</option>
                                      <option value="left">Images Left / Text Right</option>
                                    </select>
                                  )}
                                  <select
                                    value={blk.gap}
                                    onChange={(e) =>
                                      updateBlock(blk.id, { gap: e.target.value as "sm" | "md" | "lg" })
                                    }
                                    className="text-[11px] font-semibold px-2 py-1 rounded border border-border bg-card-bg"
                                  >
                                    <option value="sm">Gap: Small</option>
                                    <option value="md">Gap: Medium</option>
                                    <option value="lg">Gap: Large</option>
                                  </select>
                                  <select
                                    value={blk.fit}
                                    onChange={(e) =>
                                      updateBlock(blk.id, { fit: e.target.value as "contain" | "cover" })
                                    }
                                    className="text-[11px] font-semibold px-2 py-1 rounded border border-border bg-card-bg"
                                  >
                                    <option value="contain">Fit Full</option>
                                    <option value="cover">Fill Crop</option>
                                  </select>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, -1)}
                                className="p-1 text-muted hover:text-brand"
                                aria-label="Move block up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, 1)}
                                className="p-1 text-muted hover:text-brand"
                                aria-label="Move block down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setBlocks((p) => p.filter((x) => x.id !== blk.id))}
                                className="p-1 text-danger hover:bg-danger/10 rounded"
                                aria-label="Remove block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={blk.heading}
                            onChange={(e) => updateBlock(blk.id, { heading: e.target.value })}
                            placeholder="Section heading (optional)…"
                            className="input w-full text-xs py-1.5"
                          />
                          <textarea
                            value={blk.body}
                            onChange={(e) => updateBlock(blk.id, { body: e.target.value })}
                            placeholder="Write paragraph text for this section…"
                            rows={3}
                            className="input w-full text-xs"
                          />

                          {(blk.kind === "split" || blk.kind === "gallery") && (
                            <div className="space-y-2">
                              <label className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-card-bg hover:border-accent cursor-pointer">
                                <Upload className="w-3.5 h-3.5 text-accent" />
                                <span>Add Image(s) to Block</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => uploadBlockImages(blk.id, e.target.files)}
                                />
                              </label>
                              {blk.images.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {blk.images.map((imgUrl, iIdx) => (
                                    <div key={iIdx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-border bg-white">
                                      <img src={imgUrl} alt="" className="w-full h-full object-contain p-0.5" />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(blk.id, {
                                            images: blk.images.filter((_, idx2) => idx2 !== iIdx),
                                          })
                                        }
                                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-danger text-white text-[10px] flex items-center justify-center"
                                        aria-label="Remove image"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  className="input w-full h-44 font-mono text-sm"
                />
              )}
            </div>

            <label className="flex items-center gap-2.5 bg-glass p-4 rounded-xl border border-border cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-5 h-5 accent-brand rounded"
              />
              <div>
                <span className="font-bold text-brand block text-sm">
                  Publish this post publicly
                </span>
                <span className="text-[11px] text-muted">
                  Uncheck to save as Draft (only visible in Admin).
                </span>
              </div>
            </label>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs font-semibold text-danger">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
              <button type="button" onClick={() => setIsOpen(false)} className="btn-secondary h-11 px-6">
                Cancel
              </button>
              <button type="submit" disabled={isSaving || uploadingImage} className="btn-primary h-11 px-8 shadow-md">
                {uploadingImage ? "Uploading Image..." : isSaving ? "Saving..." : isEdit ? "Update Post" : "Create Post"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

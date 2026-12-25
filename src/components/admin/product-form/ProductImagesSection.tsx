"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2, SlidersHorizontal, Trash2, Upload, X } from "lucide-react";
import { uploadFile } from "@/lib/upload-client";

export interface ProductImageItem {
  url: string;
  publicId: string;
  alt: string;
  isCover: boolean;
  color?: string;
  colors?: string[];
  fit?: "contain" | "cover";
  aspect?: "square" | "portrait" | "landscape";
  position?: "center" | "top" | "bottom";
  scale?: number;
}

const PRESET_COLORS = [
  "Black",
  "White",
  "Red",
  "Blue",
  "Green",
  "Navy",
  "Grey",
  "Brown",
  "Pink",
  "Beige",
  "Gold",
];

const POSITION_CLASSES: Record<"center" | "top" | "bottom", string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
};

export function getImageColors(img: ProductImageItem): string[] {
  const list = Array.isArray(img.colors) ? [...img.colors] : [];
  if (img.color && !list.some((c) => c.toLowerCase() === img.color!.toLowerCase())) {
    list.unshift(img.color);
  }
  return list;
}

interface ProductImagesSectionProps {
  images: ProductImageItem[];
  onChange: React.Dispatch<React.SetStateAction<ProductImageItem[]>>;
  onColorTagged?: (color: string) => void;
}

export function ProductImagesSection({
  images,
  onChange,
  onColorTagged,
}: ProductImagesSectionProps) {
  const [uploadingCount, setUploadingCount] = useState(0);
  const [customMode, setCustomMode] = useState<Record<number, boolean>>({});
  const [customInputs, setCustomInputs] = useState<Record<number, string>>({});
  const [openAdjustIdx, setOpenAdjustIdx] = useState<number | null>(null);

  function removeImage(indexToRemove: number) {
    onChange((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      if (updated.length > 0 && !updated.find((i) => i.isCover)) {
        updated[0] = { ...updated[0], isCover: true };
      }
      return updated;
    });
  }

  function setCoverImage(indexToMakeCover: number) {
    onChange((prev) =>
      prev.map((img, idx) => ({
        ...img,
        isCover: idx === indexToMakeCover,
      }))
    );
  }

  function updateImage(index: number, patch: Partial<ProductImageItem>) {
    onChange((prev) =>
      prev.map((img, idx) => (idx === index ? { ...img, ...patch } : img))
    );
  }

  function setPrimaryOrAddColor(index: number, colorName: string) {
    const clean = colorName.trim();
    if (!clean) {
      updateImage(index, { color: undefined, colors: [] });
      return;
    }
    onChange((prev) =>
      prev.map((img, idx) => {
        if (idx !== index) return img;
        const current = getImageColors(img);
        const nextColors = current.some((c) => c.toLowerCase() === clean.toLowerCase())
          ? current
          : [...current, clean];
        return {
          ...img,
          color: nextColors[0],
          colors: nextColors,
        };
      })
    );
    onColorTagged?.(clean);
  }

  function removeColorTag(index: number, colorToRemove: string) {
    onChange((prev) =>
      prev.map((img, idx) => {
        if (idx !== index) return img;
        const nextColors = getImageColors(img).filter(
          (c) => c.toLowerCase() !== colorToRemove.toLowerCase()
        );
        return {
          ...img,
          colors: nextColors,
          color: nextColors[0] || undefined,
        };
      })
    );
  }

  return (
    <div className="col-span-2 space-y-3 p-4 bg-surface rounded-xl border border-border">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div>
          <h3 className="font-bold text-sm text-brand">Product Images</h3>
          <p className="text-[11px] text-muted">
            Select a color from the dropdown (auto-syncs to variants) &amp; adjust size/fit if needed.
          </p>
        </div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          id="product-image-upload"
          className="hidden"
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;
            setUploadingCount(files.length);
            for (const file of files) {
              if (file.size > 5 * 1024 * 1024) {
                alert(`"${file.name}" is too large (max 5 MB)`);
                setUploadingCount((c) => Math.max(0, c - 1));
                continue;
              }
              try {
                const data = await uploadFile(file, "product");
                onChange((prev) => [
                  ...prev,
                  {
                    url: data.url,
                    publicId: data.publicId,
                    alt: "",
                    isCover: prev.length === 0,
                    fit: "contain",
                    position: "center",
                    scale: 100,
                    colors: [],
                  },
                ]);
              } catch (err) {
                alert(
                  "Upload failed: " +
                    (err instanceof Error ? err.message : "check your connection")
                );
              } finally {
                setUploadingCount((c) => Math.max(0, c - 1));
              }
            }
            e.target.value = "";
          }}
        />
        <label
          htmlFor="product-image-upload"
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-border bg-card-bg hover:border-accent transition-colors cursor-pointer font-semibold"
        >
          {uploadingCount > 0 ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
              <span>Uploading ({uploadingCount})…</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5 text-accent" />
              <span>Upload Images</span>
            </>
          )}
        </label>
      </div>

      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 mt-2">
          {images.map((img, idx) => {
            const fitMode = img.fit ?? "contain";
            const position = img.position ?? "center";
            const scale = img.scale ?? 100;
            const taggedColors = getImageColors(img);
            const isCustom = Boolean(customMode[idx]);
            const isAdjusting = openAdjustIdx === idx;

            return (
              <div
                key={img.publicId || idx}
                className={`p-2 rounded-xl border bg-card-bg space-y-2 ${
                  img.isCover ? "border-accent" : "border-border"
                }`}
              >
                {/* Consistent aspect-square preview box */}
                <div className="relative group aspect-square rounded-lg overflow-hidden bg-white border border-border/50 flex items-center justify-center">
                  <Image
                    src={img.url}
                    alt={img.alt || `Product Image ${idx + 1}`}
                    fill
                    style={{ transform: `scale(${scale / 100})` }}
                    className={`transition-transform duration-200 ${POSITION_CLASSES[position]} ${
                      fitMode === "contain" ? "object-contain p-1.5" : "object-cover"
                    }`}
                    sizes="180px"
                  />
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center gap-1.5">
                    {!img.isCover && (
                      <button
                        type="button"
                        onClick={() => setCoverImage(idx)}
                        className="text-[10px] bg-surface text-text px-2.5 py-1 rounded font-semibold"
                      >
                        Make Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="inline-flex items-center gap-1 text-[10px] bg-danger text-white px-2.5 py-1 rounded font-semibold"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                  {img.isCover && (
                    <div className="absolute top-1.5 left-1.5 bg-accent text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                      Cover
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpenAdjustIdx(isAdjusting ? null : idx)}
                    title="Adjust image size & fit"
                    className={`absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      isAdjusting
                        ? "bg-accent text-white"
                        : "bg-black/70 text-white hover:bg-black/85"
                    }`}
                  >
                    <SlidersHorizontal className="w-2.5 h-2.5" />
                    <span>Adjust</span>
                  </button>
                </div>

                {/* Clean Color Dropdown */}
                <div className="space-y-1.5">
                  <select
                    value={isCustom ? "__custom__" : taggedColors[0] ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__custom__") {
                        setCustomMode((p) => ({ ...p, [idx]: true }));
                        return;
                      }
                      setCustomMode((p) => ({ ...p, [idx]: false }));
                      if (val === "") {
                        setPrimaryOrAddColor(idx, "");
                      } else {
                        setPrimaryOrAddColor(idx, val);
                      }
                    }}
                    aria-label="Image color"
                    className="select text-xs py-1.5 px-2.5 w-full"
                  >
                    <option value="">No color</option>
                    {PRESET_COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {taggedColors
                      .filter(
                        (tc) =>
                          !PRESET_COLORS.some(
                            (p) => p.toLowerCase() === tc.toLowerCase()
                          )
                      )
                      .map((custom) => (
                        <option key={custom} value={custom}>
                          {custom}
                        </option>
                      ))}
                    <option value="__custom__">+ Custom color…</option>
                  </select>

                  {isCustom && (
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={customInputs[idx] ?? ""}
                        onChange={(e) =>
                          setCustomInputs((p) => ({ ...p, [idx]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const val = (customInputs[idx] ?? "").trim();
                            if (val) setPrimaryOrAddColor(idx, val);
                            setCustomMode((p) => ({ ...p, [idx]: false }));
                            setCustomInputs((p) => ({ ...p, [idx]: "" }));
                          }
                        }}
                        placeholder="Type color name…"
                        className="flex-1 text-xs px-2 py-1 rounded border border-border bg-surface outline-none focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = (customInputs[idx] ?? "").trim();
                          if (val) setPrimaryOrAddColor(idx, val);
                          setCustomMode((p) => ({ ...p, [idx]: false }));
                          setCustomInputs((p) => ({ ...p, [idx]: "" }));
                        }}
                        className="px-2.5 py-1 rounded bg-accent text-white text-[11px] font-bold"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  {/* Compact pills only when image has color tags */}
                  {taggedColors.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {taggedColors.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent/10 text-brand border border-accent/20"
                        >
                          {c}
                          <button
                            type="button"
                            onClick={() => removeColorTag(idx, c)}
                            aria-label={`Remove ${c}`}
                            className="hover:text-danger"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Collapsible Size / Fit / Scale Controls */}
                {isAdjusting && (
                  <div className="p-2 rounded-lg bg-surface border border-border space-y-2 text-[11px] ubuntu-window-in">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-muted font-semibold">Fit</span>
                      <div className="inline-flex rounded-md border border-border bg-card-bg p-0.5">
                        {(["contain", "cover"] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => updateImage(idx, { fit: mode })}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              fitMode === mode
                                ? "bg-accent text-white"
                                : "text-muted hover:text-text"
                            }`}
                          >
                            {mode === "contain" ? "Fit Full" : "Fill Crop"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-muted font-semibold">Align</span>
                      <div className="inline-flex rounded-md border border-border bg-card-bg p-0.5">
                        {(
                          [
                            { id: "center", label: "Center" },
                            { id: "top", label: "Top" },
                            { id: "bottom", label: "Bottom" },
                          ] as const
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => updateImage(idx, { position: pos.id })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              position === pos.id
                                ? "bg-accent text-white"
                                : "text-muted hover:text-text"
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-muted font-semibold">Scale: {scale}%</span>
                        {scale !== 100 && (
                          <button
                            type="button"
                            onClick={() => updateImage(idx, { scale: 100 })}
                            className="text-[10px] text-accent font-semibold hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={70}
                        max={140}
                        step={5}
                        value={scale}
                        onChange={(e) =>
                          updateImage(idx, { scale: Number(e.target.value) })
                        }
                        className="w-full accent-accent h-1.5"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-6 border border-dashed border-border rounded-xl text-xs text-muted">
          No images uploaded yet. Upload one or more product photos above.
        </div>
      )}
    </div>
  );
}

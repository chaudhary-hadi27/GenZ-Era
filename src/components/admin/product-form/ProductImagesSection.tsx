"use client";

import Image from "next/image";
import { uploadFile } from "@/lib/upload-client";

export interface ProductImageItem {
  url: string;
  publicId: string;
  alt: string;
  isCover: boolean;
  color?: string;
}

const PRESET_COLORS = [
  "",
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
];

interface ProductImagesSectionProps {
  images: ProductImageItem[];
  onChange: React.Dispatch<React.SetStateAction<ProductImageItem[]>>;
}

export function ProductImagesSection({ images, onChange }: ProductImagesSectionProps) {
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

  function setImageColor(index: number, color: string) {
    onChange((prev) =>
      prev.map((img, idx) => (idx === index ? { ...img, color: color || undefined } : img))
    );
  }

  return (
    <div className="col-span-2 space-y-3 p-4 bg-surface rounded-xl border border-border">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div>
          <h3 className="font-bold text-sm text-brand">Product Images</h3>
          <p className="text-[11px] text-muted">
            Optionally tag each image with a color (or leave blank).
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
            for (const file of files) {
              if (file.size > 5 * 1024 * 1024) {
                alert(`"${file.name}" is too large (max 5 MB)`);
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
                  },
                ]);
              } catch (err) {
                alert(
                  "Upload failed: " +
                    (err instanceof Error ? err.message : "check your connection")
                );
              }
            }
            e.target.value = "";
          }}
        />
        <label
          htmlFor="product-image-upload"
          className="text-xs px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-glass transition-colors cursor-pointer font-semibold"
        >
          Upload Image
        </label>
      </div>

      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
          {images.map((img, idx) => (
            <div key={idx} className="space-y-1.5">
              <div
                className={`relative group aspect-square rounded-xl overflow-hidden border-2 ${
                  img.isCover ? "border-accent" : "border-border"
                }`}
              >
                <Image src={img.url} alt="Product Image" fill className="object-cover" />
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center items-center gap-2">
                  {!img.isCover && (
                    <button
                      type="button"
                      onClick={() => setCoverImage(idx)}
                      className="text-[10px] bg-surface text-main px-2 py-1 rounded font-semibold"
                    >
                      Make Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="text-[10px] bg-danger text-white px-2 py-1 rounded font-semibold"
                  >
                    Remove
                  </button>
                </div>
                {img.isCover && (
                  <div className="absolute top-1 left-1 bg-accent text-white text-[10px] px-1.5 rounded font-bold">
                    Cover
                  </div>
                )}
              </div>

              <select
                value={img.color ?? ""}
                onChange={(e) => setImageColor(idx, e.target.value)}
                aria-label="Image color tag"
                className="select text-[11px] py-1 px-2 w-full"
              >
                <option value="">No color</option>
                {PRESET_COLORS.filter(Boolean).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-muted py-4 text-center border-2 border-dashed border-border rounded-xl">
          No images uploaded yet.
        </div>
      )}
    </div>
  );
}

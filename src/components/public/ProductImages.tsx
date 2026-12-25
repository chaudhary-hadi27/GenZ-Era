"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

const EMPTY_SUBSCRIBE = () => () => {};

const COLOR_SWATCH_MAP: Record<string, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#10b981",
  black: "#1e293b",
  white: "#f8fafc",
  yellow: "#f59e0b",
  pink: "#ec4899",
  purple: "#8b5cf6",
  orange: "#f97316",
  grey: "#6b7280",
  gray: "#6b7280",
  navy: "#1e3a5f",
  brown: "#92400e",
  beige: "#e5d3b3",
  gold: "#d97706",
};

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

const POSITION_CLASS: Record<"center" | "top" | "bottom", string> = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
};

function getColorsForImage(img?: ProductImageItem): string[] {
  if (!img) return [];
  const list = Array.isArray(img.colors) ? [...img.colors] : [];
  if (img.color && !list.some((c) => c.toLowerCase() === img.color!.toLowerCase())) {
    list.unshift(img.color);
  }
  return list;
}

interface Props {
  images: ProductImageItem[];
  productName: string;
  selectedColor?: string;
  onSelectColor?: (color: string) => void;
}

export function ProductImages({
  images,
  productName,
  selectedColor,
  onSelectColor,
}: Props) {
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);
  const [active, setActive] = useState(0);
  const [prevSelectedColor, setPrevSelectedColor] = useState(selectedColor);
  const [hovering, setHovering] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const thumbStripRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Auto-scroll thumbnail strip horizontally so the selected color/image is always visible
  useEffect(() => {
    const el = thumbRefs.current[active];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [active]);

  // Sync active image when selectedColor changes externally (e.g., from VariantSelector)
  if (selectedColor !== prevSelectedColor) {
    setPrevSelectedColor(selectedColor);
    if (selectedColor) {
      const idx = images.findIndex((img) =>
        getColorsForImage(img).some(
          (c) => c.toLowerCase() === selectedColor.toLowerCase()
        )
      );
      if (idx >= 0) {
        setActive(idx);
      }
    }
  }

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && images.length > 1) {
        setActive((p) => (p + 1) % images.length);
        setZoomScale(1);
      }
      if (e.key === "ArrowLeft" && images.length > 1) {
        setActive((p) => (p - 1 + images.length) % images.length);
        setZoomScale(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxOpen, images.length]);

  const currentImage = images[active];
  const cover = currentImage?.url ?? "/images/placeholder.webp";
  const fitMode = currentImage?.fit ?? "contain";
  const positionMode = currentImage?.position ?? "center";
  const scaleFactor = (currentImage?.scale ?? 100) / 100;
  const activeColors = getColorsForImage(currentImage);

  // Unique color tags present across all images
  const colorEntries: Array<{ color: string; index: number }> = [];
  const seen = new Set<string>();
  images.forEach((img, idx) => {
    for (const c of getColorsForImage(img)) {
      if (!seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        colorEntries.push({ color: c, index: idx });
      }
    }
  });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  }

  function cycleZoom() {
    setZoomScale((z) => (z === 1 ? 2 : z === 2 ? 3 : 1));
  }

  const lightbox =
    lightboxOpen && mounted
      ? createPortal(
          <div className="fixed inset-0 z-[140] bg-black/92 flex flex-col">
            {/* Top Bar */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3 text-white border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold truncate">{productName}</span>
                {images.length > 1 && (
                  <span className="text-xs text-white/60 shrink-0">
                    {active + 1} / {images.length}
                  </span>
                )}
                {activeColors.length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white/15 text-white shrink-0">
                    {activeColors.join(", ")}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleZoom}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
                >
                  {zoomScale > 1 ? (
                    <ZoomOut className="w-4 h-4" />
                  ) : (
                    <ZoomIn className="w-4 h-4" />
                  )}
                  <span>{zoomScale}x</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false);
                    setZoomScale(1);
                  }}
                  aria-label="Close zoom view"
                  className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Zoomable Image */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto p-4">
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setActive((p) => (p - 1 + images.length) % images.length);
                    setZoomScale(1);
                  }}
                  aria-label="Previous image"
                  className="fixed left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <div
                onClick={cycleZoom}
                className="relative flex items-center justify-center cursor-zoom-in transition-transform duration-200"
                style={{
                  transform: `scale(${zoomScale})`,
                  transformOrigin: "center center",
                }}
              >
                <img
                  src={cover}
                  alt={currentImage?.alt || productName}
                  className="max-h-[78dvh] max-w-[92vw] object-contain rounded-lg select-none"
                />
              </div>

              {images.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setActive((p) => (p + 1) % images.length);
                    setZoomScale(1);
                  }}
                  aria-label="Next image"
                  className="fixed right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="shrink-0 flex items-center justify-center gap-2 px-4 py-3 border-t border-white/10 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={img.publicId || i}
                    type="button"
                    onClick={() => {
                      setActive(i);
                      setZoomScale(1);
                    }}
                    className={`relative w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 bg-white ${
                      i === active ? "border-accent" : "border-white/20 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || `View ${i + 1}`}
                      fill
                      className="object-contain p-0.5"
                      sizes="56px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-3">
      {/* Main Image with Desktop Hover Zoom & Click-to-Lightbox */}
      <div
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onMouseMove={handleMouseMove}
        onClick={() => {
          setZoomScale(1);
          setLightboxOpen(true);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLightboxOpen(true);
          }
        }}
        aria-label="Zoom product image"
        className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-border cursor-zoom-in group"
      >
        <Image
          src={cover}
          alt={currentImage?.alt || productName}
          fill
          priority
          style={{
            transformOrigin: `${origin.x}% ${origin.y}%`,
            transform: hovering ? `scale(${1.85 * scaleFactor})` : `scale(${scaleFactor})`,
          }}
          className={`transition-transform duration-200 ${POSITION_CLASS[positionMode]} ${
            fitMode === "contain" ? "object-contain p-3" : "object-cover"
          }`}
          sizes="(max-width: 1024px) 100vw, 50vw"
        />

        {activeColors.length > 0 && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold backdrop-blur-xs pointer-events-none">
            {activeColors.join(" · ")}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoomScale(1);
            setLightboxOpen(true);
          }}
          aria-label="Open fullscreen zoom"
          className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/70 text-white text-[11px] font-semibold hover:bg-black/85 transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" />
          <span>Zoom</span>
        </button>
      </div>

      {/* Image-tagged color quick-jump */}
      {colorEntries.length > 0 && !onSelectColor && (
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-xs font-semibold text-muted">Colors:</span>
          {colorEntries.map(({ color, index }) => {
            const swatch = COLOR_SWATCH_MAP[color.toLowerCase()] ?? color;
            const selected = activeColors.some(
              (c) => c.toLowerCase() === color.toLowerCase()
            );
            return (
              <button
                key={color}
                type="button"
                onClick={() => setActive(index)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold transition-all ${
                  selected
                    ? "border-accent bg-accent/10 text-brand"
                    : "border-border bg-surface text-muted hover:text-text"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/15"
                  style={{ backgroundColor: swatch }}
                />
                <span>{color}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Thumbnails with horizontal scroll controls */}
      {images.length > 1 && (
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => thumbStripRef.current?.scrollBy({ left: -160, behavior: "smooth" })}
            aria-label="Scroll thumbnails left"
            className="hidden sm:flex w-7 h-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-brand hover:border-accent/40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={thumbStripRef}
            className="flex gap-2 overflow-x-auto pb-1 scroll-smooth flex-1"
          >
            {images.map((img, i) => {
              const thumbFit = img.fit ?? "contain";
              const thumbPos = img.position ?? "center";
              const thumbColors = getColorsForImage(img);
              return (
                <button
                  key={img.publicId || i}
                  ref={(el) => {
                    thumbRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setActive(i);
                    if (onSelectColor && thumbColors[0]) {
                      onSelectColor(thumbColors[0]);
                    }
                  }}
                  className={`relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 bg-white transition-all ${
                    i === active
                      ? "border-accent ring-1 ring-accent/40"
                      : "border-border hover:border-accent/40"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt || `View ${i + 1}`}
                    fill
                    loading="lazy"
                    className={`${POSITION_CLASS[thumbPos]} ${
                      thumbFit === "contain" ? "object-contain p-1" : "object-cover"
                    }`}
                    sizes="64px"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => thumbStripRef.current?.scrollBy({ left: 160, behavior: "smooth" })}
            aria-label="Scroll thumbnails right"
            className="hidden sm:flex w-7 h-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-brand hover:border-accent/40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {lightbox}
    </div>
  );
}

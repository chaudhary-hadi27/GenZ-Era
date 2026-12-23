"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Check, Search } from "lucide-react";

interface LogoCropModalProps {
  file: File;
  onCrop: (croppedFile: File) => void;
  onCancel: () => void;
}

export function LogoCropModal({ file, onCrop, onCancel }: LogoCropModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imgLoaded, setImgLoaded] = useState(false);

  const CANVAS_SIZE = 280;
  const CIRCLE_RADIUS = 120;

  // Load image
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
      // Center the image
      setOffset({ x: 0, y: 0 });
      setZoom(1);
    };
    img.src = URL.createObjectURL(file);
    return () => URL.revokeObjectURL(img.src);
  }, [file]);

  // Draw canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cw = CANVAS_SIZE;
    const ch = CANVAS_SIZE;
    ctx.clearRect(0, 0, cw, ch);

    // Calculate scaled image dimensions to fit canvas initially
    const scale = Math.max(cw / img.width, ch / img.height) * zoom;
    const iw = img.width * scale;
    const ih = img.height * scale;
    const ix = (cw - iw) / 2 + offset.x;
    const iy = (ch - ih) / 2 + offset.y;

    // Draw image
    ctx.drawImage(img, ix, iy, iw, ih);

    // Draw dark overlay with circular cutout
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, cw, ch);

    // Clear circle
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(cw / 2, ch / 2, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw circle border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cw / 2, ch / 2, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Draw dashed guidelines
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1;
    // Horizontal
    ctx.beginPath();
    ctx.moveTo(cw / 2 - CIRCLE_RADIUS, ch / 2);
    ctx.lineTo(cw / 2 + CIRCLE_RADIUS, ch / 2);
    ctx.stroke();
    // Vertical
    ctx.beginPath();
    ctx.moveTo(cw / 2, ch / 2 - CIRCLE_RADIUS);
    ctx.lineTo(cw / 2, ch / 2 + CIRCLE_RADIUS);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [zoom, offset, imgLoaded]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Mouse handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  // Crop and export
  const handleApply = () => {
    const img = imgRef.current;
    if (!img) return;

    // Create output canvas (square, will be displayed as circle via CSS)
    const outputSize = 400; // Output 400x400 for quality
    const outCanvas = document.createElement("canvas");
    outCanvas.width = outputSize;
    outCanvas.height = outputSize;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) return;

    // Clip to circle
    ctx.beginPath();
    ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
    ctx.clip();

    // Scale from preview to output
    const scaleFactor = outputSize / (CIRCLE_RADIUS * 2);
    const previewScale = Math.max(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height) * zoom;
    const scale = previewScale * scaleFactor;

    const iw = img.width * scale;
    const ih = img.height * scale;
    // Map offset from preview space to output space
    const ix = (outputSize - iw) / 2 + offset.x * scaleFactor;
    const iy = (outputSize - ih) / 2 + offset.y * scaleFactor;

    ctx.drawImage(img, ix, iy, iw, ih);

    outCanvas.toBlob(
      (blob) => {
        if (blob) {
          const croppedFile = new File([blob], "logo-cropped.webp", {
            type: "image/webp",
          });
          onCrop(croppedFile);
        }
      },
      "image/webp",
      0.92
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="bg-surface rounded-3xl shadow-2xl border border-border p-6 w-[360px] max-w-[95vw] animate-in"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "cropModalIn 0.25s ease-out" }}
      >
        <div className="text-center mb-4">
          <h3 className="font-display font-bold text-lg text-brand">Adjust Logo</h3>
          <p className="text-xs text-muted mt-1">Drag to position · Zoom to resize · Circle area becomes your logo</p>
        </div>

        {/* Canvas */}
        <div className="flex justify-center mb-4">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="rounded-2xl cursor-grab active:cursor-grabbing bg-black/90 border border-white/10"
            style={{ touchAction: "none" }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          />
        </div>

        {/* Zoom slider */}
        <div className="flex items-center gap-3 mb-5 px-2">
          <span className="text-xs text-muted font-medium w-8 flex items-center justify-center"><Search className="w-3.5 h-3.5" /></span>
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.05"
            value={zoom}
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="flex-1 h-1.5 appearance-none bg-border rounded-full accent-accent"
            style={{ accentColor: "var(--accent)" }}
          />
          <span className="text-xs text-muted font-mono w-10 text-right">{zoom.toFixed(1)}x</span>
        </div>

        <div className="text-center mb-4">
          <span className="text-[10px] text-muted bg-surface border border-border px-3 py-1 rounded-full">
            Ideal: 200×200px · Output: 400×400px WebP
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 text-sm font-bold text-muted bg-surface border border-border rounded-xl hover:bg-border/50 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="flex-1 px-4 py-2.5 text-sm font-bold text-white bg-accent rounded-xl hover:brightness-110 transition-all shadow-lg shadow-accent/20 inline-flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" /> Apply Crop
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes cropModalIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}

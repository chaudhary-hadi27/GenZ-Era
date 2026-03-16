"use client";

import { useState } from "react";
import Image from "next/image";

interface Props {
  images: Array<{ url: string; publicId: string; alt: string; isCover: boolean }>;
  productName: string;
}

export function ProductImages({ images, productName }: Props) {
  const [active, setActive] = useState(0);
  const cover = images[active]?.url ?? "/images/placeholder.webp";

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-surface border border-border">
        <Image
          src={cover}
          alt={images[active]?.alt || productName}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.publicId}
              onClick={() => setActive(i)}
              className={`relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                i === active
                  ? "border-accent"
                  : "border-border hover:border-accent/40"
              }`}
            >
              <Image
                src={img.url}
                alt={img.alt || `View ${i + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

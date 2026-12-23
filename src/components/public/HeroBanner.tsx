import Link from "next/link";
import Image from "next/image";

export interface HeroBannerConfig {
  scale: number;
  x: number;
  y: number;
  blur?: number;
  overlayOpacity?: number;
}

export interface HeroBannerProps {
  heroType: "image" | "video";
  heroMediaUrl?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroCtaText?: string | null;
  primaryColor: string;
  accentColor: string;
  config?: HeroBannerConfig | null;
  testimonial?: { text?: string; author?: string; rating?: number } | null;
  isPreview?: boolean;
  previewDevice?: "desktop" | "mobile";
}

export function HeroBanner({
  heroType,
  heroMediaUrl,
  heroTitle,
  heroSubtitle,
  heroCtaText,
  primaryColor,
  accentColor,
  config,
  testimonial,
  isPreview = false,
  previewDevice = "desktop",
}: HeroBannerProps) {
  const scale = config?.scale ?? 1;
  const x = config?.x ?? 0;
  const y = config?.y ?? 0;
  const blur = config?.blur ?? 0;
  const overlayOpacity = (config?.overlayOpacity ?? 15) / 100;

  const mediaStyle: React.CSSProperties = {
    objectFit: "cover",
    objectPosition: `calc(50% + ${x / 2}%) calc(50% + ${y / 2}%)`,
    transform: `scale(${scale})`,
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
  };

  return (
    <section
      className={`relative flex items-center overflow-hidden ${
        isPreview
          ? previewDevice === "mobile"
            ? "min-h-[240px]"
            : "min-h-[340px]"
          : "hero-section"
      }`}
      style={{
        backgroundColor: heroMediaUrl ? "transparent" : primaryColor,
      }}
    >
      {heroType === "video" && heroMediaUrl ? (
        <video
          src={heroMediaUrl}
          autoPlay
          muted
          loop
          playsInline
          preload={isPreview ? "auto" : "metadata"}
          className="absolute inset-0 w-full h-full hero-video"
          style={mediaStyle}
        />
      ) : null}

      {heroType === "image" && heroMediaUrl ? (
        <div className="absolute inset-0 overflow-hidden w-full h-full pointer-events-none">
          {isPreview && heroMediaUrl.startsWith("blob:") ? (
            <img
              src={heroMediaUrl}
              alt="Hero Showcase"
              className="w-full h-full object-cover"
              style={mediaStyle}
            />
          ) : (
            <Image
              src={heroMediaUrl}
              alt="Hero Showcase"
              fill
              priority={!isPreview}
              className="object-cover"
              style={mediaStyle}
              sizes="100vw"
            />
          )}
        </div>
      ) : null}

      {!heroMediaUrl && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to right, ${primaryColor}, ${primaryColor}ee, ${primaryColor}66)`,
            }}
          />
          <div
            className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full opacity-20 blur-3xl"
            style={{ background: `radial-gradient(circle, ${accentColor}, transparent)` }}
          />
        </>
      )}

      {heroMediaUrl && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})` }}
        />
      )}

      <div
        className={`relative z-10 w-full ${
          isPreview ? "px-5 py-8" : "container-pad py-16 lg:py-24"
        }`}
      >
        <div className={isPreview ? "max-w-md" : "max-w-2xl"}>
          <h1
            className={`font-display font-black text-white leading-[1.1] tracking-tight drop-shadow-lg ${
              isPreview
                ? previewDevice === "mobile"
                  ? "text-2xl mb-3"
                  : "text-3xl mb-4"
                : "text-3xl sm:text-5xl lg:text-7xl mb-5"
            }`}
          >
            {heroTitle || (
              <>
                Elevate Your <br />
                <span
                  className="text-transparent bg-clip-text"
                  style={{ backgroundImage: `linear-gradient(45deg, ${accentColor}, #ff8a00)` }}
                >
                  Status.
                </span>
              </>
            )}
          </h1>

          {heroSubtitle && (
            <p
              className={`text-white/85 font-medium ${
                isPreview ? "text-xs mb-4" : "text-sm sm:text-base mb-6 max-w-xl"
              }`}
            >
              {heroSubtitle}
            </p>
          )}

          <div className={isPreview ? "mb-3" : "flex flex-col sm:flex-row sm:items-center gap-4 mb-10 relative z-20 mt-8"}>
            {isPreview ? (
              <span
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-white text-xs"
                style={{
                  background: `linear-gradient(135deg, ${accentColor}, #ff6b35)`,
                  boxShadow: `0 10px 30px -10px ${accentColor}`,
                }}
              >
                {heroCtaText || "Shop Collection"} →
              </span>
            ) : (
              <Link
                href="/products"
                className="self-start sm:self-auto w-fit inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-8 sm:py-4 rounded-xl font-extrabold text-white text-base sm:text-lg transition-all hover:-translate-y-1 hover:scale-105 active:scale-95 text-center"
                style={{
                  background: `linear-gradient(135deg, ${accentColor}, #ff6b35)`,
                  boxShadow: `0 10px 30px -10px ${accentColor}`,
                }}
              >
                {heroCtaText ?? "Shop Collection"} →
              </Link>
            )}
          </div>

          {!isPreview && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md max-w-md hidden sm:block">
              <div className="flex gap-1 text-accent mb-1 text-sm">
                {Array.from({ length: testimonial?.rating || 5 }).map((_, i) => (
                  <span key={i}>★</span>
                ))}
              </div>
              <p className="text-white/90 text-sm font-medium italic">
                &quot;
                {testimonial?.text ||
                  "Absolutely amazing quality! Delivered within the same day. This is the only place I shop from now."}
                &quot;
              </p>
              <p className="text-white/50 text-xs mt-2">
                — {testimonial?.author || "Fatima, Karachi"}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

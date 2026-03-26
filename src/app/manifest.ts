import { MetadataRoute } from "next";
import { getBrandSettings } from "@/lib/db/queries";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let settings;
  try {
    settings = await getBrandSettings();
  } catch {
    settings = {
      name: "ShopOS Store",
      primaryColor: "#0f0f1a",
      accentColor: "#e94560",
      logoUrl: "/icons/icon-512.png",
    };
  }

  const name = settings.name || "ShopOS Store";
  const shortName = name.length > 12 ? name.substring(0, 12) : name;
  const theme = settings.primaryColor || "#0f0f1a";
  
  // Use DB logo if available; else fallback to local placeholder
  const iconBase = settings.logoUrl || "/icons/icon-512.png";

  function getIconUrl(url: string, size: number) {
    if (url.includes("cloudinary.com")) {
      return url.replace("/upload/", `/upload/w_${size},h_${size},c_fill,f_auto/`);
    }
    return url;
  }

  return {
    name: name,
    short_name: shortName,
    description: "Pakistan's trusted online store. Quality products, fast delivery.",
    start_url: "/",
    display: "standalone",
    background_color: theme,
    theme_color: theme,
    orientation: "portrait-primary",
    icons: [
      { src: getIconUrl(iconBase, 48), sizes: "48x48", type: "image/png" },
      { src: getIconUrl(iconBase, 72), sizes: "72x72", type: "image/png" },
      { src: getIconUrl(iconBase, 96), sizes: "96x96", type: "image/png" },
      { src: getIconUrl(iconBase, 128), sizes: "128x128", type: "image/png" },
      { src: getIconUrl(iconBase, 144), sizes: "144x144", type: "image/png" },
      { src: getIconUrl(iconBase, 152), sizes: "152x152", type: "image/png" },
      { src: getIconUrl(iconBase, 180), sizes: "180x180", type: "image/png", purpose: "maskable" },
      { src: getIconUrl(iconBase, 192), sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: getIconUrl(iconBase, 384), sizes: "384x384", type: "image/png", purpose: "any" },
      { src: getIconUrl(iconBase, 512), sizes: "512x512", type: "image/png", purpose: "any" },
    ],
    shortcuts: [
      { name: "Flash Deals", short_name: "Deals", url: "/products?deals=true" },
      { name: "My Wishlist", short_name: "Wishlist", url: "/wishlist" },
      { name: "Shopping Cart", short_name: "Cart", url: "/cart" }
    ]
  };
}

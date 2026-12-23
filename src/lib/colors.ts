/** Compute readable black/white foreground hex for a background hex color. */
export function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? "#000000" : "#ffffff";
}

/** Returns true if the color is too light to be readable on a white/light background. */
export function isLightColor(hexColor: string): boolean {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const luminance = r * 0.299 + g * 0.587 + b * 0.114;
  return luminance > 160;
}

/** Darken a hex color by a given percentage (0-100). */
export function darkenColor(hexColor: string, percent: number): string {
  const hex = hexColor.replace("#", "");
  const r = Math.max(0, Math.round((parseInt(hex.substring(0, 2), 16) || 0) * (1 - percent / 100)));
  const g = Math.max(0, Math.round((parseInt(hex.substring(2, 4), 16) || 0) * (1 - percent / 100)));
  const b = Math.max(0, Math.round((parseInt(hex.substring(4, 6), 16) || 0) * (1 - percent / 100)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

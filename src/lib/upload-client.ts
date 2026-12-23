export type UploadFileType = "product" | "brand" | "video" | "receipt" | "review";

export interface UploadedFileResult {
  url: string;
  publicId: string;
}

/** Shared client-side file upload helper for admin and customer upload routes. */
export async function uploadFile(
  file: File,
  type: UploadFileType
): Promise<UploadedFileResult> {
  const endpoint =
    type === "receipt" || type === "review" ? "/api/upload/customer" : "/api/upload";

  const fd = new FormData();
  fd.append("file", file);
  fd.append("type", type);

  const res = await fetch(endpoint, { method: "POST", body: fd });
  const data = (await res.json()) as Partial<UploadedFileResult> & { error?: string };

  if (!res.ok || !data.url || !data.publicId) {
    throw new Error(data.error || "Upload failed");
  }

  return { url: data.url, publicId: data.publicId };
}

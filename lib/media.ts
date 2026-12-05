export type MediaAttachment = {
  url: string;
  pathname: string;
  contentType: string;
  name: string;
};

export function validAvatarUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname.endsWith(".public.blob.vercel-storage.com") || url.hostname.endsWith(".private.blob.vercel-storage.com"));
  } catch {
    return false;
  }
}

export function validMediaAttachments(value: unknown): value is MediaAttachment[] {
  return Array.isArray(value) && value.length <= 8 && value.every((item) => item && typeof item.url === "string" && /^https:\/\//.test(item.url) && typeof item.pathname === "string" && typeof item.contentType === "string" && /^(image\/|video\/)/.test(item.contentType) && typeof item.name === "string");
}
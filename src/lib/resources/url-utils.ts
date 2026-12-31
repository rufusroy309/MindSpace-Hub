import type { ResourceType } from "@/lib/resources/types";

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") &&
        parts[1]
      ) {
        return parts[1];
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host !== "drive.google.com" && host !== "docs.google.com") {
      return null;
    }

    const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];

    const idParam = url.searchParams.get("id");
    if (idParam) return idParam;

    return null;
  } catch {
    return null;
  }
}

export function getGoogleDrivePreviewUrl(rawUrl: string): string | null {
  const id = extractGoogleDriveFileId(rawUrl);
  if (!id) return null;
  return `https://drive.google.com/file/d/${id}/preview`;
}

export function getYouTubeEmbedUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}`;
}

export function getYouTubeThumbnailUrl(rawUrl: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function detectResourceTypeFromUrl(rawUrl: string): ResourceType {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "article";

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (extractYouTubeVideoId(trimmed)) {
      return "youtube";
    }

    if (host === "instagram.com" || host === "m.instagram.com") {
      return "instagram";
    }

    if (extractGoogleDriveFileId(trimmed)) {
      return "pdf_drive";
    }

    return "article";
  } catch {
    return "article";
  }
}

const TRACKING_PARAMS = [
  "fbclid",
  "gclid",
  "igsh",
  "igshid",
  "ref",
  "ref_src",
  "si",
  "feature",
];

export function normalizeUrlForComparison(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return `https://www.youtube.com/watch?v=${ytId}`;
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}`;
  }

  try {
    const url = new URL(trimmed);
    url.hash = "";
    url.hostname = url.hostname.replace(/^www\./, "").toLowerCase();

    for (const key of [...url.searchParams.keys()]) {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || TRACKING_PARAMS.includes(lower)) {
        url.searchParams.delete(key);
      }
    }

    url.searchParams.sort();
    const cleanedPath = url.pathname.replace(/\/+$/, "") || "/";
    const search = url.searchParams.toString();
    return `${url.protocol}//${url.hostname}${cleanedPath === "/" ? "" : cleanedPath}${search ? `?${search}` : ""}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, "");
  }
}

export function sanitizeStorageFileName(fileName: string): string {
  const cleaned = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!cleaned) return "document.pdf";
  return cleaned.endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

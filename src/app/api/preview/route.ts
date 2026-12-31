import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  detectResourceTypeFromUrl,
  getYouTubeThumbnailUrl,
  isValidHttpUrl,
} from "@/lib/resources/url-utils";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .trim();
}

function extractMetaContent(html: string, patterns: RegExp[]): string | null {
  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      const cleaned = decodeHtmlEntities(match[1]);
      if (cleaned) return cleaned;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawUrl = request.nextUrl.searchParams.get("url")?.trim() ?? "";
  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    return NextResponse.json(
      { error: "Please provide a valid http(s) URL." },
      { status: 400 }
    );
  }

  const type = detectResourceTypeFromUrl(rawUrl);

  // Instagram frequently blocks automated scraping: treat title/note as manual
  if (type === "instagram") {
    return NextResponse.json({
      type,
      title: null,
      thumbnailUrl: null,
      previewUnavailable: true,
    });
  }

  // YouTube oEmbed (no API key required)
  if (type === "youtube") {
    const fallbackThumb = getYouTubeThumbnailUrl(rawUrl);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`;
      const res = await fetch(oembedUrl, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return NextResponse.json({
          type,
          title: null,
          thumbnailUrl: fallbackThumb,
          previewUnavailable: true,
        });
      }

      const data = (await res.json()) as {
        title?: string;
        thumbnail_url?: string;
      };

      return NextResponse.json({
        type,
        title: data.title?.trim() || null,
        thumbnailUrl: data.thumbnail_url?.trim() || fallbackThumb,
        previewUnavailable: !data.title,
      });
    } catch {
      return NextResponse.json({
        type,
        title: null,
        thumbnailUrl: fallbackThumb,
        previewUnavailable: true,
      });
    }
  }

  // Generic websites & Google Drive PDFs (best-effort metadata fetch)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(rawUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PersonalKnowledgeHub/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({
        type,
        title: null,
        thumbnailUrl: null,
        previewUnavailable: true,
      });
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      return NextResponse.json({
        type,
        title: null,
        thumbnailUrl: null,
        previewUnavailable: true,
      });
    }

    const html = (await res.text()).slice(0, 120_000);
    const title = extractMetaContent(html, [
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
      /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
      /<title[^>]*>([^<]+)<\/title>/i,
    ]);

    const rawThumb = extractMetaContent(html, [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    ]);

    let thumbnailUrl: string | null = null;
    if (rawThumb) {
      try {
        thumbnailUrl = new URL(rawThumb, rawUrl).toString();
      } catch {
        thumbnailUrl = null;
      }
    }

    return NextResponse.json({
      type,
      title,
      thumbnailUrl,
      previewUnavailable: !title,
    });
  } catch {
    return NextResponse.json({
      type,
      title: null,
      thumbnailUrl: null,
      previewUnavailable: true,
    });
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { findDuplicateResourceByUrl } from "@/lib/resources/queries";
import type { DuplicateMatch, ResourceType } from "@/lib/resources/types";
import {
  detectResourceTypeFromUrl,
  isValidHttpUrl,
} from "@/lib/resources/url-utils";

export type ResourceActionResult = {
  error: string | null;
  resourceId?: string;
  redirectTo?: string;
};

const VALID_TYPES = new Set<ResourceType>([
  "youtube",
  "instagram",
  "pdf_drive",
  "pdf_upload",
  "article",
  "note",
]);

function parseTagNames(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

async function syncResourceTags(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  resourceId: string,
  tagNames: string[]
) {
  const { data: existingTags, error: tagsError } = await supabase
    .from("tags")
    .select("id, name");

  if (tagsError) {
    throw new Error(`Failed to load tags: ${tagsError.message}`);
  }

  const tagIdByLower = new Map<string, string>();
  for (const t of existingTags ?? []) {
    tagIdByLower.set(t.name.toLowerCase(), t.id);
  }

  const desiredTagIds: string[] = [];
  for (const name of tagNames) {
    const lower = name.toLowerCase();
    let tagId = tagIdByLower.get(lower);

    if (!tagId) {
      const { data: inserted, error: insertError } = await supabase
        .from("tags")
        .insert({ owner_id: ownerId, name })
        .select("id")
        .single();

      if (insertError) {
        // Handle unique conflict gracefully if created concurrently
        const { data: refetched } = await supabase
          .from("tags")
          .select("id")
          .ilike("name", name)
          .maybeSingle();
        if (!refetched) {
          throw new Error(`Failed to create tag "${name}": ${insertError.message}`);
        }
        tagId = refetched.id as string;
      } else {
        tagId = inserted.id as string;
      }
      if (!tagId) {
        throw new Error(`Failed to resolve tag "${name}".`);
      }
      tagIdByLower.set(lower, tagId);
    }

    if (tagId) {
      desiredTagIds.push(tagId);
    }
  }

  const { error: clearError } = await supabase
    .from("resource_tags")
    .delete()
    .eq("resource_id", resourceId);

  if (clearError) {
    throw new Error(`Failed to update tags: ${clearError.message}`);
  }

  if (desiredTagIds.length > 0) {
    const rows = desiredTagIds.map((tagId) => ({
      resource_id: resourceId,
      tag_id: tagId,
    }));
    const { error: linkError } = await supabase
      .from("resource_tags")
      .insert(rows);

    if (linkError) {
      throw new Error(`Failed to attach tags: ${linkError.message}`);
    }
  }
}

export async function checkDuplicateLink(
  rawUrl: string,
  excludeId?: string
): Promise<DuplicateMatch | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;
  if (!rawUrl.trim() || !isValidHttpUrl(rawUrl)) return null;

  return findDuplicateResourceByUrl(rawUrl, excludeId);
}

export async function createResource(input: {
  type: ResourceType;
  title: string;
  url?: string | null;
  filePath?: string | null;
  thumbnailUrl?: string | null;
  note?: string | null;
  topicId?: string | null;
  tags: string[];
}): Promise<ResourceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const cleanupOrphanedFile = async () => {
    if (input.type === "pdf_upload" && input.filePath) {
      await supabase.storage.from("pdfs").remove([input.filePath]);
    }
  };

  if (!VALID_TYPES.has(input.type)) {
    await cleanupOrphanedFile();
    return { error: "Invalid resource type." };
  }

  const title = input.title.trim();
  if (!title) {
    await cleanupOrphanedFile();
    return { error: "Please enter a title." };
  }

  const rawUrl = input.url?.trim() || null;
  const resolvedType =
    input.type === "pdf_upload" || input.type === "note"
      ? input.type
      : rawUrl
        ? detectResourceTypeFromUrl(rawUrl)
        : input.type;

  if (
    resolvedType !== "pdf_upload" &&
    resolvedType !== "note" &&
    (!rawUrl || !isValidHttpUrl(rawUrl))
  ) {
    await cleanupOrphanedFile();
    return { error: "Please enter a valid http(s) URL." };
  }

  if (resolvedType === "pdf_upload") {
    if (!input.filePath || !input.filePath.startsWith(`${user.id}/`)) {
      await cleanupOrphanedFile();
      return { error: "Uploaded PDF file path is invalid." };
    }
  }

  const topicId =
    input.topicId && input.topicId !== "inbox" && input.topicId !== "none"
      ? input.topicId
      : null;

  if (topicId) {
    const { data: topicExists } = await supabase
      .from("topics")
      .select("id")
      .eq("id", topicId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!topicExists) {
      await cleanupOrphanedFile();
      return { error: "Selected topic does not exist." };
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from("resources")
    .insert({
      owner_id: user.id,
      topic_id: topicId,
      type: resolvedType,
      title,
      url: resolvedType === "note" || resolvedType === "pdf_upload" ? null : rawUrl,
      file_path: resolvedType === "pdf_upload" ? input.filePath : null,
      thumbnail_url: input.thumbnailUrl?.trim() || null,
      note: input.note?.trim() || null,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    await cleanupOrphanedFile();
    return { error: insertError?.message ?? "Failed to save resource." };
  }

  try {
    const tagNames = parseTagNames(input.tags.join(","));
    if (tagNames.length > 0) {
      await syncResourceTags(supabase, user.id, inserted.id, tagNames);
    }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? `Resource saved, but tags failed: ${err.message}`
          : "Resource saved, but tags failed.",
      resourceId: inserted.id,
    };
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    resourceId: inserted.id,
    redirectTo: `/resources/${inserted.id}`,
  };
}

export async function updateResource(input: {
  id: string;
  title: string;
  url?: string | null;
  note?: string | null;
  topicId?: string | null;
  tags: string[];
}): Promise<ResourceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const title = input.title.trim();
  if (!title) {
    return { error: "Please enter a title." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("resources")
    .select("id, type, url, file_path")
    .eq("id", input.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (fetchError || !existing) {
    return { error: "Resource not found." };
  }

  const topicId =
    input.topicId && input.topicId !== "inbox" && input.topicId !== "none"
      ? input.topicId
      : null;

  if (topicId) {
    const { data: topicExists } = await supabase
      .from("topics")
      .select("id")
      .eq("id", topicId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!topicExists) {
      return { error: "Selected topic does not exist." };
    }
  }

  let nextUrl = existing.url as string | null;
  let nextType = existing.type as ResourceType;

  if (existing.type !== "pdf_upload" && existing.type !== "note") {
    const rawUrl = input.url?.trim() || "";
    if (!rawUrl || !isValidHttpUrl(rawUrl)) {
      return { error: "Please enter a valid http(s) URL." };
    }
    nextUrl = rawUrl;
    nextType = detectResourceTypeFromUrl(rawUrl);
  }

  const { error: updateError } = await supabase
    .from("resources")
    .update({
      title,
      url: nextUrl,
      type: nextType,
      topic_id: topicId,
      note: input.note?.trim() || null,
    })
    .eq("id", input.id);

  if (updateError) {
    return { error: updateError.message };
  }

  try {
    const tagNames = parseTagNames(input.tags.join(","));
    await syncResourceTags(supabase, user.id, input.id, tagNames);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to update tags.",
    };
  }

  revalidatePath("/", "layout");
  return { error: null, resourceId: input.id };
}

export async function deleteResource(id: string): Promise<ResourceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const { error } = await supabase
    .from("resources")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { error: null, redirectTo: "/" };
}

export async function getSignedPdfUrl(
  filePath: string
): Promise<{ url: string | null; error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { url: null, error: "Not authenticated." };
  }

  if (!filePath.startsWith(`${user.id}/`)) {
    return { url: null, error: "Access denied." };
  }

  const { data, error } = await supabase.storage
    .from("pdfs")
    .createSignedUrl(filePath, 120);

  if (error || !data) {
    return { url: null, error: error?.message ?? "Failed to create signed URL." };
  }

  return { url: data.signedUrl, error: null };
}

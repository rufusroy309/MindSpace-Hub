"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SettingsActionResult = {
  error: string | null;
  notice?: string | null;
};

export async function restoreTopic(
  topicId: string
): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const { data: topic, error: fetchError } = await supabase
    .from("topics")
    .select("id, name, parent_id, slug, deleted_at")
    .eq("id", topicId)
    .not("deleted_at", "is", null)
    .maybeSingle();

  if (fetchError || !topic) {
    return { error: "Trashed topic not found." };
  }

  let nextParentId = topic.parent_id as string | null;
  let promoted = false;

  if (nextParentId) {
    const { data: parent } = await supabase
      .from("topics")
      .select("id, deleted_at")
      .eq("id", nextParentId)
      .maybeSingle();

    // Edge case: parent is still deleted or gone -> promote to main topic
    if (!parent || parent.deleted_at !== null) {
      nextParentId = null;
      promoted = true;
    }
  }

  // Avoid active slug conflict at destination parent
  let slugQuery = supabase
    .from("topics")
    .select("slug")
    .is("deleted_at", null)
    .neq("id", topic.id);

  slugQuery = nextParentId
    ? slugQuery.eq("parent_id", nextParentId)
    : slugQuery.is("parent_id", null);

  const { data: siblingSlugs } = await slugQuery;
  const taken = new Set((siblingSlugs ?? []).map((s) => s.slug));
  let nextSlug = topic.slug as string;
  if (taken.has(nextSlug)) {
    let counter = 2;
    while (taken.has(`${nextSlug}-${counter}`)) {
      counter += 1;
    }
    nextSlug = `${nextSlug}-${counter}`;
  }

  const { error: updateError } = await supabase
    .from("topics")
    .update({
      deleted_at: null,
      parent_id: nextParentId,
      slug: nextSlug,
    })
    .eq("id", topicId);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    notice: promoted
      ? `"${topic.name}" was restored as a main topic because its parent topic is still in Trash.`
      : `"${topic.name}" was restored.`,
  };
}

export async function restoreResource(
  resourceId: string
): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const { data: resource, error: fetchError } = await supabase
    .from("resources")
    .select("id, title, topic_id, deleted_at")
    .eq("id", resourceId)
    .not("deleted_at", "is", null)
    .maybeSingle();

  if (fetchError || !resource) {
    return { error: "Trashed resource not found." };
  }

  let nextTopicId = resource.topic_id as string | null;
  let movedToInbox = false;

  if (nextTopicId) {
    const { data: topic } = await supabase
      .from("topics")
      .select("id, deleted_at")
      .eq("id", nextTopicId)
      .maybeSingle();

    if (!topic || topic.deleted_at !== null) {
      nextTopicId = null;
      movedToInbox = true;
    }
  }

  const { error: updateError } = await supabase
    .from("resources")
    .update({
      deleted_at: null,
      topic_id: nextTopicId,
    })
    .eq("id", resourceId);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    notice: movedToInbox
      ? `"${resource.title}" was restored to Inbox because its topic is still in Trash.`
      : `"${resource.title}" was restored.`,
  };
}

export async function permanentlyDeleteTopic(
  topicId: string
): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const { error } = await supabase
    .from("topics")
    .delete()
    .eq("id", topicId)
    .not("deleted_at", "is", null);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { error: null };
}

export async function permanentlyDeleteResource(
  resourceId: string
): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const { data: resource } = await supabase
    .from("resources")
    .select("id, file_path")
    .eq("id", resourceId)
    .not("deleted_at", "is", null)
    .maybeSingle();

  if (!resource) {
    return { error: "Trashed resource not found." };
  }

  const { error } = await supabase
    .from("resources")
    .delete()
    .eq("id", resourceId)
    .not("deleted_at", "is", null);

  if (error) {
    return { error: error.message };
  }

  if (resource.file_path) {
    await supabase.storage.from("pdfs").remove([resource.file_path]);
  }

  revalidatePath("/", "layout");
  return { error: null };
}

export async function emptyTrash(
  expiredOnly = false
): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const cutoffIso = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  // Gather PDF file paths to clean up from storage
  let filesQuery = supabase
    .from("resources")
    .select("file_path")
    .not("deleted_at", "is", null)
    .not("file_path", "is", null);

  if (expiredOnly) {
    filesQuery = filesQuery.lt("deleted_at", cutoffIso);
  }

  const { data: pdfRows } = await filesQuery;
  const filePaths = (pdfRows ?? [])
    .map((r) => r.file_path as string | null)
    .filter((p): p is string => Boolean(p));

  let deleteResourcesQuery = supabase
    .from("resources")
    .delete()
    .not("deleted_at", "is", null);

  let deleteTopicsQuery = supabase
    .from("topics")
    .delete()
    .not("deleted_at", "is", null);

  if (expiredOnly) {
    deleteResourcesQuery = deleteResourcesQuery.lt("deleted_at", cutoffIso);
    deleteTopicsQuery = deleteTopicsQuery.lt("deleted_at", cutoffIso);
  }

  const [resResult, topicResult] = await Promise.all([
    deleteResourcesQuery,
    deleteTopicsQuery,
  ]);

  if (resResult.error) return { error: resResult.error.message };
  if (topicResult.error) return { error: topicResult.error.message };

  if (filePaths.length > 0) {
    await supabase.storage.from("pdfs").remove(filePaths);
  }

  revalidatePath("/", "layout");
  return {
    error: null,
    notice: expiredOnly
      ? "Expired items (older than 30 days) were permanently deleted."
      : "Trash emptied.",
  };
}

export async function deleteTag(tagId: string): Promise<SettingsActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated." };

  const { error } = await supabase.from("tags").delete().eq("id", tagId);

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { error: null };
}

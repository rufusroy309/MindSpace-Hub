import { createClient } from "@/lib/supabase/server";
import type { ResourceRecord, TagRecord } from "@/lib/resources/types";
import type { TopicRecord } from "@/lib/topics/types";

export type TrashData = {
  topics: TopicRecord[];
  resources: ResourceRecord[];
};

export type TagWithCount = TagRecord & {
  usageCount: number;
};

export async function getTrashData(): Promise<TrashData> {
  const supabase = await createClient();

  const [topicsRes, resourcesRes] = await Promise.all([
    supabase
      .from("topics")
      .select(
        "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
      )
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
    supabase
      .from("resources")
      .select(
        "id, owner_id, topic_id, type, title, url, file_path, thumbnail_url, note, created_at, deleted_at"
      )
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false }),
  ]);

  if (topicsRes.error) {
    throw new Error(`Failed to load trashed topics: ${topicsRes.error.message}`);
  }
  if (resourcesRes.error) {
    throw new Error(
      `Failed to load trashed resources: ${resourcesRes.error.message}`
    );
  }

  return {
    topics: (topicsRes.data ?? []) as TopicRecord[],
    resources: (resourcesRes.data ?? []) as ResourceRecord[],
  };
}

export async function getTagsWithCounts(): Promise<TagWithCount[]> {
  const supabase = await createClient();

  const [tagsRes, linksRes] = await Promise.all([
    supabase
      .from("tags")
      .select("id, owner_id, name")
      .order("name", { ascending: true }),
    supabase
      .from("resource_tags")
      .select("tag_id, resource:resources(deleted_at)"),
  ]);

  if (tagsRes.error) {
    throw new Error(`Failed to load tags: ${tagsRes.error.message}`);
  }

  const counts = new Map<string, number>();
  for (const row of linksRes.data ?? []) {
    const resData = row.resource as unknown as
      | { deleted_at: string | null }
      | { deleted_at: string | null }[]
      | null;
    const res = Array.isArray(resData) ? resData[0] : resData;
    if (res && res.deleted_at !== null) continue;
    counts.set(row.tag_id, (counts.get(row.tag_id) ?? 0) + 1);
  }

  return ((tagsRes.data ?? []) as TagRecord[]).map((tag) => ({
    ...tag,
    usageCount: counts.get(tag.id) ?? 0,
  }));
}

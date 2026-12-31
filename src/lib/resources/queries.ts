import { createClient } from "@/lib/supabase/server";
import type {
  DuplicateMatch,
  ResourceRecord,
  ResourceWithTags,
  TagRecord,
} from "@/lib/resources/types";
import { normalizeUrlForComparison } from "@/lib/resources/url-utils";
import type { TopicRecord } from "@/lib/topics/types";
import { buildTopicHref } from "@/lib/topics/utils";

const RESOURCE_SELECT =
  "id, owner_id, topic_id, type, title, url, file_path, thumbnail_url, note, created_at, deleted_at";

async function attachTags(
  resources: ResourceRecord[]
): Promise<ResourceWithTags[]> {
  if (resources.length === 0) return [];

  const supabase = await createClient();
  const resourceIds = resources.map((r) => r.id);

  const { data: links, error } = await supabase
    .from("resource_tags")
    .select("resource_id, tag:tags(id, owner_id, name)")
    .in("resource_id", resourceIds);

  if (error) {
    throw new Error(`Failed to load resource tags: ${error.message}`);
  }

  const tagsByResource = new Map<string, TagRecord[]>();
  for (const row of links ?? []) {
    const tagData = row.tag as unknown as TagRecord | TagRecord[] | null;
    const tag = Array.isArray(tagData) ? tagData[0] : tagData;
    if (!tag) continue;
    const list = tagsByResource.get(row.resource_id) ?? [];
    list.push(tag);
    tagsByResource.set(row.resource_id, list);
  }

  return resources.map((resource) => ({
    ...resource,
    tags: (tagsByResource.get(resource.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  }));
}

export async function getResourcesByTopic(
  topicId: string
): Promise<ResourceWithTags[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("topic_id", topicId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load topic resources: ${error.message}`);
  }

  return attachTags((data ?? []) as ResourceRecord[]);
}

export async function getInboxResources(): Promise<ResourceWithTags[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select(RESOURCE_SELECT)
    .is("topic_id", null)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load inbox resources: ${error.message}`);
  }

  return attachTags((data ?? []) as ResourceRecord[]);
}

export async function getInboxCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("resources")
    .select("*", { count: "exact", head: true })
    .is("topic_id", null)
    .is("deleted_at", null);

  if (error) {
    return 0;
  }

  return count ?? 0;
}

export async function getRecentResources(
  limit = 6
): Promise<ResourceWithTags[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select(RESOURCE_SELECT)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to load recent resources: ${error.message}`);
  }

  return attachTags((data ?? []) as ResourceRecord[]);
}

export async function getResourceById(id: string): Promise<{
  resource: ResourceWithTags;
  signedPdfUrl: string | null;
} | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const [withTags] = await attachTags([data as ResourceRecord]);

  let signedPdfUrl: string | null = null;
  if (withTags.type === "pdf_upload" && withTags.file_path) {
    const { data: signed } = await supabase.storage
      .from("pdfs")
      .createSignedUrl(withTags.file_path, 120);
    signedPdfUrl = signed?.signedUrl ?? null;
  }

  return { resource: withTags, signedPdfUrl };
}

export async function getAllTags(): Promise<TagRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, owner_id, name")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to load tags: ${error.message}`);
  }

  return (data ?? []) as TagRecord[];
}

export async function findDuplicateResourceByUrl(
  rawUrl: string,
  excludeId?: string
): Promise<DuplicateMatch | null> {
  const normalizedTarget = normalizeUrlForComparison(rawUrl);
  if (!normalizedTarget) return null;

  const supabase = await createClient();
  const [{ data: resources }, { data: topics }] = await Promise.all([
    supabase
      .from("resources")
      .select("id, title, url, topic_id")
      .is("deleted_at", null)
      .not("url", "is", null),
    supabase
      .from("topics")
      .select("id, parent_id, name, slug")
      .is("deleted_at", null),
  ]);

  const match = (resources ?? []).find((item) => {
    if (excludeId && item.id === excludeId) return false;
    if (!item.url) return false;
    return normalizeUrlForComparison(item.url) === normalizedTarget;
  });

  if (!match || !match.url) return null;

  const topicList = (topics ?? []) as Pick<
    TopicRecord,
    "id" | "parent_id" | "name" | "slug"
  >[];

  if (!match.topic_id) {
    return {
      id: match.id,
      title: match.title,
      url: match.url,
      locationLabel: "Inbox",
      locationPath: "/inbox",
    };
  }

  const byId = new Map(topicList.map((t) => [t.id, t]));
  const names: string[] = [];
  let cursor: string | null = match.topic_id;
  const visited = new Set<string>();
  while (cursor && !visited.has(cursor)) {
    visited.add(cursor);
    const topic = byId.get(cursor);
    if (!topic) break;
    names.unshift(topic.name);
    cursor = topic.parent_id;
  }

  const topicHref = buildTopicHref(topicList, match.topic_id) ?? "/inbox";

  return {
    id: match.id,
    title: match.title,
    url: match.url,
    locationLabel: names.length > 0 ? names.join(" → ") : "Inbox",
    locationPath: topicHref,
  };
}

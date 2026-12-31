import { createClient } from "@/lib/supabase/server";
import type {
  ResourceRecord,
  ResourceWithTags,
  TagRecord,
} from "@/lib/resources/types";

export type SearchParamsInput = {
  query?: string;
  type?: string;
  topic?: string;
  tagId?: string;
};

async function attachTagsToResources(
  resources: ResourceRecord[]
): Promise<ResourceWithTags[]> {
  if (resources.length === 0) return [];

  const supabase = await createClient();
  const ids = resources.map((r) => r.id);

  const { data: links, error } = await supabase
    .from("resource_tags")
    .select("resource_id, tag:tags(id, owner_id, name)")
    .in("resource_id", ids);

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

export async function searchResources(
  input: SearchParamsInput
): Promise<{
  results: ResourceWithTags[];
  durationMs: number;
  error: string | null;
}> {
  const start = performance.now();
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("search_resources", {
    search_query: input.query?.trim() || null,
    filter_type: input.type && input.type !== "all" ? input.type : null,
    filter_topic: input.topic && input.topic !== "all" ? input.topic : null,
    filter_tag_id: input.tagId && input.tagId !== "all" ? input.tagId : null,
  });

  if (error) {
    return {
      results: [],
      durationMs: Math.round(performance.now() - start),
      error: error.message,
    };
  }

  const records = (data ?? []) as ResourceRecord[];
  const results = await attachTagsToResources(records);

  return {
    results,
    durationMs: Math.round(performance.now() - start),
    error: null,
  };
}

import { createClient } from "@/lib/supabase/server";
import type { TopicNode, TopicRecord } from "@/lib/topics/types";
import { buildTopicTree, flattenTopicTree } from "@/lib/topics/utils";

export async function getActiveTopics(): Promise<TopicRecord[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("topics")
    .select(
      "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
    )
    .is("deleted_at", null)
    .order("position", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to load topics: ${error.message}`);
  }

  return (data ?? []) as TopicRecord[];
}

export async function getTopicTreeData(): Promise<{
  records: TopicRecord[];
  tree: TopicNode[];
  flatOptions: ReturnType<typeof flattenTopicTree>;
}> {
  const records = await getActiveTopics();
  const tree = buildTopicTree(records);
  const flatOptions = flattenTopicTree(tree);
  return { records, tree, flatOptions };
}

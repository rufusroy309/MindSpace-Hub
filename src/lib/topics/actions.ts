"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_TOPIC_COLOUR,
  DEFAULT_TOPIC_ICON,
} from "@/lib/topics/constants";
import type { TopicRecord } from "@/lib/topics/types";
import {
  buildTopicHref,
  getDescendantIds,
  slugifyTopicName,
} from "@/lib/topics/utils";

export type TopicActionResult = {
  error: string | null;
  redirectTo?: string | null;
};

const STARTER_TREE: {
  name: string;
  icon: string;
  colour: string;
  children?: {
    name: string;
    icon: string;
    colour: string;
    children?: {
      name: string;
      icon: string;
      colour: string;
    }[];
  }[];
}[] = [
  {
    name: "Learning",
    icon: "book-open",
    colour: "#2563eb",
    children: [
      {
        name: "AI",
        icon: "bot",
        colour: "#0891b2",
        children: [
          { name: "ML", icon: "brain", colour: "#2563eb" },
          { name: "DL", icon: "layers", colour: "#7c3aed" },
          { name: "LLM", icon: "sparkles", colour: "#ca8a04" },
          { name: "RAG", icon: "network", colour: "#059669" },
        ],
      },
      { name: "3D Design", icon: "box", colour: "#db2777" },
    ],
  },
  { name: "Innovation", icon: "lightbulb", colour: "#7c3aed" },
  { name: "Cooking", icon: "chef-hat", colour: "#ea580c" },
  { name: "Communication", icon: "message-square", colour: "#059669" },
];

async function requireUserAndTopics() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, topics: [] as TopicRecord[], error: "Not authenticated." };
  }

  const { data, error } = await supabase
    .from("topics")
    .select(
      "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
    )
    .is("deleted_at", null)
    .order("position", { ascending: true });

  if (error) {
    return { supabase, user, topics: [] as TopicRecord[], error: error.message };
  }

  return { supabase, user, topics: (data ?? []) as TopicRecord[], error: null };
}

function ensureUniqueSlug(
  records: TopicRecord[],
  parentId: string | null,
  baseSlug: string,
  excludeId?: string
): string {
  const siblingSlugs = new Set(
    records
      .filter((r) => r.parent_id === parentId && r.id !== excludeId)
      .map((r) => r.slug)
  );

  if (!siblingSlugs.has(baseSlug)) return baseSlug;

  let counter = 2;
  while (siblingSlugs.has(`${baseSlug}-${counter}`)) {
    counter += 1;
  }
  return `${baseSlug}-${counter}`;
}

export async function createTopic(formData: FormData): Promise<TopicActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const rawParentId = String(formData.get("parentId") ?? "").trim();
  const parentId = rawParentId && rawParentId !== "none" ? rawParentId : null;
  const icon =
    String(formData.get("icon") ?? "").trim() || DEFAULT_TOPIC_ICON;
  const colour =
    String(formData.get("colour") ?? "").trim() || DEFAULT_TOPIC_COLOUR;

  if (!name) {
    return { error: "Please enter a topic name." };
  }

  const { supabase, user, topics, error: loadError } = await requireUserAndTopics();
  if (!user || loadError) {
    return { error: loadError ?? "Not authenticated." };
  }

  if (parentId && !topics.some((t) => t.id === parentId)) {
    return { error: "Selected parent topic does not exist." };
  }

  const slug = ensureUniqueSlug(topics, parentId, slugifyTopicName(name));
  const siblingPositions = topics
    .filter((t) => t.parent_id === parentId)
    .map((t) => t.position);
  const nextPosition =
    siblingPositions.length > 0 ? Math.max(...siblingPositions) + 1 : 0;

  const { data: inserted, error } = await supabase
    .from("topics")
    .insert({
      owner_id: user.id,
      parent_id: parentId,
      name,
      slug,
      icon,
      colour,
      position: nextPosition,
    })
    .select(
      "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
    )
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to create topic." };
  }

  const redirectTo = buildTopicHref(
    [...topics, inserted as TopicRecord],
    inserted.id
  );

  revalidatePath("/", "layout");
  return { error: null, redirectTo };
}

export async function updateTopic(formData: FormData): Promise<TopicActionResult> {
  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const rawParentId = String(formData.get("parentId") ?? "").trim();
  const parentId = rawParentId && rawParentId !== "none" ? rawParentId : null;
  const icon =
    String(formData.get("icon") ?? "").trim() || DEFAULT_TOPIC_ICON;
  const colour =
    String(formData.get("colour") ?? "").trim() || DEFAULT_TOPIC_COLOUR;

  if (!id) {
    return { error: "Topic ID is missing." };
  }

  if (!name) {
    return { error: "Please enter a topic name." };
  }

  const { supabase, user, topics, error: loadError } = await requireUserAndTopics();
  if (!user || loadError) {
    return { error: loadError ?? "Not authenticated." };
  }

  const existing = topics.find((t) => t.id === id);
  if (!existing) {
    return { error: "Topic not found." };
  }

  // Prevent circular loops: topic cannot be its own parent or move under a descendant
  if (parentId === id) {
    return { error: "A topic cannot be its own parent." };
  }

  if (parentId) {
    if (!topics.some((t) => t.id === parentId)) {
      return { error: "Selected parent topic does not exist." };
    }
    const descendants = getDescendantIds(topics, id);
    if (descendants.has(parentId)) {
      return {
        error: "A topic cannot be moved inside one of its own subtopics.",
      };
    }
  }

  const slug = ensureUniqueSlug(topics, parentId, slugifyTopicName(name), id);

  let nextPosition = existing.position;
  if (parentId !== existing.parent_id) {
    const siblingPositions = topics
      .filter((t) => t.parent_id === parentId && t.id !== id)
      .map((t) => t.position);
    nextPosition =
      siblingPositions.length > 0 ? Math.max(...siblingPositions) + 1 : 0;
  }

  const { data: updated, error } = await supabase
    .from("topics")
    .update({
      name,
      slug,
      parent_id: parentId,
      icon,
      colour,
      position: nextPosition,
    })
    .eq("id", id)
    .select(
      "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
    )
    .single();

  if (error || !updated) {
    return { error: error?.message ?? "Failed to update topic." };
  }

  const updatedTopics = topics.map((t) =>
    t.id === id ? (updated as TopicRecord) : t
  );
  const redirectTo = buildTopicHref(updatedTopics, id);

  revalidatePath("/", "layout");
  return { error: null, redirectTo };
}

export async function reorderTopic(
  topicId: string,
  direction: "up" | "down"
): Promise<TopicActionResult> {
  const { supabase, user, topics, error: loadError } = await requireUserAndTopics();
  if (!user || loadError) {
    return { error: loadError ?? "Not authenticated." };
  }

  const current = topics.find((t) => t.id === topicId);
  if (!current) {
    return { error: "Topic not found." };
  }

  const siblings = topics
    .filter((t) => t.parent_id === current.parent_id)
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));

  const index = siblings.findIndex((t) => t.id === topicId);
  const targetIndex = direction === "up" ? index - 1 : index + 1;

  if (targetIndex < 0 || targetIndex >= siblings.length) {
    return { error: null };
  }

  // Re-index cleanly so swaps always produce distinct deterministic positions
  const reordered = [...siblings];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(targetIndex, 0, moved);

  const updates = reordered.map((sibling, pos) =>
    supabase.from("topics").update({ position: pos }).eq("id", sibling.id)
  );

  const results = await Promise.all(updates);
  const failed = results.find((res) => res.error);
  if (failed?.error) {
    return { error: failed.error.message };
  }

  revalidatePath("/", "layout");
  return { error: null };
}

export async function deleteTopic(topicId: string): Promise<TopicActionResult> {
  const { supabase, user, topics, error: loadError } = await requireUserAndTopics();
  if (!user || loadError) {
    return { error: loadError ?? "Not authenticated." };
  }

  const target = topics.find((t) => t.id === topicId);
  if (!target) {
    return { error: "Topic not found." };
  }

  const descendants = getDescendantIds(topics, topicId);
  const idsToDelete = [topicId, ...descendants];

  const parentHref = target.parent_id
    ? buildTopicHref(topics, target.parent_id)
    : "/";

  const { error } = await supabase
    .from("topics")
    .update({ deleted_at: new Date().toISOString() })
    .in("id", idsToDelete);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  return { error: null, redirectTo: parentHref ?? "/" };
}

export async function seedStarterTopics(): Promise<TopicActionResult> {
  const { supabase, user, topics, error: loadError } = await requireUserAndTopics();
  if (!user || loadError) {
    return { error: loadError ?? "Not authenticated." };
  }

  const workingTopics = [...topics];

  const ensureTopic = async (
    parentId: string | null,
    name: string,
    icon: string,
    colour: string,
    position: number
  ): Promise<string | null> => {
    const slug = slugifyTopicName(name);
    const existing = workingTopics.find(
      (t) => t.parent_id === parentId && t.slug === slug
    );
    if (existing) return existing.id;

    const { data: inserted, error } = await supabase
      .from("topics")
      .insert({
        owner_id: user.id,
        parent_id: parentId,
        name,
        slug,
        icon,
        colour,
        position,
      })
      .select(
        "id, owner_id, parent_id, name, slug, icon, colour, position, created_at, deleted_at"
      )
      .single();

    if (error || !inserted) {
      throw new Error(error?.message ?? `Failed to seed topic "${name}".`);
    }

    workingTopics.push(inserted as TopicRecord);
    return inserted.id;
  };

  try {
    for (let i = 0; i < STARTER_TREE.length; i += 1) {
      const main = STARTER_TREE[i];
      const mainId = await ensureTopic(null, main.name, main.icon, main.colour, i);
      if (main.children && mainId) {
        for (let j = 0; j < main.children.length; j += 1) {
          const sub = main.children[j];
          const subId = await ensureTopic(
            mainId,
            sub.name,
            sub.icon,
            sub.colour,
            j
          );
          if (sub.children && subId) {
            for (let k = 0; k < sub.children.length; k += 1) {
              const nested = sub.children[k];
              await ensureTopic(
                subId,
                nested.name,
                nested.icon,
                nested.colour,
                k
              );
            }
          }
        }
      }
    }
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Failed to seed starter topics.",
    };
  }

  revalidatePath("/", "layout");
  return { error: null };
}

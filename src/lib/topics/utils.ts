import type { FlatTopicOption, TopicNode, TopicRecord } from "@/lib/topics/types";

export function slugifyTopicName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || "topic";
}

export function buildTopicTree(records: TopicRecord[]): TopicNode[] {
  const byParent = new Map<string | null, TopicRecord[]>();

  for (const record of records) {
    const key = record.parent_id ?? null;
    const list = byParent.get(key) ?? [];
    list.push(record);
    byParent.set(key, list);
  }

  for (const list of byParent.values()) {
    list.sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
  }

  const buildBranch = (
    parentId: string | null,
    parentSlugPath: string[]
  ): TopicNode[] => {
    const items = byParent.get(parentId) ?? [];
    return items.map((item) => {
      const slugPath = [...parentSlugPath, item.slug];
      return {
        ...item,
        slugPath,
        path: `/topics/${slugPath.join("/")}`,
        children: buildBranch(item.id, slugPath),
      };
    });
  };

  return buildBranch(null, []);
}

export function flattenTopicTree(
  nodes: TopicNode[],
  depth = 0
): FlatTopicOption[] {
  const result: FlatTopicOption[] = [];

  for (const node of nodes) {
    result.push({
      id: node.id,
      name: node.name,
      parent_id: node.parent_id,
      depth,
      path: node.path,
    });
    if (node.children.length > 0) {
      result.push(...flattenTopicTree(node.children, depth + 1));
    }
  }

  return result;
}

export function getDescendantIds(
  records: Pick<TopicRecord, "id" | "parent_id">[],
  rootId: string
): Set<string> {
  const childrenByParent = new Map<string | null, string[]>();
  for (const record of records) {
    const list = childrenByParent.get(record.parent_id) ?? [];
    list.push(record.id);
    childrenByParent.set(record.parent_id, list);
  }

  const descendants = new Set<string>();
  const stack = [...(childrenByParent.get(rootId) ?? [])];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (descendants.has(current)) continue;
    descendants.add(current);
    const next = childrenByParent.get(current);
    if (next) {
      stack.push(...next);
    }
  }

  return descendants;
}

export function buildTopicHref(
  records: Pick<TopicRecord, "id" | "parent_id" | "slug">[],
  topicId: string
): string | null {
  const byId = new Map(records.map((r) => [r.id, r]));
  const slugs: string[] = [];
  const visited = new Set<string>();
  let currentId: string | null = topicId;

  while (currentId) {
    if (visited.has(currentId)) return null;
    visited.add(currentId);
    const record = byId.get(currentId);
    if (!record) return null;
    slugs.unshift(record.slug);
    currentId = record.parent_id;
  }

  return `/topics/${slugs.join("/")}`;
}

export function resolveTopicPath(
  records: TopicRecord[],
  slugSegments: string[]
): {
  topic: TopicNode;
  breadcrumbs: TopicNode[];
  children: TopicNode[];
  siblings: TopicRecord[];
} | null {
  if (slugSegments.length === 0) return null;

  const tree = buildTopicTree(records);
  const breadcrumbs: TopicNode[] = [];
  let currentLevel: TopicNode[] = tree;
  let currentNode: TopicNode | undefined;

  for (const segment of slugSegments) {
    currentNode = currentLevel.find((node) => node.slug === segment);
    if (!currentNode) return null;
    breadcrumbs.push(currentNode);
    currentLevel = currentNode.children;
  }

  if (!currentNode) return null;

  const siblings = records
    .filter((r) => r.parent_id === currentNode!.parent_id)
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));

  return {
    topic: currentNode,
    breadcrumbs,
    children: currentNode.children,
    siblings,
  };
}

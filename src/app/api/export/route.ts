import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { TopicRecord } from "@/lib/topics/types";

function escapeCsvCell(value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildTopicPathLabel(
  topicsById: Map<string, Pick<TopicRecord, "id" | "parent_id" | "name">>,
  topicId: string | null
): string {
  if (!topicId) return "Inbox";
  const parts: string[] = [];
  const visited = new Set<string>();
  let current: string | null = topicId;

  while (current && !visited.has(current)) {
    visited.add(current);
    const topic = topicsById.get(current);
    if (!topic) break;
    parts.unshift(topic.name);
    current = topic.parent_id;
  }

  return parts.length > 0 ? parts.join(" > ") : "Inbox";
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    { data: resources, error: resourcesError },
    { data: topics, error: topicsError },
    { data: tagLinks, error: tagLinksError },
  ] = await Promise.all([
    supabase
      .from("resources")
      .select("id, title, type, topic_id, url, file_path, note, created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("topics")
      .select("id, parent_id, name")
      .is("deleted_at", null),
    supabase
      .from("resource_tags")
      .select("resource_id, tag:tags(name)"),
  ]);

  if (resourcesError || topicsError || tagLinksError) {
    return NextResponse.json(
      {
        error:
          resourcesError?.message ??
          topicsError?.message ??
          tagLinksError?.message ??
          "Failed to export data.",
      },
      { status: 500 }
    );
  }

  const topicsById = new Map<
    string,
    Pick<TopicRecord, "id" | "parent_id" | "name">
  >();
  for (const t of topics ?? []) {
    topicsById.set(t.id, t);
  }

  const tagsByResource = new Map<string, string[]>();
  for (const row of tagLinks ?? []) {
    const tagData = row.tag as unknown as { name: string } | { name: string }[] | null;
    const tag = Array.isArray(tagData) ? tagData[0] : tagData;
    if (!tag?.name) continue;
    const list = tagsByResource.get(row.resource_id) ?? [];
    list.push(tag.name);
    tagsByResource.set(row.resource_id, list);
  }

  const headers = [
    "id",
    "title",
    "type",
    "topic_path",
    "url",
    "file_path",
    "note",
    "tags",
    "created_at",
  ];

  const rows = (resources ?? []).map((r) => {
    const tagList = (tagsByResource.get(r.id) ?? []).sort((a, b) =>
      a.localeCompare(b)
    );
    return [
      escapeCsvCell(r.id),
      escapeCsvCell(r.title),
      escapeCsvCell(r.type),
      escapeCsvCell(buildTopicPathLabel(topicsById, r.topic_id)),
      escapeCsvCell(r.url),
      escapeCsvCell(r.file_path),
      escapeCsvCell(r.note),
      escapeCsvCell(tagList.join(", ")),
      escapeCsvCell(r.created_at),
    ].join(",");
  });

  // Prepend UTF-8 BOM for clean Excel opening
  const csvContent = `\uFEFF${[headers.join(","), ...rows].join("\r\n")}`;
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="knowledge-hub-export-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESOURCE_TYPE_LABELS } from "@/lib/resources/types";
import type { TagRecord } from "@/lib/resources/types";
import type { FlatTopicOption } from "@/lib/topics/types";

const TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  ...Object.entries(RESOURCE_TYPE_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
];

export function SearchFilters({
  initialQuery,
  initialType,
  initialTopic,
  initialTagId,
  topicOptions,
  tags,
}: {
  initialQuery: string;
  initialType: string;
  initialTopic: string;
  initialTagId: string;
  topicOptions: FlatTopicOption[];
  tags: TagRecord[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState(initialType || "all");
  const [topic, setTopic] = useState(initialTopic || "all");
  const [tagId, setTagId] = useState(initialTagId || "all");

  const applyFilters = (next: {
    q?: string;
    type?: string;
    topic?: string;
    tag?: string;
  }) => {
    const params = new URLSearchParams();
    const qVal = (next.q ?? query).trim();
    const tVal = next.type ?? type;
    const topicVal = next.topic ?? topic;
    const tagVal = next.tag ?? tagId;

    if (qVal) params.set("q", qVal);
    if (tVal && tVal !== "all") params.set("type", tVal);
    if (topicVal && topicVal !== "all") params.set("topic", topicVal);
    if (tagVal && tagVal !== "all") params.set("tag", tagVal);

    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : "/search");
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    type !== "all" ||
    topic !== "all" ||
    tagId !== "all";

  const clearAll = () => {
    setQuery("");
    setType("all");
    setTopic("all");
    setTagId("all");
    router.push("/search");
  };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters({ q: query });
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, notes, tags, or topic names..."
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <Select
          value={type}
          onValueChange={(value) => {
            const next = value ?? "all";
            setType(next);
            applyFilters({ type: next });
          }}
        >
          <SelectTrigger className="w-full" aria-label="Filter by type">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            {TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={topic}
          onValueChange={(value) => {
            const next = value ?? "all";
            setTopic(next);
            applyFilters({ topic: next });
          }}
        >
          <SelectTrigger className="w-full" aria-label="Filter by topic">
            <SelectValue placeholder="All topics" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All topics</SelectItem>
            <SelectItem value="inbox">Inbox (unsorted)</SelectItem>
            {topicOptions.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>
                {"\u00A0".repeat(opt.depth * 3)}
                {opt.depth > 0 ? "└ " : ""}
                {opt.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={tagId}
          onValueChange={(value) => {
            const next = value ?? "all";
            setTagId(next);
            applyFilters({ tag: next });
          }}
        >
          <SelectTrigger className="w-full" aria-label="Filter by tag">
            <SelectValue placeholder="All tags" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tags</SelectItem>
            {tags.map((tag) => (
              <SelectItem key={tag.id} value={tag.id}>
                {tag.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            onClick={clearAll}
            className="w-full lg:w-auto"
          >
            <X className="mr-1.5 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}

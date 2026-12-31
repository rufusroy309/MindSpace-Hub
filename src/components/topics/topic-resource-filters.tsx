"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESOURCE_TYPE_LABELS } from "@/lib/resources/types";
import type { TagRecord } from "@/lib/resources/types";

const TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  ...Object.entries(RESOURCE_TYPE_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
];

export function TopicResourceFilters({
  basePath,
  selectedType,
  selectedTagId,
  tags,
}: {
  basePath: string;
  selectedType: string;
  selectedTagId: string;
  tags: TagRecord[];
}) {
  const router = useRouter();

  const updateUrl = (nextType: string, nextTag: string) => {
    const params = new URLSearchParams();
    if (nextType && nextType !== "all") params.set("type", nextType);
    if (nextTag && nextTag !== "all") params.set("tag", nextTag);
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const hasFilters = selectedType !== "all" || selectedTagId !== "all";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={selectedType}
        onValueChange={(value) => updateUrl(value ?? "all", selectedTagId)}
      >
        <SelectTrigger className="w-40" aria-label="Filter resources by type">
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
        value={selectedTagId}
        onValueChange={(value) => updateUrl(selectedType, value ?? "all")}
      >
        <SelectTrigger className="w-40" aria-label="Filter resources by tag">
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

      {hasFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => updateUrl("all", "all")}
        >
          <X className="mr-1 h-3.5 w-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

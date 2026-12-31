"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteTag } from "@/lib/settings/actions";
import type { TagWithCount } from "@/lib/settings/queries";

export function TagsManager({ tags }: { tags: TagWithCount[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    setError(null);
    startTransition(async () => {
      const result = await deleteTag(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  if (tags.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No tags yet. Add tags when saving or editing a resource.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <div
            key={tag.id}
            className="inline-flex items-center gap-1.5 rounded-full border bg-card py-1 pr-1.5 pl-3 text-sm"
          >
            <Link
              href={`/search?tag=${encodeURIComponent(tag.id)}`}
              className="hover:underline"
            >
              {tag.name}
            </Link>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {tag.usageCount}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 rounded-full text-muted-foreground hover:text-destructive"
              aria-label={`Delete tag ${tag.name}`}
              disabled={isPending}
              onClick={() => handleDelete(tag.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

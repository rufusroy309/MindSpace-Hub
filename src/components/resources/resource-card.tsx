"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { EditResourceDialog } from "@/components/resources/edit-resource-dialog";
import {
  ResourceTypeBadge,
  ResourceTypeIcon,
} from "@/components/resources/resource-type-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteResource } from "@/lib/resources/actions";
import type { ResourceWithTags } from "@/lib/resources/types";
import type { FlatTopicOption } from "@/lib/topics/types";

export function ResourceCard({
  resource,
  parentOptions,
  existingTags,
}: {
  resource: ResourceWithTags;
  parentOptions: FlatTopicOption[];
  existingTags: string[];
}) {
  const router = useRouter();
  const [imgFailed, setImgFailed] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showThumb = Boolean(resource.thumbnail_url) && !imgFailed;
  const firstNoteLine = resource.note?.split("\n")[0]?.trim() || null;

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const result = await deleteResource(resource.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setDeleteOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors hover:border-foreground/25">
        <Link
          href={`/resources/${resource.id}`}
          className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-muted/50"
        >
          {showThumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resource.thumbnail_url!}
              alt={resource.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ResourceTypeIcon type={resource.type} className="h-8 w-8" />
            </div>
          )}
        </Link>

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/resources/${resource.id}`}
              className="min-w-0 flex-1 space-y-1.5"
            >
              <ResourceTypeBadge type={resource.type} />
              <h3 className="line-clamp-2 font-medium leading-snug">
                {resource.title}
              </h3>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label={`Actions for ${resource.title}`}
                    disabled={isPending}
                  />
                }
              >
                <MoreVertical className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                {resource.url && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(
                        resource.url!,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }}
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open original
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditOpen(true);
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit / Move
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setError(null);
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {firstNoteLine && (
            <p className="line-clamp-1 text-xs text-muted-foreground">
              {firstNoteLine}
            </p>
          )}

          {resource.tags.length > 0 && (
            <div className="mt-auto flex flex-wrap gap-1 pt-1">
              {resource.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
                >
                  {tag.name}
                </span>
              ))}
              {resource.tags.length > 4 && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                  +{resource.tags.length - 4}
                </span>
              )}
            </div>
          )}
        </div>
      </article>

      <EditResourceDialog
        key={`${resource.id}-${editOpen ? "open" : "closed"}`}
        resource={resource}
        parentOptions={parentOptions}
        existingTags={existingTags}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete “{resource.title}”?</DialogTitle>
            <DialogDescription>
              This item will be moved to Trash (soft deleted) so it can be
              restored later.
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

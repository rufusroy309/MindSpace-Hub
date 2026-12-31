"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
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
import { EditTopicDialog } from "@/components/topics/edit-topic-dialog";
import { TopicIcon } from "@/components/topics/topic-icon";
import { deleteTopic, reorderTopic } from "@/lib/topics/actions";
import type {
  FlatTopicOption,
  TopicNode,
  TopicRecord,
} from "@/lib/topics/types";

export function TopicCard({
  topic,
  allTopics,
  parentOptions,
  canMoveUp,
  canMoveDown,
}: {
  topic: TopicNode;
  allTopics: Pick<TopicRecord, "id" | "parent_id">[];
  parentOptions: FlatTopicOption[];
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const subtopicCount = topic.children.length;

  const handleReorder = (direction: "up" | "down") => {
    setActionError(null);
    startTransition(async () => {
      const result = await reorderTopic(topic.id, direction);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      router.refresh();
    });
  };

  const handleDelete = () => {
    setActionError(null);
    startTransition(async () => {
      const result = await deleteTopic(topic.id);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setDeleteOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <div className="group relative flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors hover:border-foreground/25">
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: topic.colour || "#2563eb" }}
        />

        <div className="flex items-start justify-between gap-2 p-4">
          <Link
            href={topic.path}
            className="flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-none"
          >
            <TopicIcon icon={topic.icon} colour={topic.colour} size="md" />
            <div className="min-w-0">
              <h3 className="truncate font-medium leading-tight">
                {topic.name}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {subtopicCount === 0
                  ? "No subtopics yet"
                  : `${subtopicCount} ${subtopicCount === 1 ? "subtopic" : "subtopics"}`}
              </p>
            </div>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={`Actions for ${topic.name}`}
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
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setEditOpen(true);
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Edit / rename
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canMoveUp || isPending}
                onClick={(e) => {
                  e.stopPropagation();
                  handleReorder("up");
                }}
              >
                <ArrowUp className="mr-2 h-4 w-4" />
                Move earlier
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canMoveDown || isPending}
                onClick={(e) => {
                  e.stopPropagation();
                  handleReorder("down");
                }}
              >
                <ArrowDown className="mr-2 h-4 w-4" />
                Move later
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  setActionError(null);
                  setDeleteOpen(true);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {actionError && (
          <p className="px-4 pb-3 text-xs text-destructive">{actionError}</p>
        )}
      </div>

      <EditTopicDialog
        key={`${topic.id}-${editOpen ? "open" : "closed"}`}
        topic={topic}
        allTopics={allTopics}
        parentOptions={parentOptions}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete “{topic.name}”?</DialogTitle>
            <DialogDescription>
              {subtopicCount > 0
                ? "This topic and its subtopics will be moved to Trash (soft deleted) so they can be restored later."
                : "This topic will be moved to Trash (soft deleted) so it can be restored later."}
            </DialogDescription>
          </DialogHeader>
          {actionError && (
            <p className="text-sm text-destructive">{actionError}</p>
          )}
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

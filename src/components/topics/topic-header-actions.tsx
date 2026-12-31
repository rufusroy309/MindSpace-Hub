"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  MoreHorizontal,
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
import { deleteTopic, reorderTopic } from "@/lib/topics/actions";
import type {
  FlatTopicOption,
  TopicNode,
  TopicRecord,
} from "@/lib/topics/types";

export function TopicHeaderActions({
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
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleReorder = (direction: "up" | "down") => {
    setError(null);
    startTransition(async () => {
      const result = await reorderTopic(topic.id, direction);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const result = await deleteTopic(topic.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setDeleteOpen(false);
      router.push(result.redirectTo || "/");
      router.refresh();
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={`Manage ${topic.name}`}
              disabled={isPending}
            />
          }
        >
          <MoreHorizontal className="h-4 w-4" />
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
              setError(null);
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete topic
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {error && !deleteOpen && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}

      <EditTopicDialog
        key={`${topic.id}-${editOpen ? "open" : "closed"}`}
        topic={topic}
        allTopics={allTopics}
        parentOptions={parentOptions}
        open={editOpen}
        onOpenChange={setEditOpen}
        redirectOnChange
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete “{topic.name}”?</DialogTitle>
            <DialogDescription>
              {topic.children.length > 0
                ? "This topic and all its subtopics will be moved to Trash (soft deleted) and can be restored later."
                : "This topic will be moved to Trash (soft deleted) and can be restored later."}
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
              {isPending ? "Deleting..." : "Delete topic"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

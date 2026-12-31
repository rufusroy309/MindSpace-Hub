"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { ResourceTypeBadge } from "@/components/resources/resource-type-badge";
import { TopicIcon } from "@/components/topics/topic-icon";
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
  emptyTrash,
  permanentlyDeleteResource,
  permanentlyDeleteTopic,
  restoreResource,
  restoreTopic,
} from "@/lib/settings/actions";
import type { ResourceRecord } from "@/lib/resources/types";
import type { TopicRecord } from "@/lib/topics/types";

const RETENTION_DAYS = 30;

function daysRemaining(deletedAt: string | null): number {
  if (!deletedAt) return RETENTION_DAYS;
  const elapsedMs = Date.now() - new Date(deletedAt).getTime();
  const elapsedDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24));
  return Math.max(0, RETENTION_DAYS - elapsedDays);
}

export function TrashManager({
  topics,
  resources,
}: {
  topics: TopicRecord[];
  resources: ResourceRecord[];
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<
    | null
    | { kind: "empty" }
    | { kind: "expired" }
    | { kind: "topic"; id: string; name: string }
    | { kind: "resource"; id: string; title: string }
  >(null);
  const [isPending, startTransition] = useTransition();

  const totalItems = topics.length + resources.length;
  const hasExpired =
    topics.some((t) => daysRemaining(t.deleted_at) === 0) ||
    resources.some((r) => daysRemaining(r.deleted_at) === 0);

  const handleRestoreTopic = (id: string) => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await restoreTopic(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(result.notice ?? "Topic restored.");
      router.refresh();
    });
  };

  const handleRestoreResource = (id: string) => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await restoreResource(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(result.notice ?? "Resource restored.");
      router.refresh();
    });
  };

  const handleConfirmedDelete = () => {
    if (!confirmState) return;
    setError(null);
    setNotice(null);

    startTransition(async () => {
      let result;
      if (confirmState.kind === "empty") {
        result = await emptyTrash(false);
      } else if (confirmState.kind === "expired") {
        result = await emptyTrash(true);
      } else if (confirmState.kind === "topic") {
        result = await permanentlyDeleteTopic(confirmState.id);
      } else {
        result = await permanentlyDeleteResource(confirmState.id);
      }

      if (result.error) {
        setError(result.error);
        return;
      }

      setConfirmState(null);
      if (result.notice) setNotice(result.notice);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Deleted topics and resources stay here for 30 days before permanent
          removal.
        </p>
        {totalItems > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {hasExpired && (
              <Button
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setConfirmState({ kind: "expired" })}
              >
                Purge expired (30+ days)
              </Button>
            )}
            <Button
              variant="destructive"
              size="sm"
              disabled={isPending}
              onClick={() => setConfirmState({ kind: "empty" })}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Empty Trash
            </Button>
          </div>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-200"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {totalItems === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
          Trash is empty.
        </div>
      ) : (
        <div className="space-y-6">
          {topics.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Topics ({topics.length})
              </h3>
              <ul className="divide-y rounded-xl border bg-card">
                {topics.map((topic) => {
                  const left = daysRemaining(topic.deleted_at);
                  return (
                    <li
                      key={topic.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <TopicIcon
                          icon={topic.icon}
                          colour={topic.colour}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {topic.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {left === 0
                              ? "Expired (over 30 days)"
                              : `${left} ${left === 1 ? "day" : "days"} left`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleRestoreTopic(topic.id)}
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          Restore
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          disabled={isPending}
                          onClick={() =>
                            setConfirmState({
                              kind: "topic",
                              id: topic.id,
                              name: topic.name,
                            })
                          }
                        >
                          Delete forever
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {resources.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Resources ({resources.length})
              </h3>
              <ul className="divide-y rounded-xl border bg-card">
                {resources.map((resource) => {
                  const left = daysRemaining(resource.deleted_at);
                  return (
                    <li
                      key={resource.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ResourceTypeBadge type={resource.type} />
                          <span className="truncate text-sm font-medium">
                            {resource.title}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {left === 0
                            ? "Expired (over 30 days)"
                            : `${left} ${left === 1 ? "day" : "days"} left`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleRestoreResource(resource.id)}
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          Restore
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          disabled={isPending}
                          onClick={() =>
                            setConfirmState({
                              kind: "resource",
                              id: resource.id,
                              title: resource.title,
                            })
                          }
                        >
                          Delete forever
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <Dialog
        open={confirmState !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {confirmState?.kind === "empty"
                ? "Empty Trash?"
                : confirmState?.kind === "expired"
                  ? "Purge expired items?"
                  : confirmState?.kind === "topic"
                    ? `Permanently delete “${confirmState.name}”?`
                    : confirmState?.kind === "resource"
                      ? `Permanently delete “${confirmState.title}”?`
                      : "Confirm permanent deletion"}
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. Any uploaded PDFs associated with
              deleted items will also be removed from private storage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmState(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmedDelete}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

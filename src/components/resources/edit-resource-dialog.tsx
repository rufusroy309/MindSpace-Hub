"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TagInput } from "@/components/resources/tag-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateResource } from "@/lib/resources/actions";
import type { ResourceWithTags } from "@/lib/resources/types";
import type { FlatTopicOption } from "@/lib/topics/types";

export function EditResourceDialog({
  resource,
  parentOptions,
  existingTags,
  open,
  onOpenChange,
}: {
  resource: ResourceWithTags;
  parentOptions: FlatTopicOption[];
  existingTags: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(resource.title);
  const [url, setUrl] = useState(resource.url ?? "");
  const [topicId, setTopicId] = useState(resource.topic_id ?? "inbox");
  const [note, setNote] = useState(resource.note ?? "");
  const [tags, setTags] = useState(resource.tags.map((t) => t.name));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canEditUrl =
    resource.type !== "pdf_upload" && resource.type !== "note";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await updateResource({
        id: resource.id,
        title,
        url: canEditUrl ? url : null,
        note,
        topicId,
        tags,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit / Move resource</DialogTitle>
          <DialogDescription>
            Update details, notes, or tags, or move this item to another topic
            or Inbox.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`edit-res-title-${resource.id}`}>Title</Label>
            <Input
              id={`edit-res-title-${resource.id}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={isPending}
            />
          </div>

          {canEditUrl && (
            <div className="space-y-2">
              <Label htmlFor={`edit-res-url-${resource.id}`}>URL</Label>
              <Input
                id={`edit-res-url-${resource.id}`}
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                disabled={isPending}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor={`edit-res-topic-${resource.id}`}>Topic</Label>
            <Select
              value={topicId}
              onValueChange={(value) => setTopicId(value ?? "inbox")}
              disabled={isPending}
            >
              <SelectTrigger
                id={`edit-res-topic-${resource.id}`}
                className="w-full"
              >
                <SelectValue placeholder="Inbox (sort later)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inbox">Inbox (sort later)</SelectItem>
                {parentOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {"\u00A0".repeat(option.depth * 3)}
                    {option.depth > 0 ? "└ " : ""}
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`edit-res-note-${resource.id}`}>Note</Label>
            <textarea
              id={`edit-res-note-${resource.id}`}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={isPending}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`edit-res-tags-${resource.id}`}>Tags</Label>
            <TagInput
              id={`edit-res-tags-${resource.id}`}
              value={tags}
              onChange={setTags}
              existingTags={existingTags}
              disabled={isPending}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

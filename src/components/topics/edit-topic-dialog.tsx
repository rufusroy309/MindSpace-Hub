"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { updateTopic } from "@/lib/topics/actions";
import {
  DEFAULT_TOPIC_COLOUR,
  DEFAULT_TOPIC_ICON,
  TOPIC_COLOURS,
  TOPIC_ICONS,
} from "@/lib/topics/constants";
import type { FlatTopicOption, TopicRecord } from "@/lib/topics/types";
import { getDescendantIds } from "@/lib/topics/utils";
import { cn } from "@/lib/utils";

export function EditTopicDialog({
  topic,
  allTopics,
  parentOptions,
  open,
  onOpenChange,
  redirectOnChange = false,
}: {
  topic: Pick<TopicRecord, "id" | "name" | "parent_id" | "icon" | "colour">;
  allTopics: Pick<TopicRecord, "id" | "parent_id">[];
  parentOptions: FlatTopicOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectOnChange?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(topic.name);
  const [parentId, setParentId] = useState<string>(topic.parent_id ?? "none");
  const [icon, setIcon] = useState<string>(topic.icon ?? DEFAULT_TOPIC_ICON);
  const [colour, setColour] = useState<string>(
    topic.colour ?? DEFAULT_TOPIC_COLOUR
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Exclude this topic and all its descendants so circular loops cannot be picked
  const validParentOptions = useMemo(() => {
    const blockedIds = getDescendantIds(allTopics, topic.id);
    blockedIds.add(topic.id);
    return parentOptions.filter((option) => !blockedIds.has(option.id));
  }, [allTopics, parentOptions, topic.id]);

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (nextOpen) {
      setName(topic.name);
      setParentId(topic.parent_id ?? "none");
      setIcon(topic.icon ?? DEFAULT_TOPIC_ICON);
      setColour(topic.colour ?? DEFAULT_TOPIC_COLOUR);
      setError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("id", topic.id);
    formData.set("name", name);
    formData.set("parentId", parentId);
    formData.set("icon", icon);
    formData.set("colour", colour);

    startTransition(async () => {
      const result = await updateTopic(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      if (redirectOnChange && result.redirectTo) {
        router.push(result.redirectTo);
      }
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit topic</DialogTitle>
          <DialogDescription>
            Rename this topic, update its look, or move it under another topic.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`edit-topic-name-${topic.id}`}>Name</Label>
            <Input
              id={`edit-topic-name-${topic.id}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`edit-topic-parent-${topic.id}`}>
              Parent topic
            </Label>
            <Select
              value={parentId}
              onValueChange={(value) => setParentId(value ?? "none")}
              disabled={isPending}
            >
              <SelectTrigger
                id={`edit-topic-parent-${topic.id}`}
                className="w-full"
              >
                <SelectValue placeholder="None (main topic)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (main topic)</SelectItem>
                {validParentOptions.map((option) => (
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
            <Label>Icon</Label>
            <div className="grid grid-cols-8 gap-1.5">
              {TOPIC_ICONS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={icon === key}
                  onClick={() => setIcon(key)}
                  disabled={isPending}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-md border transition-colors hover:bg-accent",
                    icon === key
                      ? "border-primary bg-accent text-foreground ring-1 ring-primary"
                      : "border-border text-muted-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Colour</Label>
            <div className="flex flex-wrap gap-2">
              {TOPIC_COLOURS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={colour === item.value}
                  onClick={() => setColour(item.value)}
                  disabled={isPending}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-105",
                    colour === item.value
                      ? "border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: item.value }}
                />
              ))}
            </div>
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

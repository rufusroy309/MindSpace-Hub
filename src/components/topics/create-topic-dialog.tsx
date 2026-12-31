"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { createTopic } from "@/lib/topics/actions";
import {
  DEFAULT_TOPIC_COLOUR,
  DEFAULT_TOPIC_ICON,
  TOPIC_COLOURS,
  TOPIC_ICONS,
} from "@/lib/topics/constants";
import type { FlatTopicOption } from "@/lib/topics/types";
import { cn } from "@/lib/utils";

export function CreateTopicDialog({
  parentOptions,
  defaultParentId = null,
  triggerLabel = "Create new",
  triggerVariant = "default",
  triggerSize = "default",
  triggerClassName,
}: {
  parentOptions: FlatTopicOption[];
  defaultParentId?: string | null;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary" | "ghost";
  triggerSize?: "default" | "sm" | "lg" | "icon";
  triggerClassName?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string>(defaultParentId ?? "none");
  const [icon, setIcon] = useState<string>(DEFAULT_TOPIC_ICON);
  const [colour, setColour] = useState<string>(DEFAULT_TOPIC_COLOUR);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setName("");
      setParentId(defaultParentId ?? "none");
      setIcon(DEFAULT_TOPIC_ICON);
      setColour(DEFAULT_TOPIC_COLOUR);
      setError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("name", name);
    formData.set("parentId", parentId);
    formData.set("icon", icon);
    formData.set("colour", colour);

    startTransition(async () => {
      const result = await createTopic(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      if (result.redirectTo) {
        router.push(result.redirectTo);
      }
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant={triggerVariant}
            size={triggerSize}
            className={triggerClassName}
          />
        }
      >
        <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {defaultParentId ? "Create subtopic" : "Create new topic"}
          </DialogTitle>
          <DialogDescription>
            Add a main topic or nest it inside an existing topic.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="create-topic-name">Name</Label>
            <Input
              id="create-topic-name"
              placeholder="e.g. Machine Learning"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="create-topic-parent">Parent topic</Label>
            <Select
              value={parentId}
              onValueChange={(value) => setParentId(value ?? "none")}
              disabled={isPending}
            >
              <SelectTrigger id="create-topic-parent" className="w-full">
                <SelectValue placeholder="None (main topic)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (main topic)</SelectItem>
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
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating..." : "Create topic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Link2,
  Loader2,
  Plus,
  StickyNote,
  Upload,
} from "lucide-react";
import { TagInput } from "@/components/resources/tag-input";
import { ResourceTypeBadge } from "@/components/resources/resource-type-badge";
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
import { checkDuplicateLink, createResource } from "@/lib/resources/actions";
import {
  MAX_PDF_UPLOAD_BYTES,
  type DuplicateMatch,
  type ResourceType,
} from "@/lib/resources/types";
import {
  detectResourceTypeFromUrl,
  isValidHttpUrl,
  sanitizeStorageFileName,
} from "@/lib/resources/url-utils";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import type { FlatTopicOption } from "@/lib/topics/types";
import { cn } from "@/lib/utils";

type Mode = "link" | "pdf_upload" | "note";

export function AddResourceDialog({
  parentOptions,
  existingTags,
  defaultTopicId = null,
  triggerLabel = "Add resource",
  triggerVariant = "default",
  triggerSize = "default",
  triggerClassName,
  stacked = false,
}: {
  parentOptions: FlatTopicOption[];
  existingTags: string[];
  defaultTopicId?: string | null;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "secondary" | "ghost";
  triggerSize?: "default" | "sm" | "lg" | "icon";
  triggerClassName?: string;
  stacked?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("link");
  const [url, setUrl] = useState("");
  const [detectedType, setDetectedType] = useState<ResourceType>("article");
  const [title, setTitle] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [topicId, setTopicId] = useState<string>(defaultTopicId ?? "inbox");
  const [tags, setTags] = useState<string[]>([]);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const [previewMessage, setPreviewMessage] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<DuplicateMatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const busy = isPending || isUploading;

  const resetForm = () => {
    setMode("link");
    setUrl("");
    setDetectedType("article");
    setTitle("");
    setThumbnailUrl(null);
    setNote("");
    setTopicId(defaultTopicId ?? "inbox");
    setTags([]);
    setPdfFile(null);
    setPreviewMessage(null);
    setDuplicate(null);
    setError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      resetForm();
    }
  };

  const handleUrlInspect = async (raw: string) => {
    const trimmed = raw.trim();
    setDuplicate(null);
    setPreviewMessage(null);

    if (!trimmed || !isValidHttpUrl(trimmed)) return;

    const type = detectResourceTypeFromUrl(trimmed);
    setDetectedType(type);

    setIsFetchingPreview(true);
    try {
      const [dupResult, previewRes] = await Promise.all([
        checkDuplicateLink(trimmed),
        fetch(`/api/preview?url=${encodeURIComponent(trimmed)}`).catch(() => null),
      ]);

      if (dupResult) {
        setDuplicate(dupResult);
      }

      if (previewRes && previewRes.ok) {
        const preview = (await previewRes.json()) as {
          type?: ResourceType;
          title?: string | null;
          thumbnailUrl?: string | null;
          previewUnavailable?: boolean;
        };
        if (preview.type) setDetectedType(preview.type);
        if (preview.thumbnailUrl) setThumbnailUrl(preview.thumbnailUrl);
        if (preview.title && !title.trim()) {
          setTitle(preview.title);
          setPreviewMessage(null);
        } else if (preview.previewUnavailable) {
          setPreviewMessage(
            type === "instagram"
              ? "Instagram blocks automatic previews. Type a title and note below."
              : "Could not fetch preview automatically. You can type the title and still save."
          );
        }
      } else {
        setPreviewMessage(
          "Could not fetch preview automatically. You can type the title and still save."
        );
      }
    } finally {
      setIsFetchingPreview(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setPdfFile(null);
      return;
    }

    if (file.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    if (file.size > MAX_PDF_UPLOAD_BYTES) {
      setError(
        "File is larger than 10 MB. Upload it to Google Drive and paste the link instead."
      );
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    setPdfFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter a title.");
      return;
    }

    if (mode === "link") {
      if (!url.trim() || !isValidHttpUrl(url)) {
        setError("Please enter a valid http(s) URL.");
        return;
      }

      startTransition(async () => {
        const result = await createResource({
          type: detectedType,
          title,
          url,
          thumbnailUrl,
          note,
          topicId,
          tags,
        });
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
      return;
    }

    if (mode === "note") {
      startTransition(async () => {
        const result = await createResource({
          type: "note",
          title,
          note,
          topicId,
          tags,
        });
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
      return;
    }

    // Direct-to-Supabase PDF upload (avoids Next.js/Vercel 4.5 MB Server Action limit)
    if (!pdfFile) {
      setError("Please select a PDF file (up to 10 MB).");
      return;
    }
    if (pdfFile.type !== "application/pdf") {
      setError("Only PDF files are allowed.");
      return;
    }
    if (pdfFile.size > MAX_PDF_UPLOAD_BYTES) {
      setError(
        "File is larger than 10 MB. Upload it to Google Drive and paste the link instead."
      );
      return;
    }

    setIsUploading(true);
    try {
      const supabase = createBrowserSupabase();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setError("Please sign in again before uploading.");
        setIsUploading(false);
        return;
      }

      const safeName = sanitizeStorageFileName(pdfFile.name);
      const uniqueId = crypto.randomUUID();
      const filePath = `${user.id}/${uniqueId}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("pdfs")
        .upload(filePath, pdfFile, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        setIsUploading(false);
        return;
      }

      const result = await createResource({
        type: "pdf_upload",
        title,
        filePath,
        note,
        topicId,
        tags,
      });

      if (result.error) {
        setError(result.error);
        setIsUploading(false);
        return;
      }

      setOpen(false);
      if (result.redirectTo) {
        router.push(result.redirectTo);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload PDF."
      );
    } finally {
      setIsUploading(false);
    }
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
        <Plus
          className={stacked ? "h-5 w-5" : "mr-1.5 h-4 w-4"}
          aria-hidden="true"
        />
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add resource</DialogTitle>
          <DialogDescription>
            Save a link, upload a PDF (up to 10 MB), or write a quick note.
          </DialogDescription>
        </DialogHeader>

        {/* Mode switch */}
        <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-muted p-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode("link");
              setError(null);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              mode === "link"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Link2 className="h-3.5 w-3.5" />
            Link
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode("pdf_upload");
              setError(null);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              mode === "pdf_upload"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Upload className="h-3.5 w-3.5" />
            PDF ≤ 10 MB
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode("note");
              setError(null);
            }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              mode === "note"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <StickyNote className="h-3.5 w-3.5" />
            Note
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "link" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="add-resource-url">URL</Label>
                {url.trim() && isValidHttpUrl(url) && (
                  <ResourceTypeBadge type={detectedType} />
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  id="add-resource-url"
                  type="url"
                  placeholder="https://youtube.com/..., Instagram reel, Drive PDF, or article"
                  value={url}
                  onChange={(e) => {
                    const next = e.target.value;
                    setUrl(next);
                    if (isValidHttpUrl(next)) {
                      setDetectedType(detectResourceTypeFromUrl(next));
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData("text");
                    if (pasted) {
                      setTimeout(() => void handleUrlInspect(pasted), 0);
                    }
                  }}
                  onBlur={() => void handleUrlInspect(url)}
                  required
                  disabled={busy}
                />
                {isFetchingPreview && (
                  <div className="flex items-center px-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                )}
              </div>

              {duplicate && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="space-y-1">
                    <p className="font-medium">
                      This link is already saved in{" "}
                      <Link
                        href={duplicate.locationPath}
                        className="underline"
                        onClick={() => setOpen(false)}
                      >
                        {duplicate.locationLabel}
                      </Link>
                      .
                    </p>
                    <p className="text-muted-foreground">
                      Existing item:{" "}
                      <Link
                        href={`/resources/${duplicate.id}`}
                        className="font-medium underline"
                        onClick={() => setOpen(false)}
                      >
                        {duplicate.title}
                      </Link>
                    </p>
                  </div>
                </div>
              )}

              {previewMessage && (
                <p className="text-xs text-muted-foreground">{previewMessage}</p>
              )}
            </div>
          )}

          {mode === "pdf_upload" && (
            <div className="space-y-2">
              <Label htmlFor="add-resource-pdf">PDF file (max 10 MB)</Label>
              <Input
                id="add-resource-pdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                required
                disabled={busy}
              />
              <p className="text-xs text-muted-foreground">
                Uploaded directly to your private Supabase bucket. For PDFs over
                10 MB, switch to <strong>Link</strong> and paste a private
                Google Drive link.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="add-resource-title">Title</Label>
            <Input
              id="add-resource-title"
              placeholder="Give this item a clear searchable title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={busy}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-resource-topic">Topic</Label>
            <Select
              value={topicId}
              onValueChange={(value) => setTopicId(value ?? "inbox")}
              disabled={busy}
            >
              <SelectTrigger id="add-resource-topic" className="w-full">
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
            <Label htmlFor="add-resource-note">Note (optional)</Label>
            <textarea
              id="add-resource-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
              placeholder="Why did you save this? Key takeaways..."
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-resource-tags">Tags (optional)</Label>
            <TagInput
              id="add-resource-tags"
              value={tags}
              onChange={setTags}
              existingTags={existingTags}
              disabled={busy}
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
              onClick={() => setOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {isUploading
                ? "Uploading PDF..."
                : isPending
                  ? "Saving..."
                  : "Save resource"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

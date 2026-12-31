"use client";

import { useState, useTransition } from "react";
import { Download, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSignedPdfUrl } from "@/lib/resources/actions";

export function SignedPdfViewer({
  filePath,
  initialSignedUrl,
  title,
}: {
  filePath: string;
  initialSignedUrl: string | null;
  title: string;
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(initialSignedUrl);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const refreshLink = () => {
    setError(null);
    startTransition(async () => {
      const result = await getSignedPdfUrl(filePath);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSignedUrl(result.url);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {signedUrl && (
          <>
            <a
              href={signedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ExternalLink className="mr-1.5 h-4 w-4" />
              Open PDF
            </a>
            <a
              href={signedUrl}
              download
              className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-3 text-sm font-medium transition-colors hover:bg-accent"
            >
              <Download className="mr-1.5 h-4 w-4" />
              Download PDF
            </a>
          </>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={refreshLink}
          disabled={isPending}
        >
          <RefreshCw
            className={`mr-1.5 h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
          />
          Refresh link
        </Button>
        <span className="text-xs text-muted-foreground">
          Private signed link expires after 2 minutes.
        </span>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {signedUrl ? (
        <div className="overflow-hidden rounded-xl border bg-muted/30">
          <iframe
            src={signedUrl}
            title={title}
            className="h-[680px] w-full"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Could not load preview. Click <strong>Refresh link</strong> to
          generate a new signed URL.
        </div>
      )}
    </div>
  );
}

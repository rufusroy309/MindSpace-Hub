import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ResourceDetailActions } from "@/components/resources/resource-detail-actions";
import { ResourceTypeBadge } from "@/components/resources/resource-type-badge";
import { SignedPdfViewer } from "@/components/resources/signed-pdf-viewer";
import { TopicBreadcrumbs } from "@/components/topics/topic-breadcrumbs";
import {
  getAllTags,
  getInboxCount,
  getResourceById,
} from "@/lib/resources/queries";
import {
  getGoogleDrivePreviewUrl,
  getYouTubeEmbedUrl,
} from "@/lib/resources/url-utils";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";
import type { TopicNode } from "@/lib/topics/types";

function findBreadcrumbsById(
  nodes: TopicNode[],
  targetId: string,
  trail: TopicNode[] = []
): TopicNode[] | null {
  for (const node of nodes) {
    const nextTrail = [...trail, node];
    if (node.id === targetId) return nextTrail;
    if (node.children.length > 0) {
      const found = findBreadcrumbsById(node.children, targetId, nextTrail);
      if (found) return found;
    }
  }
  return null;
}

async function ResourceDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const [{ tree, flatOptions }, resourceData, tags, inboxCount] =
    await Promise.all([
      getTopicTreeData(),
      getResourceById(id),
      getAllTags(),
      getInboxCount(),
    ]);

  if (!resourceData) {
    notFound();
  }

  const { resource, signedPdfUrl } = resourceData;
  const existingTags = tags.map((t) => t.name);
  const breadcrumbs = resource.topic_id
    ? findBreadcrumbsById(tree, resource.topic_id) ?? []
    : [];
  const backHref =
    breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].path : "/inbox";
  const backLabel =
    breadcrumbs.length > 0
      ? `Back to ${breadcrumbs[breadcrumbs.length - 1].name}`
      : "Back to Inbox";

  const ytEmbedUrl =
    resource.type === "youtube" && resource.url
      ? getYouTubeEmbedUrl(resource.url)
      : null;
  const drivePreviewUrl =
    resource.type === "pdf_drive" && resource.url
      ? getGoogleDrivePreviewUrl(resource.url)
      : null;

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
      existingTags={existingTags}
      inboxCount={inboxCount}
      defaultTopicId={resource.topic_id}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {breadcrumbs.length > 0 ? (
            <TopicBreadcrumbs breadcrumbs={breadcrumbs} />
          ) : (
            <Link
              href="/inbox"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          )}

          <Link
            href={backHref}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
        </div>

        <header className="space-y-4 border-b pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <ResourceTypeBadge type={resource.type} />
            {resource.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground"
              >
                {tag.name}
              </span>
            ))}
          </div>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {resource.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {resource.url && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <ExternalLink className="mr-1.5 h-4 w-4" />
                Open original
              </a>
            )}
            <ResourceDetailActions
              resource={resource}
              parentOptions={flatOptions}
              existingTags={existingTags}
              fallbackRedirect={backHref}
            />
          </div>
        </header>

        {/* Preview area */}
        <section className="space-y-4">
          {ytEmbedUrl && (
            <div className="overflow-hidden rounded-xl border bg-black">
              <div className="aspect-video w-full">
                <iframe
                  src={ytEmbedUrl}
                  title={resource.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            </div>
          )}

          {resource.type === "pdf_drive" && drivePreviewUrl && (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-xl border bg-muted/30">
                <iframe
                  src={drivePreviewUrl}
                  title={resource.title}
                  className="h-[680px] w-full"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Private Google Drive PDF previews work while signed in to the
                owner Google account. If the preview does not load, use{" "}
                <strong>Open original</strong> above.
              </p>
            </div>
          )}

          {resource.type === "pdf_upload" && resource.file_path && (
            <SignedPdfViewer
              filePath={resource.file_path}
              initialSignedUrl={signedPdfUrl}
              title={resource.title}
            />
          )}

          {(resource.type === "instagram" || resource.type === "article") &&
            resource.thumbnail_url && (
              <div className="overflow-hidden rounded-xl border bg-muted/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resource.thumbnail_url}
                  alt={resource.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-full object-cover"
                />
              </div>
            )}

          {resource.type === "instagram" && (
            <p className="text-xs text-muted-foreground">
              Instagram blocks embedded previews for many reels. Use{" "}
              <strong>Open original</strong> above to watch it on Instagram.
            </p>
          )}
        </section>

        {/* Note */}
        <section className="space-y-2 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Note
          </h2>
          {resource.note ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {resource.note}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              No note added yet. Click <strong>Edit / Move</strong> to add one.
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
}

export default function ResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading resource...
        </main>
      }
    >
      <ResourceDetailContent params={params} />
    </Suspense>
  );
}

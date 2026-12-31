import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AddResourceDialog } from "@/components/resources/add-resource-dialog";
import { ResourceCard } from "@/components/resources/resource-card";
import { CreateTopicDialog } from "@/components/topics/create-topic-dialog";
import { TopicBreadcrumbs } from "@/components/topics/topic-breadcrumbs";
import { TopicCard } from "@/components/topics/topic-card";
import { TopicHeaderActions } from "@/components/topics/topic-header-actions";
import { TopicIcon } from "@/components/topics/topic-icon";
import { TopicResourceFilters } from "@/components/topics/topic-resource-filters";
import {
  getAllTags,
  getInboxCount,
  getResourcesByTopic,
} from "@/lib/resources/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";
import { resolveTopicPath } from "@/lib/topics/utils";

async function TopicPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ type?: string; tag?: string }>;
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

  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const selectedType = query.type?.trim() || "all";
  const selectedTagId = query.tag?.trim() || "all";

  const [{ records, tree, flatOptions }, tags, inboxCount] = await Promise.all([
    getTopicTreeData(),
    getAllTags(),
    getInboxCount(),
  ]);
  const resolved = resolveTopicPath(records, slug);

  if (!resolved) {
    notFound();
  }

  const { topic, breadcrumbs, children, siblings } = resolved;
  const siblingIndex = siblings.findIndex((s) => s.id === topic.id);
  const allResources = await getResourcesByTopic(topic.id);
  const filteredResources = allResources.filter((resource) => {
    if (selectedType !== "all" && resource.type !== selectedType) {
      return false;
    }
    if (
      selectedTagId !== "all" &&
      !resource.tags.some((tag) => tag.id === selectedTagId)
    ) {
      return false;
    }
    return true;
  });

  const existingTags = tags.map((t) => t.name);
  const hasFilters = selectedType !== "all" || selectedTagId !== "all";

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
      existingTags={existingTags}
      inboxCount={inboxCount}
      defaultTopicId={topic.id}
    >
      <div className="space-y-8">
        <TopicBreadcrumbs breadcrumbs={breadcrumbs} />

        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div className="flex items-center gap-3.5">
            <TopicIcon icon={topic.icon} colour={topic.colour} size="lg" />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {topic.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {children.length}{" "}
                {children.length === 1 ? "subtopic" : "subtopics"} ·{" "}
                {allResources.length}{" "}
                {allResources.length === 1 ? "resource" : "resources"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AddResourceDialog
              parentOptions={flatOptions}
              existingTags={existingTags}
              defaultTopicId={topic.id}
              triggerLabel="Add resource"
            />
            <CreateTopicDialog
              parentOptions={flatOptions}
              defaultParentId={topic.id}
              triggerLabel="Create subtopic"
              triggerVariant="outline"
            />
            <TopicHeaderActions
              topic={topic}
              allTopics={records}
              parentOptions={flatOptions}
              canMoveUp={siblingIndex > 0}
              canMoveDown={siblingIndex < siblings.length - 1}
            />
          </div>
        </header>

        {children.length > 0 && (
          <section aria-labelledby="subtopics-heading" className="space-y-4">
            <h2
              id="subtopics-heading"
              className="text-sm font-medium uppercase tracking-wider text-muted-foreground"
            >
              Subtopics
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {children.map((child, index) => (
                <TopicCard
                  key={child.id}
                  topic={child}
                  allTopics={records}
                  parentOptions={flatOptions}
                  canMoveUp={index > 0}
                  canMoveDown={index < children.length - 1}
                />
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="resources-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="resources-heading"
              className="text-sm font-medium uppercase tracking-wider text-muted-foreground"
            >
              Resources
            </h2>

            {allResources.length > 0 && (
              <TopicResourceFilters
                basePath={topic.path}
                selectedType={selectedType}
                selectedTagId={selectedTagId}
                tags={tags}
              />
            )}
          </div>

          {allResources.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
              <p className="text-sm font-medium text-foreground">
                No resources saved in {topic.name} yet
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Save a YouTube video, Instagram reel, Google Drive PDF, PDF
                upload (up to 10 MB), article, or quick note.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <AddResourceDialog
                  parentOptions={flatOptions}
                  existingTags={existingTags}
                  defaultTopicId={topic.id}
                  triggerLabel="Add your first resource"
                />
                <CreateTopicDialog
                  parentOptions={flatOptions}
                  defaultParentId={topic.id}
                  triggerLabel="Create subtopic"
                  triggerVariant="outline"
                />
              </div>
            </div>
          ) : filteredResources.length === 0 && hasFilters ? (
            <div className="rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
              No resources match the selected type or tag filter.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  parentOptions={flatOptions}
                  existingTags={existingTags}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

export default function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ type?: string; tag?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading topic...
        </main>
      }
    >
      <TopicPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

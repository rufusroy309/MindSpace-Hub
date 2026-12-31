import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CreateTopicDialog } from "@/components/topics/create-topic-dialog";
import { TopicBreadcrumbs } from "@/components/topics/topic-breadcrumbs";
import { TopicCard } from "@/components/topics/topic-card";
import { TopicHeaderActions } from "@/components/topics/topic-header-actions";
import { TopicIcon } from "@/components/topics/topic-icon";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";
import { resolveTopicPath } from "@/lib/topics/utils";

async function TopicPageContent({
  params,
}: {
  params: Promise<{ slug: string[] }>;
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

  const { slug } = await params;
  const { records, tree, flatOptions } = await getTopicTreeData();
  const resolved = resolveTopicPath(records, slug);

  if (!resolved) {
    notFound();
  }

  const { topic, breadcrumbs, children, siblings } = resolved;
  const siblingIndex = siblings.findIndex((s) => s.id === topic.id);

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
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
                {children.length === 0
                  ? "No subtopics yet"
                  : `${children.length} ${children.length === 1 ? "subtopic" : "subtopics"}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
          <h2
            id="resources-heading"
            className="text-sm font-medium uppercase tracking-wider text-muted-foreground"
          >
            Resources
          </h2>
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No resources saved in {topic.name} yet
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Resource saving (YouTube, Instagram, Google Drive PDFs, uploads,
              and notes) will be enabled in Step 3.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button disabled title="Coming in Step 3">
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Add your first resource
              </Button>
              <CreateTopicDialog
                parentOptions={flatOptions}
                defaultParentId={topic.id}
                triggerLabel="Create subtopic"
                triggerVariant="outline"
              />
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function TopicPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading topic...
        </main>
      }
    >
      <TopicPageContent params={params} />
    </Suspense>
  );
}

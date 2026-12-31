import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Inbox } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AddResourceDialog } from "@/components/resources/add-resource-dialog";
import { ResourceCard } from "@/components/resources/resource-card";
import { CreateTopicDialog } from "@/components/topics/create-topic-dialog";
import { SeedStarterButton } from "@/components/topics/seed-starter-button";
import { TopicCard } from "@/components/topics/topic-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getAllTags,
  getInboxCount,
  getRecentResources,
} from "@/lib/resources/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";

async function HomeContent() {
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

  const [{ records, tree, flatOptions }, recentResources, inboxCount, tags] =
    await Promise.all([
      getTopicTreeData(),
      getRecentResources(6),
      getInboxCount(),
      getAllTags(),
    ]);

  const existingTags = tags.map((t) => t.name);

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
      existingTags={existingTags}
      inboxCount={inboxCount}
    >
      <div className="space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Personal Library
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse your main topics or save a new link, PDF, or note.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AddResourceDialog
              parentOptions={flatOptions}
              existingTags={existingTags}
              triggerLabel="Add resource"
            />
            <CreateTopicDialog
              parentOptions={flatOptions}
              triggerLabel="Create new"
              triggerVariant="outline"
            />
          </div>
        </header>

        {/* Inbox summary strip */}
        <Link
          href="/inbox"
          className="flex items-center justify-between rounded-xl border bg-card px-4 py-3.5 transition-colors hover:border-foreground/25"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Inbox className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium">Inbox</p>
              <p className="text-xs text-muted-foreground">
                {inboxCount === 0
                  ? "No unsorted items"
                  : `${inboxCount} unsorted ${inboxCount === 1 ? "item" : "items"} waiting to be filed`}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </Link>

        {tree.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Start your library</CardTitle>
              <CardDescription>
                Seed the starter hierarchy (Learning, Innovation, Cooking,
                Communication, with AI, 3D Design, ML, DL, LLM, and RAG) or
                create your first topic manually.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <SeedStarterButton />
              <CreateTopicDialog
                parentOptions={flatOptions}
                triggerLabel="Create custom topic"
                triggerVariant="outline"
              />
            </CardContent>
          </Card>
        ) : (
          <section aria-labelledby="main-topics-heading" className="space-y-4">
            <h2
              id="main-topics-heading"
              className="text-sm font-medium uppercase tracking-wider text-muted-foreground"
            >
              Main topics
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tree.map((topic, index) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  allTopics={records}
                  parentOptions={flatOptions}
                  canMoveUp={index > 0}
                  canMoveDown={index < tree.length - 1}
                />
              ))}
            </div>
          </section>
        )}

        {recentResources.length > 0 && (
          <section
            aria-labelledby="recent-resources-heading"
            className="space-y-4"
          >
            <h2
              id="recent-resources-heading"
              className="text-sm font-medium uppercase tracking-wider text-muted-foreground"
            >
              Recently added
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentResources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  parentOptions={flatOptions}
                  existingTags={existingTags}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading library...
        </main>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

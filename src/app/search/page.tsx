import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ResourceCard } from "@/components/resources/resource-card";
import { SearchFilters } from "@/components/search/search-filters";
import { getAllTags, getInboxCount } from "@/lib/resources/queries";
import { searchResources } from "@/lib/search/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";

async function SearchPageContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    topic?: string;
    tag?: string;
  }>;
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

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const type = params.type?.trim() ?? "all";
  const topic = params.topic?.trim() ?? "all";
  const tagId = params.tag?.trim() ?? "all";

  const [{ tree, flatOptions }, tags, inboxCount, searchResult] =
    await Promise.all([
      getTopicTreeData(),
      getAllTags(),
      getInboxCount(),
      searchResources({ query, type, topic, tagId }),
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
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Search
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search titles, notes, tags, and topic names (including nested
            subtopics).
          </p>
        </header>

        <SearchFilters
          key={`${query}-${type}-${topic}-${tagId}`}
          initialQuery={query}
          initialType={type}
          initialTopic={topic}
          initialTagId={tagId}
          topicOptions={flatOptions}
          tags={tags}
        />

        {searchResult.error ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <p className="font-medium">Search error: {searchResult.error}</p>
            <p className="mt-1 text-xs">
              Make sure you have run{" "}
              <code className="font-mono">
                supabase/migrations/0002_search.sql
              </code>{" "}
              in the Supabase SQL Editor.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {searchResult.results.length}{" "}
                {searchResult.results.length === 1 ? "result" : "results"}
                {query ? ` for “${query}”` : ""}
              </span>
              <span>{searchResult.durationMs} ms</span>
            </div>

            {searchResult.results.length === 0 ? (
              <div className="rounded-xl border border-dashed px-6 py-12 text-center">
                <p className="text-sm font-medium text-foreground">
                  No matching items found
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different word or clear one of the active filters.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {searchResult.results.map((resource) => (
                  <ResourceCard
                    key={resource.id}
                    resource={resource}
                    parentOptions={flatOptions}
                    existingTags={existingTags}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    topic?: string;
    tag?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Searching...
        </main>
      }
    >
      <SearchPageContent searchParams={searchParams} />
    </Suspense>
  );
}

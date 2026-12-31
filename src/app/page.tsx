import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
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

  const { records, tree, flatOptions } = await getTopicTreeData();

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
    >
      <div className="space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Personal Library
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse your main topics or create a new one.
            </p>
          </div>
          <CreateTopicDialog
            parentOptions={flatOptions}
            triggerLabel="Create new"
          />
        </header>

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

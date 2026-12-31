import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AddResourceDialog } from "@/components/resources/add-resource-dialog";
import { ResourceCard } from "@/components/resources/resource-card";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  getAllTags,
  getInboxResources,
} from "@/lib/resources/queries";
import { getTopicTreeData } from "@/lib/topics/queries";

async function InboxContent() {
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

  const [{ tree, flatOptions }, inboxResources, tags] = await Promise.all([
    getTopicTreeData(),
    getInboxResources(),
    getAllTags(),
  ]);

  const existingTags = tags.map((t) => t.name);

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
      existingTags={existingTags}
      inboxCount={inboxResources.length}
    >
      <div className="space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Inbox
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {inboxResources.length === 0
                  ? "All caught up — no unsorted items."
                  : `${inboxResources.length} unsorted ${inboxResources.length === 1 ? "item" : "items"}. Use Edit / Move to file them into a topic.`}
              </p>
            </div>
          </div>

          <AddResourceDialog
            parentOptions={flatOptions}
            existingTags={existingTags}
            triggerLabel="Add to Inbox"
          />
        </header>

        {inboxResources.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              Your Inbox is empty
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Save a link or PDF without picking a topic and it will appear here
              to sort later.
            </p>
            <div className="mt-5">
              <AddResourceDialog
                parentOptions={flatOptions}
                existingTags={existingTags}
                triggerLabel="Add your first resource"
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inboxResources.map((resource) => (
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
    </AppShell>
  );
}

export default function InboxPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading inbox...
        </main>
      }
    >
      <InboxContent />
    </Suspense>
  );
}

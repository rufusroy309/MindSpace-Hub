import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signOut } from "@/app/login/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent() {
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

  const { count: topicCount, error: topicsError } = await supabase
    .from("topics")
    .select("*", { count: "exact", head: true })
    .is("deleted_at", null);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-12">
      <header className="flex items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Personal Knowledge Hub
          </h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {user.email}
          </p>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Step 1: Foundation Ready</CardTitle>
          <CardDescription>
            Authentication and database connection check.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-muted-foreground">Supabase session</span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              Authenticated
            </span>
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-muted-foreground">
              Topics table (RLS check)
            </span>
            {topicsError ? (
              <span className="font-medium text-destructive">
                Error: {topicsError.message}
              </span>
            ) : (
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                Connected ({topicCount ?? 0} topics)
              </span>
            )}
          </div>

          <p className="pt-1 text-muted-foreground">
            Next up: Step 2 will add the reusable topic pages, sidebar, nested
            subtopics, and breadcrumbs.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Checking session...
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

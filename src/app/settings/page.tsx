import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TagsManager } from "@/components/settings/tags-manager";
import { TrashManager } from "@/components/settings/trash-manager";
import { ThemeSelector } from "@/components/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getInboxCount } from "@/lib/resources/queries";
import { getTagsWithCounts, getTrashData } from "@/lib/settings/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getTopicTreeData } from "@/lib/topics/queries";

async function SettingsContent() {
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

  const [{ tree, flatOptions }, trash, tagsWithCounts, inboxCount] =
    await Promise.all([
      getTopicTreeData(),
      getTrashData(),
      getTagsWithCounts(),
      getInboxCount(),
    ]);

  const existingTags = tagsWithCounts.map((t) => t.name);

  return (
    <AppShell
      userEmail={user.email ?? ""}
      tree={tree}
      flatOptions={flatOptions}
      existingTags={existingTags}
      inboxCount={inboxCount}
    >
      <div className="space-y-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Export backups, manage tags, and restore or empty items in Trash.
          </p>
        </header>

        {/* Theme */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Follow your device theme automatically, or choose Light or Dark
              mode.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeSelector />
          </CardContent>
        </Card>

        {/* Export (R14) */}
        <Card>
          <CardHeader>
            <CardTitle>Export Backup (CSV)</CardTitle>
            <CardDescription>
              Download all active links, notes, topic paths, and tags as a CSV
              spreadsheet. Uploaded PDFs can be downloaded individually from
              each resource page.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a
              href="/api/export"
              download
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          </CardContent>
        </Card>

        {/* Tags */}
        <Card>
          <CardHeader>
            <CardTitle>Tags</CardTitle>
            <CardDescription>
              Click any tag to filter matching items in Search, or remove tags
              you no longer need.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TagsManager tags={tagsWithCounts} />
          </CardContent>
        </Card>

        {/* Trash (R11) */}
        <Card>
          <CardHeader>
            <CardTitle>Trash</CardTitle>
            <CardDescription>
              Restore deleted topics and resources for up to 30 days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrashManager
              topics={trash.topics}
              resources={trash.resources}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
          Loading settings...
        </main>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu, X } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { AddResourceDialog } from "@/components/resources/add-resource-dialog";
import { GlobalSearchBar } from "@/components/search/global-search-bar";
import { CreateTopicDialog } from "@/components/topics/create-topic-dialog";
import { TopicSidebarTree } from "@/components/topics/topic-sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { FlatTopicOption, TopicNode } from "@/lib/topics/types";

export function AppShell({
  userEmail,
  tree,
  flatOptions,
  existingTags = [],
  inboxCount = 0,
  defaultTopicId = null,
  children,
}: {
  userEmail: string;
  tree: TopicNode[];
  flatOptions: FlatTopicOption[];
  existingTags?: string[];
  inboxCount?: number;
  defaultTopicId?: string | null;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-muted/20 md:flex">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            Knowledge Hub
          </Link>
        </div>

        <div className="space-y-2 px-3 pb-3">
          <AddResourceDialog
            parentOptions={flatOptions}
            existingTags={existingTags}
            defaultTopicId={defaultTopicId}
            triggerLabel="Add resource"
            triggerClassName="w-full justify-start"
          />
          <CreateTopicDialog
            parentOptions={flatOptions}
            triggerLabel="Create new topic"
            triggerVariant="outline"
            triggerClassName="w-full justify-start"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <TopicSidebarTree tree={tree} inboxCount={inboxCount} />
        </div>

        <Separator />
        <div className="flex items-center justify-between gap-2 p-3">
          <span
            className="truncate text-xs text-muted-foreground"
            title={userEmail}
          >
            {userEmail}
          </span>
          <form action={signOut}>
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-background shadow-xl">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-semibold tracking-tight"
              >
                Knowledge Hub
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2 p-3">
              <AddResourceDialog
                parentOptions={flatOptions}
                existingTags={existingTags}
                defaultTopicId={defaultTopicId}
                triggerLabel="Add resource"
                triggerClassName="w-full justify-start"
              />
              <CreateTopicDialog
                parentOptions={flatOptions}
                triggerLabel="Create new topic"
                triggerVariant="outline"
                triggerClassName="w-full justify-start"
              />
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4">
              <TopicSidebarTree
                tree={tree}
                inboxCount={inboxCount}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>

            <Separator />
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="truncate text-xs text-muted-foreground">
                {userEmail}
              </span>
              <form action={signOut}>
                <Button type="submit" variant="outline" size="sm">
                  Sign out
                </Button>
              </form>
            </div>
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-col gap-2 border-b px-4 py-2.5 md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 md:hidden">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link href="/" className="text-sm font-semibold tracking-tight">
              Knowledge Hub
            </Link>
            <AddResourceDialog
              parentOptions={flatOptions}
              existingTags={existingTags}
              defaultTopicId={defaultTopicId}
              triggerLabel="Add"
              triggerSize="sm"
            />
          </div>

          <GlobalSearchBar />
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

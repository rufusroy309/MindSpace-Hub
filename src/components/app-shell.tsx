"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Inbox, LogOut, Menu, Search, X } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { AddResourceDialog } from "@/components/resources/add-resource-dialog";
import { GlobalSearchBar } from "@/components/search/global-search-bar";
import { ThemeToggleButton } from "@/components/theme-toggle";
import { CreateTopicDialog } from "@/components/topics/create-topic-dialog";
import { TopicSidebarTree } from "@/components/topics/topic-sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { FlatTopicOption, TopicNode } from "@/lib/topics/types";
import { cn } from "@/lib/utils";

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
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === "/";
  const isSearch = pathname === "/search";
  const isInbox = pathname === "/inbox";

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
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
        <div className="flex items-center justify-between gap-1 p-3">
          <span
            className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
            title={userEmail}
          >
            {userEmail}
          </span>
          <ThemeToggleButton className="h-8 w-8" />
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

      {/* Mobile slide-out drawer (topics, settings, sign out) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground shadow-xl">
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
        <header className="sticky top-0 z-30 border-b bg-background/90 px-4 py-2 backdrop-blur md:py-2.5 md:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 md:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link href="/" className="text-sm font-semibold tracking-tight">
              Knowledge Hub
            </Link>
            <ThemeToggleButton className="h-9 w-9" />
          </div>

          <div className="mt-1.5 md:mt-0">
            <GlobalSearchBar />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:py-6 md:pb-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation bar: Home, Search, Add, Inbox */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-4 items-center">
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
              isHome
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>

          <Link
            href="/search"
            aria-current={isSearch ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
              isSearch
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            <span>Search</span>
          </Link>

          <div className="flex items-center justify-center">
            <AddResourceDialog
              parentOptions={flatOptions}
              existingTags={existingTags}
              defaultTopicId={defaultTopicId}
              triggerLabel="Add"
              triggerVariant="ghost"
              triggerSize="sm"
              stacked
              triggerClassName="flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-none px-0 text-[11px] font-medium text-primary hover:bg-accent/50"
            />
          </div>

          <Link
            href="/inbox"
            aria-current={isInbox ? "page" : undefined}
            className={cn(
              "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
              isInbox
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="relative">
              <Inbox className="h-5 w-5" aria-hidden="true" />
              {inboxCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {inboxCount > 99 ? "99+" : inboxCount}
                </span>
              )}
            </span>
            <span>Inbox</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Home,
  Inbox,
  Search,
  Settings,
} from "lucide-react";
import { TopicIcon } from "@/components/topics/topic-icon";
import type { TopicNode } from "@/lib/topics/types";
import { cn } from "@/lib/utils";

function SidebarNode({
  node,
  depth,
  pathname,
  onNavigate,
}: {
  node: TopicNode;
  depth: number;
  pathname: string;
  onNavigate?: () => void;
}) {
  const isActive = pathname === node.path;
  const isAncestor = pathname.startsWith(`${node.path}/`);
  const hasChildren = node.children.length > 0;
  const [expanded, setExpanded] = useState(depth === 0 || isAncestor || isActive);

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 rounded-md pr-1 text-sm transition-colors",
          isActive
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex h-6 w-5 shrink-0 items-center justify-center rounded hover:bg-background/60"
            aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="h-6 w-5 shrink-0" />
        )}

        <Link
          href={node.path}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5"
        >
          <TopicIcon icon={node.icon} colour={node.colour} size="xs" />
          <span className="truncate">{node.name}</span>
        </Link>
      </div>

      {hasChildren && expanded && (
        <div className="mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <SidebarNode
              key={child.id}
              node={child}
              depth={depth + 1}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TopicSidebarTree({
  tree,
  inboxCount = 0,
  onNavigate,
}: {
  tree: TopicNode[];
  inboxCount?: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isInbox = pathname === "/inbox";
  const isSearch = pathname === "/search";
  const isSettings = pathname === "/settings";

  return (
    <nav aria-label="Topics" className="space-y-1">
      <Link
        href="/"
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
          isHome
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Home</span>
      </Link>

      <Link
        href="/search"
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
          isSearch
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Search</span>
      </Link>

      <Link
        href="/inbox"
        onClick={onNavigate}
        className={cn(
          "flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
          isInbox
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <span className="flex items-center gap-2">
          <Inbox className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Inbox</span>
        </span>
        {inboxCount > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {inboxCount}
          </span>
        )}
      </Link>

      <Link
        href="/settings"
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
          isSettings
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Settings</span>
      </Link>

      <div className="pt-3">
        <p className="px-2.5 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Topics
        </p>
        {tree.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-muted-foreground">
            No topics yet.
          </p>
        ) : (
          <div className="space-y-0.5">
            {tree.map((node) => (
              <SidebarNode
                key={node.id}
                node={node}
                depth={0}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}

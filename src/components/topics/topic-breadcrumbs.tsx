import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import type { TopicNode } from "@/lib/topics/types";

export function TopicBreadcrumbs({ breadcrumbs }: { breadcrumbs: TopicNode[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
      <Link
        href="/"
        className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Home</span>
      </Link>

      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1;
        return (
          <span key={item.id} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isLast ? (
              <span
                aria-current="page"
                className="font-medium text-foreground"
              >
                {item.name}
              </span>
            ) : (
              <Link
                href={item.path}
                className="rounded px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
              >
                {item.name}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

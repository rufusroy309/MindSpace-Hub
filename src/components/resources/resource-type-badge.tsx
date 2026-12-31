import {
  FileText,
  Film,
  Globe,
  PlaySquare,
  StickyNote,
  Upload,
} from "lucide-react";
import {
  RESOURCE_TYPE_LABELS,
  type ResourceType,
} from "@/lib/resources/types";
import { cn } from "@/lib/utils";

export function ResourceTypeIcon({
  type,
  className = "h-4 w-4",
}: {
  type: ResourceType;
  className?: string;
}) {
  switch (type) {
    case "youtube":
      return <PlaySquare className={className} aria-hidden="true" />;
    case "instagram":
      return <Film className={className} aria-hidden="true" />;
    case "pdf_drive":
      return <FileText className={className} aria-hidden="true" />;
    case "pdf_upload":
      return <Upload className={className} aria-hidden="true" />;
    case "note":
      return <StickyNote className={className} aria-hidden="true" />;
    case "article":
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

export function ResourceTypeBadge({
  type,
  className,
}: {
  type: ResourceType;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground",
        className
      )}
    >
      <ResourceTypeIcon type={type} className="h-3 w-3" />
      <span>{RESOURCE_TYPE_LABELS[type]}</span>
    </span>
  );
}

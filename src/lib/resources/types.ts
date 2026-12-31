export type ResourceType =
  | "youtube"
  | "instagram"
  | "pdf_drive"
  | "pdf_upload"
  | "article"
  | "note";

export type TagRecord = {
  id: string;
  owner_id: string;
  name: string;
};

export type ResourceRecord = {
  id: string;
  owner_id: string;
  topic_id: string | null;
  type: ResourceType;
  title: string;
  url: string | null;
  file_path: string | null;
  thumbnail_url: string | null;
  note: string | null;
  created_at: string;
  deleted_at: string | null;
};

export type ResourceWithTags = ResourceRecord & {
  tags: TagRecord[];
};

export type DuplicateMatch = {
  id: string;
  title: string;
  url: string;
  locationLabel: string;
  locationPath: string;
};

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  pdf_drive: "Google Drive PDF",
  pdf_upload: "PDF Upload",
  article: "Article",
  note: "Note",
};

export const MAX_PDF_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

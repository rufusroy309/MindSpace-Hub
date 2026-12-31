export type TopicRecord = {
  id: string;
  owner_id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  icon: string | null;
  colour: string | null;
  position: number;
  created_at: string;
  deleted_at: string | null;
};

export type TopicNode = TopicRecord & {
  path: string; // e.g. "/topics/learning/ai/llm"
  slugPath: string[]; // e.g. ["learning", "ai", "llm"]
  children: TopicNode[];
};

export type FlatTopicOption = {
  id: string;
  name: string;
  parent_id: string | null;
  depth: number;
  path: string;
};

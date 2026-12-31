import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Bot,
  Box,
  Brain,
  ChefHat,
  Cpu,
  Folder,
  Globe,
  Layers,
  Lightbulb,
  MessageSquare,
  Network,
  Palette,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";

export type TopicIconKey =
  | "book-open"
  | "lightbulb"
  | "chef-hat"
  | "message-square"
  | "bot"
  | "box"
  | "brain"
  | "cpu"
  | "layers"
  | "network"
  | "sparkles"
  | "palette"
  | "rocket"
  | "wrench"
  | "globe"
  | "folder";

export const TOPIC_ICONS: { key: TopicIconKey; label: string; Icon: LucideIcon }[] = [
  { key: "book-open", label: "Book", Icon: BookOpen },
  { key: "lightbulb", label: "Lightbulb", Icon: Lightbulb },
  { key: "chef-hat", label: "Cooking", Icon: ChefHat },
  { key: "message-square", label: "Chat", Icon: MessageSquare },
  { key: "bot", label: "AI / Bot", Icon: Bot },
  { key: "box", label: "3D Box", Icon: Box },
  { key: "brain", label: "Brain", Icon: Brain },
  { key: "cpu", label: "CPU", Icon: Cpu },
  { key: "layers", label: "Layers", Icon: Layers },
  { key: "network", label: "Network", Icon: Network },
  { key: "sparkles", label: "Sparkles", Icon: Sparkles },
  { key: "palette", label: "Design", Icon: Palette },
  { key: "rocket", label: "Rocket", Icon: Rocket },
  { key: "wrench", label: "Tools", Icon: Wrench },
  { key: "globe", label: "Globe", Icon: Globe },
  { key: "folder", label: "Folder", Icon: Folder },
];

export const TOPIC_ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  TOPIC_ICONS.map((item) => [item.key, item.Icon])
);

export function getTopicIcon(key: string | null | undefined): LucideIcon {
  if (!key) return Folder;
  return TOPIC_ICON_MAP[key] ?? Folder;
}

export type TopicColour = {
  value: string;
  label: string;
};

export const TOPIC_COLOURS: TopicColour[] = [
  { value: "#2563eb", label: "Blue" },
  { value: "#7c3aed", label: "Violet" },
  { value: "#ea580c", label: "Orange" },
  { value: "#059669", label: "Emerald" },
  { value: "#db2777", label: "Pink" },
  { value: "#0891b2", label: "Cyan" },
  { value: "#ca8a04", label: "Amber" },
  { value: "#475569", label: "Slate" },
];

export const DEFAULT_TOPIC_ICON: TopicIconKey = "folder";
export const DEFAULT_TOPIC_COLOUR = "#2563eb";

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
import { cn } from "@/lib/utils";

function renderTopicGlyph(icon: string | null | undefined, className: string) {
  switch (icon) {
    case "book-open":
      return <BookOpen className={className} aria-hidden="true" />;
    case "lightbulb":
      return <Lightbulb className={className} aria-hidden="true" />;
    case "chef-hat":
      return <ChefHat className={className} aria-hidden="true" />;
    case "message-square":
      return <MessageSquare className={className} aria-hidden="true" />;
    case "bot":
      return <Bot className={className} aria-hidden="true" />;
    case "box":
      return <Box className={className} aria-hidden="true" />;
    case "brain":
      return <Brain className={className} aria-hidden="true" />;
    case "cpu":
      return <Cpu className={className} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} aria-hidden="true" />;
    case "network":
      return <Network className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "palette":
      return <Palette className={className} aria-hidden="true" />;
    case "rocket":
      return <Rocket className={className} aria-hidden="true" />;
    case "wrench":
      return <Wrench className={className} aria-hidden="true" />;
    case "globe":
      return <Globe className={className} aria-hidden="true" />;
    case "folder":
    default:
      return <Folder className={className} aria-hidden="true" />;
  }
}

export function TopicIcon({
  icon,
  colour,
  className,
  size = "md",
}: {
  icon: string | null | undefined;
  colour: string | null | undefined;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const bgColour = colour || "#2563eb";

  const containerSize =
    size === "xs"
      ? "h-5 w-5 rounded"
      : size === "sm"
        ? "h-6 w-6 rounded-md"
        : size === "lg"
          ? "h-11 w-11 rounded-xl"
          : "h-9 w-9 rounded-lg";

  const iconSize =
    size === "xs"
      ? "h-3 w-3"
      : size === "sm"
        ? "h-3.5 w-3.5"
        : size === "lg"
          ? "h-5 w-5"
          : "h-4 w-4";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-white",
        containerSize,
        className
      )}
      style={{ backgroundColor: bgColour }}
    >
      {renderTopicGlyph(icon, iconSize)}
    </span>
  );
}

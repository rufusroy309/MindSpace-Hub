"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThemeToggleButton({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("h-9 w-9 shrink-0", className)}
      aria-label={
        mounted
          ? `Switch to ${nextTheme} mode`
          : "Toggle color theme"
      }
      title={
        mounted
          ? `Switch to ${nextTheme} mode`
          : "Toggle color theme"
      }
      onClick={() => setTheme(nextTheme)}
    >
      {mounted && resolvedTheme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  );
}

const OPTIONS: { mode: ThemeMode; label: string; icon: "system" | "light" | "dark" }[] = [
  { mode: "system", label: "System", icon: "system" },
  { mode: "light", label: "Light", icon: "light" },
  { mode: "dark", label: "Dark", icon: "dark" },
];

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  return (
    <div
      role="group"
      aria-label="Theme mode"
      className="inline-flex flex-wrap gap-1.5 rounded-lg bg-muted p-1"
    >
      {OPTIONS.map((option) => {
        const active = mounted ? theme === option.mode : option.mode === "system";
        return (
          <button
            key={option.mode}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(option.mode)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.icon === "system" && (
              <Monitor className="h-4 w-4" aria-hidden="true" />
            )}
            {option.icon === "light" && (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
            {option.icon === "dark" && (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

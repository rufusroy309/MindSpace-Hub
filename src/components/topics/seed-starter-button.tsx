"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { seedStarterTopics } from "@/lib/topics/actions";

export function SeedStarterButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSeed = () => {
    setError(null);
    startTransition(async () => {
      const result = await seedStarterTopics();
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={handleSeed} disabled={isPending} variant="secondary">
        <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
        {isPending ? "Creating starter topics..." : "Seed starter topics"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

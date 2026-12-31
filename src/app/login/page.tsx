import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/app/login/login-form";
import { ThemeToggleButton } from "@/components/theme-toggle";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function LoginCardContent() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect("/");
    }
  }

  return (
    <CardContent className="space-y-4">
      {!configured && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          Supabase is not configured yet. Copy{" "}
          <code className="font-mono">.env.local.example</code> to{" "}
          <code className="font-mono">.env.local</code> and add your project URL
          and anon key.
        </div>
      )}
      <LoginForm disabled={!configured} />
    </CardContent>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="fixed top-4 right-4">
        <ThemeToggleButton />
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl tracking-tight">
            Personal Knowledge Hub
          </CardTitle>
          <CardDescription>
            Private library sign-in. New sign-ups are closed.
          </CardDescription>
        </CardHeader>
        <Suspense
          fallback={
            <CardContent className="py-6 text-center text-sm text-muted-foreground">
              Loading sign-in form...
            </CardContent>
          }
        >
          <LoginCardContent />
        </Suspense>
      </Card>
    </main>
  );
}

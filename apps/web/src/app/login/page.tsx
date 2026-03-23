"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient, useSession } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function LoginContent() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") ?? "/dashboard";

  useEffect(() => {
    if (session?.user) router.replace(redirectTo);
  }, [session, router, redirectTo]);

  if (isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <Card className="w-full max-w-sm animate-fade-in-up">
        <CardHeader className="text-center">
          <CardTitle className="font-heading text-2xl tracking-tight">FindMe</CardTitle>
          <CardDescription>
            Sign in to track your devices on a map.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            className="w-full"
            size="lg"
            onClick={() => {
              authClient.signIn.oauth2({
                providerId: "purduehackers-id",
                callbackURL: redirectTo,
                newUserCallbackURL: "/dashboard?onboard=1",
              });
            }}
          >
            Sign in with Purdue Hackers ID
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

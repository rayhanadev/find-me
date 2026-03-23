"use client";

import { useEffect, useRef, useState } from "react";
import { createDeviceCode, pollDeviceCode } from "@/lib/api";
import { Button } from "@/components/ui/button";

interface OnboardingProps {
  userName: string;
  onComplete: () => void;
}

type Step = "welcome" | "pairing" | "waiting" | "done";

export function Onboarding({ userName, onComplete }: OnboardingProps) {
  const [step, setStep] = useState<Step>("welcome");
  const [code, setCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval>>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);

  const firstName = userName.split(/\s+/)[0] ?? userName;

  function cleanup() {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
  }

  function generateCode() {
    setError(null);
    setCode(null);
    createDeviceCode()
      .then((data) => {
        setCode(data.code);
        setSecondsLeft(data.expires_in);
        setStep("pairing");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to generate code");
      });
  }

  // Poll for claim when showing code
  useEffect(() => {
    if (step !== "pairing" || !code) return;

    pollRef.current = setInterval(async () => {
      const result = await pollDeviceCode(code);
      if (result.claimed) {
        cleanup();
        setStep("waiting");
      } else if (result.expired) {
        cleanup();
        setError("Code expired");
        setCode(null);
      }
    }, 2000);

    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          cleanup();
          setError("Code expired");
          setCode(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return cleanup;
  }, [step, code]);

  // Auto-advance from "waiting" after a short delay
  useEffect(() => {
    if (step !== "waiting") return;
    const t = setTimeout(() => setStep("done"), 2000);
    return () => clearTimeout(t);
  }, [step]);

  // Auto-complete from "done"
  useEffect(() => {
    if (step !== "done") return;
    const t = setTimeout(onComplete, 1500);
    return () => clearTimeout(t);
  }, [step, onComplete]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="flex h-full flex-col items-center justify-center px-6">
      <div className="flex w-full max-w-sm flex-col items-center text-center">

        {/* Step indicator */}
        <div className="mb-10 flex items-center gap-2">
          {(["welcome", "pairing", "waiting", "done"] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              {i > 0 && (
                <div className={`h-px w-6 transition-colors duration-300 ${
                  stepIndex(step) >= i ? "bg-primary" : "bg-border"
                }`} />
              )}
              <div className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                stepIndex(step) >= i ? "bg-primary" : "bg-border"
              }`} />
            </div>
          ))}
        </div>

        {/* Welcome */}
        {step === "welcome" && (
          <div className="animate-fade-in-up">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Hey {firstName}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Let's connect your iPhone so FindMe can start tracking your location.
            </p>
            <Button className="mt-8 w-full" size="lg" onClick={generateCode}>
              Pair my iPhone
            </Button>
          </div>
        )}

        {/* Pairing — show code */}
        {step === "pairing" && code && (
          <div className="animate-fade-in-up">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Enter this code
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Open the FindMe app on your iPhone and enter the pairing code
            </p>
            <div className="mt-6 rounded-xl bg-muted px-8 py-5 font-mono text-3xl font-bold tabular-nums tracking-[0.3em]">
              {code}
            </div>
            <p className="mt-3 tabular-nums text-xs text-muted-foreground">
              {formatTime(secondsLeft)}
            </p>
          </div>
        )}

        {/* Pairing — error/expired */}
        {step === "pairing" && !code && error && (
          <div className="animate-fade-in-up">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Enter this code
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">{error}</p>
            <Button className="mt-6" onClick={generateCode}>
              Generate new code
            </Button>
          </div>
        )}

        {/* Loading code */}
        {step === "pairing" && !code && !error && (
          <div className="flex items-center justify-center py-12">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
          </div>
        )}

        {/* Waiting for data */}
        {step === "waiting" && (
          <div className="animate-fade-in-up">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M4 10.5L8 14.5L16 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              Device paired
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Waiting for your first location update...
            </p>
            <div className="mt-4">
              <div className="h-4 w-4 mx-auto animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
            </div>
          </div>
        )}

        {/* Done */}
        {step === "done" && (
          <div className="animate-fade-in-up">
            <div className="relative mx-auto mb-4 h-4 w-4">
              <div className="findme-pulse" style={{ color: "var(--primary)" }} />
              <div className="absolute inset-0 rounded-full bg-primary" style={{ boxShadow: "0 0 12px var(--primary)" }} />
            </div>
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              You're live
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Your location is now streaming
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function stepIndex(step: Step): number {
  return ["welcome", "pairing", "waiting", "done"].indexOf(step);
}

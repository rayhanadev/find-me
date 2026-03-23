"use client";

import { useEffect, useRef, useState } from "react";
import { createDeviceCode, pollDeviceCode } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface DeviceCodeModalProps {
  open: boolean;
  onClose: () => void;
  onClaimed: () => void;
}

export function DeviceCodeModal({ open, onClose, onClaimed }: DeviceCodeModalProps) {
  const [code, setCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "showing" | "claimed" | "expired" | "error">("loading");
  const pollRef = useRef<ReturnType<typeof setInterval>>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);

  const generateCode = () => {
    setStatus("loading");
    setError(null);
    createDeviceCode()
      .then((data) => { setCode(data.code); setSecondsLeft(data.expires_in); setStatus("showing"); })
      .catch((err) => { setError(err instanceof Error ? err.message : "Failed to generate code"); setStatus("error"); });
  };

  useEffect(() => {
    if (!open) return;
    setCode(null);
    setSecondsLeft(300);
    generateCode();

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [open]);

  useEffect(() => {
    if (status !== "showing" || !code) return;

    pollRef.current = setInterval(async () => {
      const result = await pollDeviceCode(code);
      if (result.claimed) {
        setStatus("claimed");
        if (pollRef.current) clearInterval(pollRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
        onClaimed();
      } else if (result.expired) {
        setStatus("expired");
        if (pollRef.current) clearInterval(pollRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
      }
    }, 2000);

    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setStatus("expired");
          if (pollRef.current) clearInterval(pollRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, code, onClaimed]);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {status === "claimed" ? "Device paired" : status === "expired" ? "Code expired" : status === "error" ? "Something went wrong" : "Pair a device"}
          </DialogTitle>
          {status === "showing" && (
            <DialogDescription>Enter this code in the FindMe iOS app</DialogDescription>
          )}
        </DialogHeader>

        {status === "loading" && (
          <div className="flex items-center justify-center py-8">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" />
          </div>
        )}

        {status === "showing" && code && (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="rounded-xl bg-muted px-8 py-5 font-mono text-3xl font-bold tabular-nums tracking-[0.3em]">
              {code}
            </div>
            <p className="tabular-nums text-xs text-muted-foreground">
              Expires in {formatTime(secondsLeft)}
            </p>
          </div>
        )}

        {status === "claimed" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 10.5L8 14.5L16 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <p className="text-sm text-muted-foreground">Your device is now connected</p>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-sm text-destructive">{error}</p>
            <Button onClick={generateCode}>Try again</Button>
          </div>
        )}

        {status === "expired" && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-sm text-muted-foreground">The pairing code has expired</p>
            <Button onClick={generateCode}>Generate new code</Button>
          </div>
        )}

        {(status === "loading" || status === "showing") && (
          <DialogFooter showCloseButton />
        )}
      </DialogContent>
    </Dialog>
  );
}

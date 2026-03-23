"use client";

import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ApiKey {
  id: string;
  name: string | null;
  start: string | null;
  createdAt: Date;
  lastRequest: Date | null;
}

function formatDate(date: Date | null): string {
  if (!date) return "Never";
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 overflow-hidden rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs break-all font-mono select-all">
        {value}
      </code>
      <Button variant="outline" size="sm" onClick={handleCopy} className="shrink-0">
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

interface ApiKeysDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeysDialog({ open, onClose }: ApiKeysDialogProps) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    const { data } = await authClient.apiKey.list();
    if (data?.apiKeys) {
      setKeys(data.apiKeys);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadKeys();
      setNewKeyValue(null);
      setNewKeyName("");
      setError(null);
    }
  }, [open, loadKeys]);

  async function handleCreate() {
    if (!newKeyName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const { data, error: apiError } = await authClient.apiKey.create({
        name: newKeyName.trim(),
      });
      if (apiError) {
        setError(apiError.message ?? "Failed to create key");
      } else if (data?.key) {
        setNewKeyValue(data.key);
        setNewKeyName("");
        loadKeys();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create key");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    if (!confirm("Revoke this API key? Any requests using it will stop working.")) return;
    await authClient.apiKey.delete({ keyId: id });
    loadKeys();
    if (newKeyValue) setNewKeyValue(null);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>API Keys</DialogTitle>
          <DialogDescription>
            Use API keys to access your data programmatically. Keys are shown once on creation.
          </DialogDescription>
        </DialogHeader>

        {/* New key revealed */}
        {newKeyValue && (
          <div className="animate-fade-in-up rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <p className="mb-2 text-sm font-medium">
              Save this key now — you won't see it again.
            </p>
            <CopyField value={newKeyValue} />
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full text-muted-foreground"
              onClick={() => setNewKeyValue(null)}
            >
              I've saved it
            </Button>
          </div>
        )}

        {/* Create new key */}
        {!newKeyValue && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreate();
            }}
            className="flex items-center gap-2"
          >
            <Input
              placeholder="Key name (e.g. My Script)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              maxLength={64}
              className="flex-1"
            />
            <Button type="submit" size="sm" disabled={creating || !newKeyName.trim()}>
              {creating ? "Creating…" : "Create key"}
            </Button>
          </form>
        )}

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}

        {/* Key list */}
        <div className="max-h-64 overflow-y-auto">
          {keys.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No API keys yet
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {keys.map((key) => (
                <li key={key.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{key.name ?? "Unnamed key"}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{key.start}…</span>
                      {" · "}
                      Created {formatDate(key.createdAt)}
                      {key.lastRequest && (
                        <>
                          {" · "}
                          Used {formatDate(key.lastRequest)}
                        </>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="ml-3 shrink-0 text-destructive hover:text-destructive"
                    onClick={() => handleRevoke(key.id)}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shows a generated password once, with copy. It is never stored or shown again. */
export function SecretReveal({ secret, who }: { secret: string; who: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-ink p-4 text-white">
      <p className="flex items-center gap-2 text-sm font-medium"><KeyRound className="size-4 text-brand" /> Temporary password for {who}</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 select-all rounded-xl bg-white/10 px-3 py-2.5 font-mono text-base tracking-wider">{secret}</code>
        <Button
          type="button"
          size="icon"
          aria-label="Copy password"
          className="size-11 rounded-xl bg-brand text-ink hover:bg-brand/90"
          onClick={async () => {
            await navigator.clipboard.writeText(secret);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
      <p className="text-xs text-white/60">Share it privately. It won&apos;t be shown again, and they&apos;ll be asked to choose their own on first sign-in.</p>
    </div>
  );
}

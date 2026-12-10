"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { compressImage, IMAGE_ACCEPT } from "@/lib/compress-image";
import { cn } from "@/lib/utils";

/** Single image field for regular forms: previews and compresses the file in place. */
export function ImageInput({ name, label, errors, hint }: { name: string; label: string; errors?: string[]; hint?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  // Clear the preview when the surrounding form resets (e.g. after a successful submit).
  useEffect(() => {
    const form = input.current?.form;
    const onReset = () => setPreview(null);
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return setPreview(null);
    setBusy(true);
    const out = await compressImage(file);
    if (out !== file && input.current) {
      const dt = new DataTransfer();
      dt.items.add(out);
      input.current.files = dt.files;
    }
    setPreview(URL.createObjectURL(out));
    setBusy(false);
  }

  function clear() {
    if (input.current) input.current.value = "";
    setPreview(null);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <div
        className={cn(
          "relative flex h-36 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-card transition hover:border-ink",
          errors?.length && "border-destructive",
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-sm text-muted-foreground">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            Add an image
          </span>
        )}
        <input ref={input} type="file" name={name} accept={IMAGE_ACCEPT} onChange={onChange} className="absolute inset-0 cursor-pointer opacity-0" aria-label={label} />
        {preview && (
          <button type="button" onClick={clear} aria-label="Remove image" className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-ink/80 text-white hover:bg-ink">
            <X className="size-4" />
          </button>
        )}
      </div>
      {errors?.length ? <p className="text-xs text-destructive">{errors[0]}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

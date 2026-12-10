"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { ActionState } from "@/lib/action-state";
import { compressImage, IMAGE_ACCEPT } from "@/lib/compress-image";
import { photoUrl } from "@/lib/photos";

type Props = {
  courtName: string;
  imageUrl: string | null;
  upload: (fd: FormData) => Promise<ActionState>;
  remove: () => Promise<ActionState>;
};

/** Thumbnail in the court row; opens a dialog to add, replace or remove the court's photo. */
export function CourtPhoto({ courtName, imageUrl, upload, remove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onFile(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.append("photo", await compressImage(file));
      const res = await upload(fd);
      if (res.error) toast.error(res.error);
      else {
        toast.success(res.message);
        setOpen(false);
      }
      if (input.current) input.current.value = "";
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !pending && setOpen(v)}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={imageUrl ? `Photo of ${courtName}` : `Add a photo of ${courtName}`}
          className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-muted-foreground ring-1 ring-border transition hover:ring-ink"
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl(imageUrl, 96)} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <Camera className="size-4" />
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="display text-2xl">{courtName}</DialogTitle>
          <DialogDescription>Shown to players on the venue page.</DialogDescription>
        </DialogHeader>
        <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl bg-secondary">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl(imageUrl, 900)} alt={courtName} className="absolute inset-0 size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-sm text-muted-foreground"><Camera className="size-6" /> No photo yet</span>
          )}
          {pending && <span className="absolute inset-0 grid place-items-center bg-ink/40"><Loader2 className="size-7 animate-spin text-white" /></span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11 rounded-xl px-5" disabled={pending} onClick={() => input.current?.click()}>
            <ImagePlus /> {imageUrl ? "Replace photo" : "Upload photo"}
          </Button>
          {imageUrl && (
            <Button
              variant="ghost"
              className="h-11 rounded-xl px-4 text-destructive hover:text-destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await remove();
                  if (res.error) toast.error(res.error);
                  else toast.success(res.message);
                })
              }
            >
              <Trash2 /> Remove
            </Button>
          )}
        </div>
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </DialogContent>
    </Dialog>
  );
}

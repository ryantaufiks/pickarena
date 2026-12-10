"use client";

import { useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";
import { compressImage, IMAGE_ACCEPT } from "@/lib/compress-image";
import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { MAX_VENUE_PHOTOS } from "../media-limits";

type Photo = { id: string; url: string };
type Props = {
  photos: Photo[];
  coverUrl: string | null;
  upload: (fd: FormData) => Promise<ActionState>;
  setCover: (photoId: string) => Promise<ActionState>;
  remove: (photoId: string) => Promise<ActionState>;
  move: (photoId: string, direction: -1 | 1) => Promise<ActionState>;
  removeCover: () => Promise<ActionState>;
};

function report(res: ActionState) {
  if (res.error) toast.error(res.error);
  else if (res.message) toast.success(res.message);
}

export function VenuePhotos({ photos, coverUrl, upload, setCover, remove, move, removeCover }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const room = MAX_VENUE_PHOTOS - photos.length;
  const stockCover = coverUrl && !coverUrl.startsWith("/media/");

  async function send(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (!images.length) return toast.error("Choose image files (JPG, PNG, WebP or HEIC)");
    if (room <= 0) return toast.error(`Up to ${MAX_VENUE_PHOTOS} photos — remove one first`);
    const batch = images.slice(0, room);
    setUploading(batch.length);
    try {
      const fd = new FormData();
      for (const f of batch) fd.append("photos", await compressImage(f));
      report(await upload(fd));
    } catch {
      toast.error("Upload failed — check your connection and try again");
    } finally {
      setUploading(null);
      if (input.current) input.current.value = "";
    }
  }

  const run = (id: string, fn: () => Promise<ActionState>) => {
    setBusyId(id);
    startTransition(async () => {
      report(await fn());
      setBusyId(null);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {stockCover && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-secondary/70 p-3 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(coverUrl, 160, 100)} alt="" className="h-12 w-20 rounded-lg object-cover" />
          <p className="flex-1 text-muted-foreground">Using a stock cover photo. Your first upload replaces it.</p>
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run("cover", removeCover)}>Remove</Button>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => {
          const isCover = p.url === coverUrl;
          const busy = busyId === p.id;
          return (
            <li key={p.id} className={cn("group relative aspect-[4/3] overflow-hidden rounded-2xl bg-secondary ring-1 ring-border", isCover && "ring-2 ring-ink")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(p.url, 480)} alt={`Venue photo ${i + 1}`} loading="lazy" className="absolute inset-0 size-full object-cover" />
              {isCover && (
                <span className="eyebrow absolute left-2 top-2 rounded-full bg-brand px-2 py-1 text-[9px] text-ink">Cover</span>
              )}
              {busy && <span className="absolute inset-0 grid place-items-center bg-ink/40"><Loader2 className="size-6 animate-spin text-white" /></span>}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-ink/80 to-transparent p-2 pt-6 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <div className="flex gap-1">
                  <IconBtn label="Move earlier" disabled={pending || i === 0} onClick={() => run(p.id, () => move(p.id, -1))}><ChevronLeft /></IconBtn>
                  <IconBtn label="Move later" disabled={pending || i === photos.length - 1} onClick={() => run(p.id, () => move(p.id, 1))}><ChevronRight /></IconBtn>
                </div>
                <div className="flex gap-1">
                  {!isCover && <IconBtn label="Make cover" disabled={pending} onClick={() => run(p.id, () => setCover(p.id))}><Star /></IconBtn>}
                  <IconBtn label="Delete photo" danger disabled={pending} onClick={() => run(p.id, () => remove(p.id))}><Trash2 /></IconBtn>
                </div>
              </div>
            </li>
          );
        })}

        {room > 0 && (
          <li>
            <button
              type="button"
              disabled={uploading !== null}
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); void send([...e.dataTransfer.files]); }}
              className={cn(
                "flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed bg-card text-sm text-muted-foreground transition hover:border-ink hover:text-ink",
                dragging && "border-ink bg-brand/20 text-ink",
              )}
            >
              {uploading !== null ? (
                <><Loader2 className="size-6 animate-spin" /> Uploading {uploading}…</>
              ) : (
                <><ImagePlus className="size-6" /> Add photos<span className="text-xs">{room} of {MAX_VENUE_PHOTOS} left</span></>
              )}
            </button>
          </li>
        )}
      </ul>

      <input ref={input} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={(e) => void send([...(e.target.files ?? [])])} />
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Upload className="size-3.5" /> Drag photos here or tap Add photos. Wide shots of the courts work best; the cover leads the venue page and cards.
      </p>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-lg bg-white/90 text-ink transition hover:bg-white disabled:opacity-40 [&_svg]:size-4",
        danger && "hover:bg-red-500 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

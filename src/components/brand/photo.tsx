import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt?: string;
  width: number;
  height?: number;
  className?: string;
  priority?: boolean;
};

/** Responsive CDN photo (1x/2x) that fills its positioned parent. */
export function Photo({ src, alt = "", width, height, className, priority }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl(src, width, height)}
      srcSet={`${photoUrl(src, width, height)} 1x, ${photoUrl(src, width * 2, height ? height * 2 : undefined)} 2x`}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
  );
}

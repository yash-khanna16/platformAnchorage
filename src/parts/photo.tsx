import type { JSX } from "preact";
import list from "../photos.json";

type Sizes = { width: number; height: number; widths: number[]; v: string };
const photos = list as Record<string, Sizes>;
export const hasPhoto = (name: string): boolean => name in photos;
export const photoFile = (name: string): string => `/photos/${name}.jpg?v=${photos[name]?.v}`;

const setOf = (name: string, type: string): string => photos[name].widths.map((width) => `/photos/${name}-${width}.${type}?v=${photos[name].v} ${width}w`).join(", ");

type Props = { name: string; alt: string; sizes: string; first?: boolean; class?: string; style?: JSX.CSSProperties };

// `sizes` says how wide the photo is shown, so that a phone doesn't load the big one.
// `first`: it is on the first screen, so the browser loads it right away.
export function Photo({ name, alt, sizes, first, ...rest }: Props) {
  const photo = photos[name];
  if (!photo) return <img alt={alt} {...rest} />; // a name in the settings without a file
  return (
    <picture>
      <source type="image/avif" srcset={setOf(name, "avif")} sizes={sizes} />
      <source type="image/webp" srcset={setOf(name, "webp")} sizes={sizes} />
      <img
        src={photoFile(name)}
        alt={alt}
        width={photo.width}
        height={photo.height}
        loading={first ? "eager" : "lazy"}
        fetchpriority={first ? "high" : undefined}
        decoding="async"
        {...rest}
      />
    </picture>
  );
}

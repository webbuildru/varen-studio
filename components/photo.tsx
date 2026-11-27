import Image from "next/image";
import { imagePath } from "@/content/projects";

export function Photo({
  slug,
  index = 0,
  alt,
  priority = false,
  sizes = "(max-width: 720px) 100vw, 70vw",
  className,
  portrait = false,
}: {
  slug: string;
  index?: number;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  portrait?: boolean;
}) {
  const large = imagePath(slug, index);
  const small = imagePath(slug, index, "small");
  return (
    <picture className={className}>
      {portrait && (
        <>
          <source
            media="(max-width: 700px) and (orientation: portrait)"
            type="image/avif"
            srcSet={`/images/${slug}/portrait.avif`}
          />
          <source
            media="(max-width: 700px) and (orientation: portrait)"
            type="image/webp"
            srcSet={`/images/${slug}/portrait.webp`}
          />
        </>
      )}
      {index === 0 && (
        <source
          type="image/avif"
          srcSet={`${small.replace(".webp", ".avif")} 720w, ${large.replace(".webp", ".avif")} 1440w`}
          sizes={sizes}
        />
      )}
      <source
        type="image/webp"
        srcSet={`${small} 720w, ${large} 1440w`}
        sizes={sizes}
      />
      <Image
        src={large}
        alt={alt}
        width={1440}
        height={index === 0 ? 810 : 960}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        unoptimized
      />
    </picture>
  );
}

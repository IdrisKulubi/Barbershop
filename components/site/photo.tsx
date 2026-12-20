"use client"

import Image, { type ImageLoader, type ImageProps } from "next/image"

import type { ImageRef } from "@/lib/content"

// Unsplash serves resized AVIF/WebP from its own CDN, so placeholders skip the Next optimizer.
const unsplashLoader: ImageLoader = ({ src, width, quality }) =>
  `${src}?w=${width}&q=${quality ?? 60}&auto=format&fit=max`

type PhotoProps = Omit<ImageProps, "src" | "alt"> & { image: ImageRef }

/** The only way to render a content photo. Always pass `sizes` with `fill`. */
export function Photo({ image, ...props }: PhotoProps) {
  const isUnsplash = image.src.startsWith("https://images.unsplash.com/")
  return (
    <Image
      src={image.src}
      alt={image.alt}
      loader={isUnsplash ? unsplashLoader : undefined}
      {...props}
    />
  )
}

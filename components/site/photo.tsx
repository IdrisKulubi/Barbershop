"use client"

import Image, { type ImageLoader, type ImageProps } from "next/image"

import type { ImageRef } from "@/lib/content"

// Unsplash serves resized AVIF/WebP from its own CDN, so placeholders skip the Next optimizer.
const unsplashLoader =
  (maxWidth?: number): ImageLoader =>
  ({ src, width, quality }) =>
    `${src}?w=${maxWidth ? Math.min(width, maxWidth) : width}&q=${quality ?? 60}&auto=format&fit=max`

type PhotoProps = Omit<ImageProps, "src" | "alt" | "loader"> & {
  image: ImageRef
  /**
   * Never fetch wider than this (px). For full-bleed photos under a scrim, where extra pixels cost
   * bytes nobody sees. Hero: 1600 at quality 45 ≈ 187KB (budget 200KB).
   */
  maxWidth?: number
}

/** The only way to render a content photo. Always pass `sizes` with `fill`. */
export function Photo({ image, maxWidth, style, ...props }: PhotoProps) {
  const isUnsplash = image.src.startsWith("https://images.unsplash.com/")
  return (
    <Image
      src={image.src}
      alt={image.alt}
      loader={isUnsplash ? unsplashLoader(maxWidth) : undefined}
      style={image.position ? { objectPosition: image.position, ...style } : style}
      {...props}
    />
  )
}

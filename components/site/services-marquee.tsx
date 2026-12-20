import { ScissorsIcon } from "lucide-react"

import { Marquee } from "@/components/motion"
import { marqueeItems } from "@/lib/content"

/** S3: a slow strip of what we do, between the category tiles and the price list. Decorative repeat of real content. */
export function ServicesMarquee() {
  return (
    <div className="border-y py-6 md:py-8">
      <Marquee label="What we do" duration={36}>
        {marqueeItems.map((item) => (
          <span key={item} className="flex items-center gap-12">
            <span className="type-headline whitespace-nowrap">{item}</span>
            <ScissorsIcon aria-hidden="true" className="size-6 text-brand" />
          </span>
        ))}
      </Marquee>
    </div>
  )
}

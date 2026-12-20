import { StarIcon } from "lucide-react"

import { Marquee, SplitReveal } from "@/components/motion"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { reviews, reviewsIntro, type Review } from "@/lib/content"

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      <span className="sr-only">{rating} out of 5 stars</span>
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon
          key={i}
          aria-hidden="true"
          className={i < rating ? "size-4 fill-current text-brand" : "size-4 text-muted-foreground"}
        />
      ))}
    </span>
  )
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <Card className="w-80 shrink-0 md:w-96">
      <CardContent className="flex flex-col gap-4">
        <Stars rating={review.rating} />
        <blockquote className="type-body-lg">“{review.text}”</blockquote>
      </CardContent>
      <CardFooter className="type-caption mt-auto justify-between text-muted-foreground">
        <span className="font-medium text-foreground">{review.name}</span>
        <span>{review.source} review</span>
      </CardFooter>
    </Card>
  )
}

/**
 * S10: reviews. A slow marquee of cards (pauses on hover/focus/offscreen).
 * Reduced motion gets a static grid instead (CSS `motion-reduce:`), so every review stays readable.
 */
export function Reviews() {
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="overflow-hidden border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 pt-20 md:px-8 md:pt-32">
        <p className="type-eyebrow text-muted-foreground">{reviewsIntro.eyebrow}</p>
        <SplitReveal as="h2" className="type-headline">
          <span id="reviews-title">{reviewsIntro.title}</span>
        </SplitReveal>
      </div>

      <div className="pt-10 pb-20 md:pt-14 md:pb-32">
        <div className="motion-reduce:hidden">
          <Marquee label="Client reviews" duration={60} reactToScroll={false} className="py-2">
            {reviews.map((r) => (
              <ReviewCard key={r.name} review={r} />
            ))}
          </Marquee>
        </div>
        <ul className="mx-auto hidden max-w-6xl gap-4 px-5 md:px-8 motion-reduce:grid md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <li key={r.name} className="flex [&>*]:w-full">
              <ReviewCard review={r} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

import { ScrubWords } from "@/components/motion"
import { statement } from "@/lib/content"

/**
 * S6, signature moment #2: one sentence whose words light up as you scroll.
 * Desktop pins it while it fills (~60vh of scroll); mobile scrubs without pinning; reduced motion shows it whole.
 */
export function Statement() {
  return (
    <section aria-label="Our promise" className="flex min-h-[70svh] items-center border-t bg-background md:min-h-svh">
      <div className="mx-auto flex w-full max-w-6xl items-center px-5 py-20 md:px-8 md:py-32">
        <ScrubWords as="p" pin className="type-statement mx-auto max-w-5xl text-center text-balance">
          {statement}
        </ScrubWords>
      </div>
    </section>
  )
}

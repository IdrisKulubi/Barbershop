import { BookButton } from "@/components/booking/book-button"
import { SplitReveal } from "@/components/motion"
import { OpenStatus } from "@/components/site/open-status"
import { InstagramIcon, TikTokIcon } from "@/components/site/social-icons"
import { Separator } from "@/components/ui/separator"
import { nav, shop } from "@/lib/content"
import { formatPhone } from "@/lib/format"

function FooterLink({ href, children, external }: { href: string; children: React.ReactNode; external?: boolean }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-11 items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="type-eyebrow text-foreground">{title}</h2>
      <ul className="flex flex-col">{children}</ul>
    </div>
  )
}

/** Always dark (fixed-tone), like the hero: the site opens and closes in Obsidian. */
export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer id="footer" className="dark overflow-hidden border-t bg-background text-foreground">
      <div className="page-container flex flex-col gap-16 pt-20 pb-10 md:pt-28">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex flex-col items-start gap-5">
            <p className="type-headline max-w-sm">Walk in sharp. Walk out sharper.</p>
            <OpenStatus className="type-caption text-muted-foreground" />
            <BookButton size="lg" />
          </div>

          <Column title="Explore">
            {nav.map((link) => (
              <li key={link.href}>
                <FooterLink href={link.href}>{link.label}</FooterLink>
              </li>
            ))}
          </Column>

          <Column title="Visit">
            <li className="py-2.5 text-muted-foreground">{shop.address}</li>
            <li>
              <FooterLink href={shop.mapsUrl} external>
                Get directions
              </FooterLink>
            </li>
          </Column>

          <Column title="Contact">
            <li>
              <FooterLink href={`tel:${shop.phone}`}>{formatPhone(shop.phone)}</FooterLink>
            </li>
            {shop.instagram && (
              <li>
                <FooterLink href={shop.instagram} external>
                  <InstagramIcon className="size-5" />
                  Instagram
                </FooterLink>
              </li>
            )}
            {shop.tiktok && (
              <li>
                <FooterLink href={shop.tiktok} external>
                  <TikTokIcon className="size-5" />
                  TikTok
                </FooterLink>
              </li>
            )}
          </Column>
        </div>

        <SplitReveal as="p" by="chars" className="type-wordmark text-center">
          {shop.name}
        </SplitReveal>

        <div className="flex flex-col gap-4">
          <Separator />
          <div className="type-caption flex flex-col justify-between gap-2 text-muted-foreground sm:flex-row">
            <p>
              © {year} {shop.name}. All rights reserved.
            </p>
            <p>{shop.tagline}</p>
            <a href="/privacy" className="-my-3 inline-flex min-h-11 items-center self-start underline-offset-4 hover:text-foreground hover:underline">
              Privacy
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

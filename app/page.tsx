import { BookingProvider } from "@/components/booking/booking-provider"
import { Barbers } from "@/components/site/barbers"
import { Categories } from "@/components/site/categories"
import { SiteFooter } from "@/components/site/footer"
import { Gallery } from "@/components/site/gallery"
import { SiteHeader } from "@/components/site/header"
import { Hero } from "@/components/site/hero"
import { MobileBookBar } from "@/components/site/mobile-book-bar"
import { Reviews } from "@/components/site/reviews"
import { Services } from "@/components/site/services"
import { ServicesMarquee } from "@/components/site/services-marquee"
import { Statement } from "@/components/site/statement"
import { Story } from "@/components/site/story"
import { Visit } from "@/components/site/visit"

export default function Page() {
  return (
    <BookingProvider>
      <div id="top" />
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        <Hero />
        <Categories />
        <ServicesMarquee />
        <Services />
        <Story />
        <Statement />
        <Gallery />
        <Barbers />
        <Reviews />
        <Visit />
      </main>

      <SiteFooter />
      <MobileBookBar />
    </BookingProvider>
  )
}

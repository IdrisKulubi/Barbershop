// All site content lives here. Sections render from this file, so the client's real content
// drops in without touching components. listPlaceholders() says what the shop still has to confirm before launch.
// Photos: the shop's own in /public/shop and /public/team; the rest are free-licence Unsplash (`placeholder: true`).

import type { Hours } from "@/lib/hours"

export type ImageRef = {
  src: string
  alt: string
  /** Photographer credit (Unsplash licence doesn't require it, but we keep it). */
  credit?: string
  placeholder?: boolean
  /** CSS object-position, when a crop would cut a face off. */
  position?: string
}

export type ServiceCategory = "cuts" | "beard" | "spa"

export type Service = {
  id: string
  name: string
  category: ServiceCategory
  /** Used to work out booking slots. Shown to clients only once the price is known too. */
  durationMin: number
  /** Leave out until the shop confirms it: the site then says "Ask for price". Never guess. */
  priceKsh?: number
  description: string
  image: ImageRef
  popular?: boolean
}

export type Barber = {
  id: string
  name: string
  /** Leave out until the shop confirms it. */
  specialty?: string
  image: ImageRef
  instagram?: string
}

export type Review = {
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  text: string
  source: "Google"
}

export type Stat = { value: number; suffix?: string; decimals?: number; label: string }

export type Shop = {
  name: string
  tagline: string
  area: string
  address: string
  mapsUrl: string
  /** E.164, e.g. +254712345678 */
  phone: string
  /** Digits only for wa.me, e.g. 254712345678 */
  whatsapp: string
  mpesaTill?: string
  instagram?: string
  tiktok?: string
  hours: Hours
  timezone: "Africa/Nairobi"
  placeholder?: boolean
}

const unsplash = (id: string, alt: string, credit: string): ImageRef => ({
  src: `https://images.unsplash.com/${id}`,
  alt,
  credit: `${credit} on Unsplash`,
  placeholder: true,
})

/** The shop's own photos, in /public. 1080px ones are TikTok photo posts; the 576px ones are Instagram stills (small slots only). */
const own = (src: string, alt: string, position?: string): ImageRef => ({ src, alt, position })

// ---------- Photos ----------

export const photos = {
  // Stills from the shop's own video (478px wide, enlarged 2x): the hero never stretches one across a desktop screen.
  hero: own("/shop/hero-main.jpg", "Alpha King barber brushing down a client with a fresh fade", "50% 0%"),
  heroLeft: own("/shop/fade-front.jpg", "Client with a high fade and a crisp line-up", "35% 0%"),
  heroRight: own("/shop/hero-clippers.jpg", "Gold clippers cleaning up the back of a client's fade", "50% 0%"),
  catCuts: own("/shop/focus.jpg", "Alpha King barber concentrating on a cut, clippers in hand", "50% 20%"),
  catShave: own("/shop/shave.jpg", "Alpha King barber shaving a reclined client", "50% 40%"),
  catSpa: unsplash("photo-1741522509438-a120c0bb5e88", "Hands working along a client's back during a massage", "Unsplash contributor"),
  storyInterior: own("/shop/mirror.jpg", "Client seen from behind with a fresh fade, his reflection in the shop mirror", "60% 30%"),
  shopFloor: own("/shop/two-chairs.jpg", "Two barbers at work by the lit mirrors in the Alpha King shop", "50% 62%"),
} satisfies Record<string, ImageRef>

// ---------- Hero ----------

export const hero = {
  /** Rendered as: before <em>emphasis</em> after. Keep it to 2 lines on desktop. */
  headline: { before: "The", emphasis: "sharpest", after: "fade in Kasarani." },
  sub: "Cuts, shaves, facials and massage under one roof. Walk in or book online.",
  secondaryCta: { label: "See services", href: "#services" },
  photo: photos.hero,
  /** Either side of `photo`: right from 768px, left from 1024px. */
  photoLeft: photos.heroLeft,
  photoRight: photos.heroRight,
}

// ---------- Shop ----------

export const shop: Shop = {
  name: "Alpha King",
  tagline: "Shave, parlour and spa.",
  area: "Kasarani",
  address: "Equity area, opposite Kassmat Supermarket, Kasarani, Nairobi",
  // Landmark search, not the shop's own pin: replace with its Google Maps link.
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Equity+Bank+Kasarani+Nairobi",
  phone: "+254702464544",
  whatsapp: "254702464544",
  instagram: "https://www.instagram.com/alphakingshavepalour/",
  tiktok: "https://www.tiktok.com/@alphakingbarbershop",
  // NOT CONFIRMED: sample hours. They drive "Open now", the hours table and the booking slots.
  hours: {
    mon: { open: "08:00", close: "21:00" },
    tue: { open: "08:00", close: "21:00" },
    wed: { open: "08:00", close: "21:00" },
    thu: { open: "08:00", close: "21:00" },
    fri: { open: "08:00", close: "22:00" },
    sat: { open: "08:00", close: "22:00" },
    sun: { open: "10:00", close: "18:00" },
  },
  timezone: "Africa/Nairobi",
  placeholder: true,
}

// ---------- Visit (S11) ----------

export const visitIntro = {
  eyebrow: "Visit us",
  title: "Find the chair.",
  directions: "Get directions",
  hoursTitle: "Opening hours",
  contactTitle: "Talk to us",
  whatsapp: "WhatsApp us",
  call: "Call",
  mpesaLabel: "M-Pesa till",
  mpesaNote: "Pay by M-Pesa at the shop.",
  photo: photos.shopFloor,
}

// ---------- SEO (REQUIREMENTS §8.3) ----------

export const seo = {
  /** <title> of the home page; other pages use "<page> · Alpha King". */
  title: "Alpha King · Barbershop, massage and spa in Kasarani, Nairobi",
  description:
    "Haircuts, fades, shaves, facials and massage at Alpha King in Kasarani, Nairobi. Equity area, opposite Kassmat. Book online.",
  keywords: ["barber Kasarani", "barbershop Kasarani", "massage Kasarani", "spa Kasarani", "facial Kasarani", "barbershop Nairobi"],
}

export const notFoundCopy = {
  eyebrow: "404",
  title: "This chair's empty.",
  body: "The page you wanted isn't here. It may have moved, or the link has a typo.",
  home: "Back to the shop",
  whatsapp: "Ask us on WhatsApp",
}

// ---------- Booking (REQUIREMENTS §5) ----------

export const bookingCopy = {
  title: "Make a booking",
  description: "Pick a service, a person and a time. Pay at the shop.",
  steps: ["Service", "Person", "Day", "Time", "Your details"],
  serviceLegend: "Choose a service",
  barberLegend: "Who would you like?",
  anyBarber: "Anyone available",
  anyBarberHint: "Whoever is free when you arrive",
  dateLegend: "Choose a day",
  timeLegend: "About what time?",
  /** The shop's own rule: times are a guide, not a guarantee. */
  timeNote: "Times are a guide. If someone's still in the chair, there may be a short wait.",
  noTimes: "No times left on this day. Try another day, or choose anyone available.",
  timesFailed: "We couldn't load the times. Check your connection and try again.",
  retry: "Try again",
  taken: "Sorry, that time has just gone. Your details are saved, so just pick another.",
  nearest: "Closest free times",
  allTimes: "All free times",
  nameLabel: "Your name",
  phoneLabel: "Phone number",
  phoneHint: "Kenyan mobile, e.g. 0712 345 678. We only use it for this booking.",
  noteLabel: "Anything we should know? (optional)",
  noteHint: "Please leave out anything about your health. Tell us at the shop instead.",
  privacy: "What we do with your details",
  nameError: "Enter your name.",
  phoneError: "Enter a Kenyan mobile number, like 0712 345 678 or +254 712 345 678.",
  next: "Continue",
  back: "Back",
  book: "Book now",
  booking: "Booking…",
  refused: "We can't take this booking online. Please call us and we'll sort it out.",
  failed: "Your booking didn't go through. Check your connection and try again.",
  call: "Call the shop",
}

/** How long clients' details are kept (lib/retention.ts removes them every night). */
export const KEEP_MONTHS = 12

/**
 * /privacy. Every sentence must stay true: change it together with what the system does.
 * To be read and agreed by the shop's owner before going live.
 */
export const privacyCopy = {
  title: "Your details",
  intro: "What we ask for when you book, why, and what you can ask us to do.",
  updated: "23 December 2026",
  sections: [
    {
      title: "What we ask for",
      body: [
        "Your name, your phone number, and the service, person, day and time you choose. You can add a note, but you don't have to.",
        "Please don't write about your health in the note. Tell us at the shop instead.",
        "You don't have to give us these details. Without them we can't hold a time for you online, but you can still call or walk in.",
      ],
    },
    {
      title: "What we use them for",
      body: [
        "To hold your time, know who is coming, and call you if something changes. We don't send adverts, and we don't sell your details or share them for advertising.",
        "We count bookings to see how busy the shop is. Those numbers don't show who you are.",
      ],
    },
    {
      title: "Who can see them",
      body: [
        "The shop's owner and the person who serves you. If you chose “Anyone available”, the whole team sees your name and note, but your phone number only shows to whoever takes the booking.",
        "Two companies run the systems behind this site for us: Vercel (the website) and Neon (the database). Your details are stored in the United States.",
      ],
    },
    {
      title: "How we protect them",
      body: [
        "Everything is sent encrypted. Our team logs in with their own passwords, and sees only what they need. Your booking opens only with your private link, so keep it to yourself.",
        "To stop abuse, we count requests from each internet address for up to two days, in scrambled form.",
      ],
    },
    {
      title: "How long we keep them",
      body: [
        `We remove your name, phone number and note ${KEEP_MONTHS} months after your visit. The booking stays in our numbers without them.`,
      ],
    },
    {
      title: "On your phone or computer",
      body: [
        "We don't use tracking or advertising cookies. The site only remembers whether you chose light or dark. Our team's login uses cookies, only to keep them logged in.",
      ],
    },
    {
      title: "Booking for a child",
      body: ["A parent or guardian should make the booking, with their own name and phone number."],
    },
    {
      title: "What you can ask for",
      body: [
        "You can ask to see your details, correct them, have them deleted, or stop us using them. Call us or ask at the shop.",
        "If you're not happy with our answer, you can complain to Kenya's Office of the Data Protection Commissioner at odpc.go.ke.",
      ],
    },
  ],
}

/** After booking, and on the client's private booking page. */
export const bookedCopy = {
  title: "You're booked in",
  reference: "Reference",
  addToCalendar: "Add to calendar",
  copyLink: "Copy link",
  linkCopied: "Link copied",
  linkCopyFailed: "Couldn't copy here. Open the booking and copy the address instead.",
  open: "See or cancel this booking",
  linkNote: "Keep the link: it's how you see or cancel this booking.",
  whatsapp: "WhatsApp us",
  done: "Done",
  pageTitle: "Your booking",
  cancelledTitle: "Booking cancelled",
  cancelledBody: "Your time is free for someone else now. We hope to see you another day.",
  pastTitle: "This booking has passed",
  pastBody: "Thanks for coming. Book again any time.",
  cancel: "Cancel booking",
  cancelTitle: "Cancel this booking?",
  cancelBody: "Your time will be given to someone else.",
  keep: "Keep it",
  cancelling: "Cancelling…",
  cancelFailed: "That didn't work. Try again, or call the shop.",
  again: "Book again",
}

// ---------- Services ----------

export const serviceCategories: { id: ServiceCategory; label: string }[] = [
  { id: "cuts", label: "Cuts" },
  { id: "beard", label: "Shave & beard" },
  { id: "spa", label: "Massage & spa" },
]

/** From the shop's Instagram, logo and spa banner. Prices and exact durations still to come from the shop. */
export const services: Service[] = [
  {
    id: "haircut",
    name: "Haircut",
    category: "cuts",
    durationMin: 45,
    description: "Clipper cut, shaped to your head and finished clean.",
    image: own("/shop/low-cut.jpg", "Side view of a fresh low cut with a sharp hairline", "50% 45%"),
  },
  {
    id: "fade",
    name: "Fade and line-up",
    category: "cuts",
    durationMin: 45,
    description: "Smooth blend on the sides with a sharp hairline.",
    image: own("/shop/fade-side.jpg", "Side view of a high fade with a crisp line-up", "50% 15%"),
  },
  {
    id: "kids-cut",
    name: "Kids' cut",
    category: "cuts",
    durationMin: 30,
    description: "A patient, friendly cut for young clients.",
    image: own("/shop/kids-cut.jpg", "Alpha King barber finishing a young client's haircut"),
  },
  {
    id: "shave",
    name: "Shave",
    category: "beard",
    durationMin: 30,
    description: "A close, careful shave. Lie back and leave it to us.",
    image: own("/shop/shave.jpg", "Alpha King barber shaving a reclined client", "50% 24%"),
  },
  {
    id: "beard-trim",
    name: "Beard trim and line-up",
    category: "beard",
    durationMin: 30,
    description: "Even length with clean cheek and neck lines.",
    image: own("/shop/lights.jpg", "Alpha King barber at work beside a lit mirror", "50% 62%"),
  },
  {
    id: "massage",
    name: "Massage",
    category: "spa",
    durationMin: 60,
    description: "Unwind in the massage room, away from the shop floor.",
    image: unsplash("photo-1677682693087-711e24efaa69", "Client resting face down during a back massage", "Unsplash contributor"),
  },
  {
    id: "facial",
    name: "Facial",
    category: "spa",
    durationMin: 45,
    description: "Cleanse and mask for skin that looks as fresh as the cut.",
    image: unsplash("photo-1677682692769-e7250eda8a8b", "Therapist brushing a facial mask onto a client", "Unsplash contributor"),
  },
  {
    id: "facial-massage",
    name: "Facial massage",
    category: "spa",
    durationMin: 30,
    description: "Slow, relaxing massage for the face. Good after a shave.",
    image: unsplash("photo-1677682692989-0e54aa104350", "Client lying back during a facial massage", "Unsplash contributor"),
  },
]

// ---------- Story ----------

export const story = {
  eyebrow: "About us",
  heading: "Built for the man who notices the details.",
  body: [
    "Alpha King is a barbershop, parlour and spa in Kasarani, in the Equity area opposite Kassmat Supermarket.",
    "Come in for a fresh cut or a shave. Stay for a facial or a massage.",
  ],
  /** Real numbers only (years open, Google rating). Empty hides the row. */
  stats: [] as Stat[],
}

export const statement = "A good cut changes how you walk into a room."

// ---------- Gallery ----------

export const galleryIntro = {
  eyebrow: "Gallery",
  title: "Fresh off the chair.",
  cta: "More on Instagram",
}

/** 6–12 of the shop's own photos. Don't repeat the hero or category-tile photos: they're already on the page. */
export const gallery: ImageRef[] = [
  own("/shop/fade-front.jpg", "High fade with a crisp line-up, seen from the front", "50% 20%"),
  own("/shop/clippers.jpg", "Barber in an Alpha King shirt with clippers in hand", "50% 25%"),
  own("/shop/low-cut-back.jpg", "Low cut with waves, seen from behind", "50% 40%"),
  own("/shop/happy-client.jpg", "Smiling client with a fresh fade, the Alpha King counter behind him", "50% 60%"),
  own("/shop/fade-back.jpg", "Back of a fade with a clean neckline, by the mirror", "50% 30%"),
  own("/shop/lights.jpg", "Barber at his station, lit by the mirror lights", "50% 55%"),
  own("/shop/finish.jpg", "Barber checking a finished cut", "50% 35%"),
  own("/shop/two-chairs.jpg", "Two barbers at work beside the lit mirrors", "50% 60%"),
  own("/shop/station.jpg", "Barber at work in front of the striped wall", "50% 25%"),
]

// ---------- Team ----------

export const barbersIntro = {
  eyebrow: "The team",
  title: "Meet the people of Alpha King.",
}

/** Alphabetical. Add `specialty` once the shop says who does what. */
export const barbers: Barber[] = ["Alpha", "Amissa", "Betty", "Chance", "Joy", "Maggie", "Titi", "Vedaste"].map((name) => ({
  id: name.toLowerCase(),
  name,
  image: own(`/team/${name.toLowerCase()}.jpg`, `${name}, on the Alpha King team`),
}))

// ---------- Reviews ----------

export const reviewsIntro = {
  eyebrow: "Reviews",
  title: "What clients say.",
}

/** Real Google reviews only, with permission. The section stays hidden while this is empty. */
export const reviews: Review[] = []

// ---------- Navigation ----------

export const nav = [
  { href: "#services", label: "Services" },
  { href: "#story", label: "About" },
  { href: "#gallery", label: "Gallery" },
  { href: "#barbers", label: "Team" },
  { href: "#visit", label: "Visit" },
] as const

// ---------- Services section (S4) ----------

export const servicesIntro = {
  eyebrow: "Services",
  title: "From the chair to the massage room.",
  note: "Ask for prices on WhatsApp or at the shop.",
}

// ---------- Categories (S2) ----------

export const categoriesIntro = {
  eyebrow: "What we do",
  title: "Cut, shave, unwind.",
}

export const categoryTiles: {
  id: ServiceCategory
  title: string
  blurb: string
  image: ImageRef
}[] = [
  {
    id: "cuts",
    title: "Cuts & fades",
    blurb: "Haircuts, fades, line-ups and kids' cuts.",
    image: photos.catCuts,
  },
  {
    id: "beard",
    title: "Shaves & beard",
    blurb: "Close shaves, trims and clean lines.",
    image: photos.catShave,
  },
  {
    id: "spa",
    title: "Massage & spa",
    blurb: "Massage, facials and time to switch off.",
    image: photos.catSpa,
  },
]

/** Lowest price in a category, for "From KSh …". Null until every service in it has a price. */
export function fromPrice(offered: Service[], category: ServiceCategory): number | null {
  const prices = offered.filter((s) => s.category === category).map((s) => s.priceKsh)
  return prices.length && prices.every((p) => p !== undefined) ? Math.min(...prices) : null
}

export const marqueeItems = ["Haircuts", "Fades", "Line-ups", "Shaves", "Massage", "Facials", "Kids' cuts"]

/** Every placeholder still in the content. Used by the launch check. */
export function listPlaceholders(): string[] {
  const out: string[] = []
  if (shop.placeholder) out.push("opening hours", "Google Maps link", "M-Pesa till")
  if (services.some((s) => s.priceKsh === undefined)) out.push("service prices and durations")
  if (barbers.some((b) => !b.specialty)) out.push("who on the team does what")
  for (const s of services) if (s.image.placeholder) out.push(`service photo: ${s.id}`)
  for (const [k, p] of Object.entries(photos)) if (p.placeholder) out.push(`photo: ${k}`)
  if (!reviews.length) out.push("reviews (section hidden)")
  return out
}

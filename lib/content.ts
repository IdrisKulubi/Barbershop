// All site content lives here. Sections render from this file, so the client's real content
// drops in without touching components. Anything marked `placeholder: true` must be replaced before launch
// (REQUIREMENTS.md §10). Placeholder photos are free-licence Unsplash images served from their CDN.

import type { Hours } from "@/lib/hours"

export type ImageRef = {
  src: string
  alt: string
  /** Photographer credit (Unsplash licence doesn't require it, but we keep it). */
  credit?: string
  placeholder?: boolean
}

export type ServiceCategory = "cuts" | "beard" | "kids" | "packages"

export type Service = {
  id: string
  name: string
  category: ServiceCategory
  durationMin: number
  priceKsh: number
  description: string
  image: ImageRef
  popular?: boolean
}

export type Barber = {
  id: string
  name: string
  specialty: string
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
  founded: number
  placeholder?: boolean
}

const unsplash = (id: string, alt: string, credit: string): ImageRef => ({
  src: `https://images.unsplash.com/${id}`,
  alt,
  credit: `${credit} on Unsplash`,
  placeholder: true,
})

// ---------- Photos (placeholders) ----------

export const photos = {
  hero: unsplash("photo-1567894340315-735d7c361db0", "Barber shaping a client's curly high-top fade with clippers", "Obi"),
  catCuts: unsplash("photo-1705976062088-5433328c2dcd", "Barber working clippers along a client's fade in a dim shop", "César Badilla Miranda"),
  catShave: unsplash("photo-1761148438883-e34e0289a214", "Straight-razor beard shave with steam rising in warm light", "Antonio Reynoso"),
  storyInterior: unsplash("photo-1773904215697-e6c21fc27ac2", "Leather barber chairs and warm brass lights inside the shop", "T"),
  storyChairs: unsplash("photo-1792523227995-9ac04cf1d94d", "Two black and gold barber chairs in front of lit mirrors", "Mustafa Sheikhmouss"),
  shopFloor: unsplash("photo-1759134198561-e2041049419c", "Barbers at work along a row of stations", "Chaps & Co"),
} satisfies Record<string, ImageRef>

// ---------- Hero ----------

export const hero = {
  /** Rendered as: before <em>emphasis</em> after. Keep it to 2 lines on desktop. */
  headline: { before: "The", emphasis: "sharpest", after: "fade in Nairobi." },
  sub: "Premium cuts, beard work and hot towel shaves. Walk in or book a chair on WhatsApp.",
  secondaryCta: { label: "See prices", href: "#services" },
  photo: photos.hero,
}

// ---------- Shop ----------

export const shop: Shop = {
  name: "Kinyozi Lounge",
  tagline: "Premium cuts, beard work and hot towel shaves.",
  area: "Westlands",
  address: "Placeholder Plaza, Woodvale Grove, Westlands, Nairobi",
  mapsUrl: "https://maps.google.com/?q=Westlands,+Nairobi",
  phone: "+254700000000",
  whatsapp: "254700000000",
  mpesaTill: "000000",
  instagram: "https://instagram.com/",
  tiktok: "https://tiktok.com/",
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
  founded: 2016,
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
  mpesaNote: "Pay by M-Pesa, card or cash.",
  photo: photos.shopFloor,
}

// ---------- SEO (REQUIREMENTS §8.3) ----------

export const seo = {
  /** <title> of the home page; other pages use "<page> · Kinyozi Lounge". */
  title: "Kinyozi Lounge · Barber in Westlands, Nairobi",
  description:
    "Skin fades, beard sculpting and hot towel shaves in Westlands, Nairobi. Clear KSh prices, open 7 days. Book a chair on WhatsApp.",
  keywords: ["barber Westlands", "barbershop Nairobi", "skin fade Nairobi", "beard trim Nairobi", "hot towel shave"],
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
  title: "Book a chair",
  description: "Pick a service and a time. You'll send the request on WhatsApp and we confirm it there.",
  steps: ["Service", "Date", "Time", "Details", "Send"],
  serviceLegend: "Choose a service",
  barberLegend: "Barber",
  anyBarber: "Any barber",
  dateLegend: "Choose a day",
  timeLegend: "Choose a time",
  noSlots: "No times left on this day. Try another day.",
  nameLabel: "Your name",
  phoneLabel: "Phone number",
  phoneHint: "Kenyan mobile, e.g. 0712 345 678",
  nameError: "Enter your name.",
  phoneError: "Enter a Kenyan mobile number, like 0712 345 678 or +254 712 345 678.",
  reviewNote: "Nothing is booked until we reply on WhatsApp. Pay at the shop: M-Pesa, card or cash.",
  next: "Continue",
  back: "Back",
  send: "Send on WhatsApp",
  call: "Call instead",
  copy: "Copy message",
  copied: "Message copied",
  copyFailed: "Couldn't copy here. Use Send on WhatsApp or call us instead.",
  toastSent: "Opening WhatsApp. We'll confirm your slot there.",
}

// ---------- Services ----------

export const serviceCategories: { id: ServiceCategory; label: string }[] = [
  { id: "cuts", label: "Cuts" },
  { id: "beard", label: "Beard" },
  { id: "kids", label: "Kids" },
  { id: "packages", label: "Packages" },
]

export const services: Service[] = [
  {
    id: "classic-cut",
    name: "Classic cut",
    category: "cuts",
    durationMin: 40,
    priceKsh: 1000,
    description: "Consultation, scissor or clipper cut, wash and style.",
    image: unsplash("photo-1647140655214-e4a2d914971f", "Barber finishing a classic cut with scissors and comb", "Nate Johnston"),
  },
  {
    id: "skin-fade",
    name: "Skin fade",
    category: "cuts",
    durationMin: 45,
    priceKsh: 1500,
    description: "Seamless fade down to the skin, sharp line-up, hot towel finish.",
    image: unsplash("photo-1640301133543-41fe25ad6450", "Barber blending a skin fade with clippers", "Mitchell Orr"),
    popular: true,
  },
  {
    id: "fade-design",
    name: "Fade with design",
    category: "cuts",
    durationMin: 60,
    priceKsh: 1800,
    description: "Any fade plus a freehand part or pattern, cut to your idea.",
    image: unsplash("photo-1787616291784-0de8970e3ad4", "Barber carving a shaved design into a client's fade", "John Rodriguez"),
  },
  {
    id: "head-shave",
    name: "Clean head shave",
    category: "cuts",
    durationMin: 30,
    priceKsh: 800,
    description: "Smooth razor head shave with hot towel and balm.",
    image: unsplash("photo-1643904524951-2a3a58856745", "Portrait of a man with a clean-shaven head and full beard", "Tobe Mokolo"),
  },
  {
    id: "beard-trim",
    name: "Beard trim and shape",
    category: "beard",
    durationMin: 20,
    priceKsh: 700,
    description: "Clean lines, even length, razor-sharp cheek and neck lines.",
    image: unsplash("photo-1794493115280-3cfd08add6b2", "Barber brushing shaving cream onto a client's beard line", "Ayaan"),
  },
  {
    id: "beard-sculpt",
    name: "Beard sculpt and hot towel",
    category: "beard",
    durationMin: 35,
    priceKsh: 1200,
    description: "Full sculpt, hot towel, beard oil and conditioning.",
    image: unsplash("photo-1653875700318-c235ce6eb128", "Barber holding a hot towel over a relaxed client's face", "Jonathan Cooper"),
    popular: true,
  },
  {
    id: "hot-towel-shave",
    name: "Hot towel shave",
    category: "beard",
    durationMin: 40,
    priceKsh: 1200,
    description: "Traditional straight-razor shave with hot towels and cold finish.",
    image: unsplash("photo-1733995471058-3d6ff2013de3", "Client lathered up for a straight-razor shave", "Victor Sirbu"),
  },
  {
    id: "kids-cut",
    name: "Kids' cut (under 12)",
    category: "kids",
    durationMin: 30,
    priceKsh: 700,
    description: "Patient, friendly cut for young clients. Any style.",
    image: unsplash("photo-1703792685152-d13e206924d8", "Barber giving a young boy a haircut", "Kawê Rodrigues"),
    popular: true,
  },
  {
    id: "dad-and-son",
    name: "Dad and son",
    category: "kids",
    durationMin: 75,
    priceKsh: 1800,
    description: "Two cuts, back to back, same chair or side by side.",
    image: unsplash("photo-1686671805337-7d8aa64b965f", "Barber cutting a client's hair in a busy shop", "Ato Aikins"),
  },
  {
    id: "signature",
    name: "Signature package",
    category: "packages",
    durationMin: 90,
    priceKsh: 3000,
    description: "Cut, beard sculpt, hot towel shave and a face treatment.",
    image: unsplash("photo-1648221122279-5246dd0cf86c", "Client relaxing under a warm towel during a treatment", "Tá Focando"),
    popular: true,
  },
  {
    id: "groom",
    name: "Groom's package",
    category: "packages",
    durationMin: 120,
    priceKsh: 6500,
    description: "Wedding-day cut, shave and facial, plus a trial a week before.",
    image: unsplash("photo-1708936944985-16f928c5e650", "Client in the chair being prepared for a shave in a classic shop", "Mathias Reding"),
  },
]

// ---------- Story ----------

export const story = {
  eyebrow: "Our story",
  heading: "Built for the man who notices the details.",
  body: [
    "We opened in Westlands with two chairs and one rule: no rushed cuts. Every client gets a consultation, a cut that suits his face and a finish he can keep sharp at home.",
    "Today the chairs are busier, the rule hasn't changed.",
  ],
  stats: [
    { value: 10, suffix: "+", label: "Years behind the chair" },
    { value: 48000, suffix: "+", label: "Cuts delivered" },
    { value: 4.9, suffix: "★", decimals: 1, label: "Google rating" },
  ] satisfies Stat[],
  placeholder: true,
}

export const statement = "A good cut changes how you walk into a room."

// ---------- Gallery ----------

export const galleryIntro = {
  eyebrow: "Gallery",
  title: "Fresh off the chair.",
  cta: "More on Instagram",
}

/** 9–12 photos. Don't repeat the hero or category-tile photos: they're already on the page. */
export const gallery: ImageRef[] = [
  unsplash("photo-1599351431202-1e0f0137899a", "Barber tidying a client's sideburn with a straight razor", "Agustin Fernandez"),
  unsplash("photo-1686671805337-7d8aa64b965f", "Barber at work on a client in a busy shop", "Ato Aikins"),
  unsplash("photo-1640301133857-c4bc5789c1bb", "Barber leaning in to perfect a fade", "Mitchell Orr"),
  unsplash("photo-1672642150228-3fcd5826ec26", "Close-up of clippers detailing the back of a fade", "Redd Francisco"),
  unsplash("photo-1787616291784-0de8970e3ad4", "Freehand design being cut into a curly fade", "John Rodriguez"),
  unsplash("photo-1593702275687-f8b402bf1fb5", "Barber in a white shirt cutting a client's hair", "Michael DeMoya"),
  photos.storyChairs,
  unsplash("photo-1648221122323-572c13a31663", "Barber tapering the neckline with a trimmer", "Tá Focando"),
  unsplash("photo-1635273051937-a0ddef9573b6", "Barber in a hat finishing a client's pompadour", "Salah Regouane"),
]

// ---------- Barbers (placeholders) ----------

export const barbersIntro = {
  eyebrow: "The team",
  title: "The hands behind the cuts.",
}

export const barbers: Barber[] = [
  {
    id: "kevin",
    name: "Kevin O.",
    specialty: "Skin fades and designs",
    image: unsplash("photo-1612214070475-1e73f478188c", "Portrait of Kevin, barber", "Kingsley Osei-Abrah"),
  },
  {
    id: "brian",
    name: "Brian M.",
    specialty: "Beard sculpting and hot towel shaves",
    image: unsplash("photo-1584119164246-461d43e9bab3", "Portrait of Brian, barber", "Justin Essah"),
  },
  {
    id: "musa",
    name: "Musa A.",
    specialty: "Classic cuts and kids",
    image: unsplash("photo-1659422441691-1d153dd8ee75", "Portrait of Musa, barber", "Kolapo Oladapo"),
  },
]

// ---------- Reviews (SAMPLE TEXT, never ship: replace with real Google reviews, with permission) ----------

export const reviewsIntro = {
  eyebrow: "Reviews",
  title: "What clients say.",
}

export const reviews: (Review & { placeholder: true })[] = [
  { name: "Sample client A", rating: 5, text: "Sample review text. Replace with a real Google review.", source: "Google", placeholder: true },
  { name: "Sample client B", rating: 5, text: "Sample review text. Replace with a real Google review.", source: "Google", placeholder: true },
  { name: "Sample client C", rating: 5, text: "Sample review text. Replace with a real Google review.", source: "Google", placeholder: true },
]

// ---------- Navigation ----------

export const nav = [
  { href: "#services", label: "Services" },
  { href: "#story", label: "Story" },
  { href: "#gallery", label: "Gallery" },
  { href: "#visit", label: "Visit" },
] as const

// ---------- Services section (S4) ----------

export const servicesIntro = {
  eyebrow: "Services and prices",
  title: "Clear prices. No surprises.",
  note: "Prices in KSh. Pay by M-Pesa, card or cash.",
}

// ---------- Categories (S2) ----------

export const categoriesIntro = {
  eyebrow: "What we do",
  title: "Two crafts. Both done properly.",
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
    blurb: "Skin fades, tapers, line-ups and designs.",
    image: photos.catCuts,
  },
  {
    id: "beard",
    title: "Shaves & beard",
    blurb: "Hot towel shaves, trims and full beard sculpting.",
    image: photos.catShave,
  },
]

/** Lowest price in a category, for "From KSh …". */
export function fromPrice(category: ServiceCategory): number {
  return Math.min(...services.filter((s) => s.category === category).map((s) => s.priceKsh))
}

export const marqueeItems = [
  "Skin fades",
  "Line-ups",
  "Beard sculpting",
  "Hot towel shaves",
  "Designs",
  "Kids' cuts",
]

/** Every placeholder still in the content. Used by the launch check. */
export function listPlaceholders(): string[] {
  const out: string[] = []
  if (shop.placeholder) out.push("shop details (name, address, phone, WhatsApp, till, socials)")
  if (story.placeholder) out.push("story text and stats")
  for (const s of services) if (s.image.placeholder) out.push(`service photo: ${s.id}`)
  for (const b of barbers) if (b.image.placeholder) out.push(`barber: ${b.id}`)
  for (const [k, p] of Object.entries(photos)) if (p.placeholder) out.push(`photo: ${k}`)
  if (gallery.some((g) => g.placeholder)) out.push("gallery photos")
  if (reviews.length) out.push("reviews (sample text)")
  return out
}

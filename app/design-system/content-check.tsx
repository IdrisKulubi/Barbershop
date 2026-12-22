import { Photo } from "@/components/site/photo"
import { OpenStatus } from "@/components/site/open-status"
import { Badge } from "@/components/ui/badge"
import { barbers, gallery, listPlaceholders, photos, services, shop, type ImageRef } from "@/lib/content"
import { formatDuration, formatPrice, formatPhone, formatTime } from "@/lib/format"
import { DAY_LABEL, DAYS } from "@/lib/hours"

/** Every image in lib/content.ts, deduplicated, so a broken photo is obvious. */
function allImages(): (ImageRef & { key: string })[] {
  const seen = new Map<string, ImageRef & { key: string }>()
  const add = (key: string, img: ImageRef) => !seen.has(img.src) && seen.set(img.src, { ...img, key })
  Object.entries(photos).forEach(([k, img]) => add(k, img))
  services.forEach((s) => add(s.id, s.image))
  barbers.forEach((b) => add(`barber: ${b.id}`, b.image))
  gallery.forEach((g, i) => add(`gallery ${i + 1}`, g))
  return [...seen.values()]
}

export function ContentCheck() {
  const images = allImages()
  const todo = listPlaceholders()

  return (
    <section aria-labelledby="content" className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h2 id="content" className="type-title">
          Content
        </h2>
        <p className="type-body max-w-prose text-muted-foreground">
          Rendered from <code>lib/content.ts</code>. Change it there and every section updates.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h3 className="type-eyebrow text-muted-foreground">Shop</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 type-caption">
            <dt className="text-muted-foreground">Name</dt>
            <dd>{shop.name}</dd>
            <dt className="text-muted-foreground">Phone</dt>
            <dd>{formatPhone(shop.phone)}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <OpenStatus />
            </dd>
          </dl>
          <table className="type-caption">
            <caption className="sr-only">Opening hours</caption>
            <tbody>
              {DAYS.map((d) => (
                <tr key={d} className="border-b">
                  <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">
                    {DAY_LABEL[d]}
                  </th>
                  <td className="py-1.5 text-right">
                    {shop.hours[d] ? `${formatTime(shop.hours[d].open)} – ${formatTime(shop.hours[d].close)}` : "Closed"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="type-eyebrow text-muted-foreground">Services ({services.length})</h3>
          <table className="type-caption">
            <caption className="sr-only">Services and prices</caption>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className="border-b">
                  <th scope="row" className="py-1.5 text-left font-normal">
                    {s.name} {s.popular && <Badge variant="secondary">Popular</Badge>}
                  </th>
                  <td className="py-1.5 text-muted-foreground">{formatDuration(s.durationMin)}</td>
                  <td className="type-price py-1.5 text-right text-brand">{formatPrice(s.priceKsh)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="type-eyebrow text-muted-foreground">Photos ({images.length})</h3>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {images.map((img) => (
            <li key={img.src} className="flex flex-col gap-1">
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-card">
                <Photo image={img} fill sizes="(min-width: 768px) 16vw, 33vw" className="object-cover" />
              </div>
              <span className="truncate text-xs text-muted-foreground">{img.key}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="type-eyebrow text-muted-foreground">Still placeholder ({todo.length})</h3>
        <ul className="flex flex-wrap gap-2">
          {todo.map((t) => (
            <li key={t}>
              <Badge variant="outline">{t}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

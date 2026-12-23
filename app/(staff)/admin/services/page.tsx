import type { Metadata } from "next"

import { ServiceList } from "@/components/staff/service-list"
import { StaffHeader } from "@/components/staff/staff-header"
import { requireRole } from "@/lib/auth/session"
import { listServices } from "@/lib/data/services"

export const metadata: Metadata = { title: "Services" }

export default async function ServicesPage() {
  const user = await requireRole("admin")
  const services = await listServices()
  const unpriced = services.filter((s) => s.isActive && s.priceKsh === null).length

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col gap-2">
          <h1 className="type-headline">Services</h1>
          <p className="type-body text-muted-foreground">
            {unpriced > 0
              ? `${unpriced} ${unpriced === 1 ? "service has" : "services have"} no price yet. Revenue shows once they all do.`
              : "Changes show on the site straight away."}
          </p>
        </div>
        <ServiceList
          services={services.map(({ id, name, durationMin, priceKsh, isActive }) => ({ id, name, durationMin, priceKsh, isActive }))}
        />
      </main>
    </>
  )
}

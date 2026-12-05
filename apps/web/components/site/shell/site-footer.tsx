import Link from "next/link"

import { REQUEST_ACCESS_HREF } from "@/lib/site/request-access"

const COLUMNS = [
  { title: "Play", links: [{ label: "Book a court", href: "/venues" }, { label: "Open Play", href: "/open-play" }, { label: "Venues", href: "/venues" }] },
  {
    title: "Venues",
    links: [
      ...(REQUEST_ACCESS_HREF ? [{ label: "Request access", href: REQUEST_ACCESS_HREF }] : []),
      { label: "Venue dashboard", href: "/venue-admin" },
    ],
  },
]

const PHONE_LINKS = [
  { label: "Book a court", href: "/venues" },
  { label: "Open Play", href: "/open-play" },
  { label: "Venues", href: "/venues" },
  ...(REQUEST_ACCESS_HREF ? [{ label: "Request access", href: REQUEST_ACCESS_HREF }] : []),
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
]

function SiteFooter() {
  return (
    <footer className="site-theme bg-background text-foreground border-t border-border font-sans">
      {/* Phone: one 2-column link grid (MobileLander board) */}
      <div className="flex flex-col gap-5 px-4 pt-8 pb-10 text-sm md:hidden">
        <span className="font-heading text-[22px] font-extrabold">RallyHub</span>
        <div className="text-muted-foreground grid grid-cols-2 gap-3">
          {PHONE_LINKS.map((l) =>
            l.href ? (
              <Link className="hover:text-foreground py-1.5 outline-none transition-colors focus-visible:underline" href={l.href} key={l.label}>
                {l.label}
              </Link>
            ) : (
              <span className="py-1.5" key={l.label}>{l.label}</span>
            ),
          )}
        </div>
        <span className="text-muted-foreground text-[13px]">© 2026 RallyHub · Cebu</span>
      </div>
      <div className="mx-auto hidden max-w-[1280px] grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-8 px-8 pt-14 pb-10 text-sm md:grid">
        <div className="flex flex-col gap-3">
          <span className="font-heading text-[22px] font-extrabold">RallyHub</span>
          <span className="text-muted-foreground leading-relaxed">Pickleball courts and Open Play across Cebu.</span>
        </div>
        {COLUMNS.map((col) => (
          <div className="flex flex-col gap-2.5" key={col.title}>
            <strong>{col.title}</strong>
            {col.links.map((l) => (
              <Link className="text-muted-foreground hover:text-foreground outline-none transition-colors focus-visible:underline" href={l.href} key={l.label}>
                {l.label}
              </Link>
            ))}
          </div>
        ))}
        <div className="flex flex-col gap-2.5">
          <strong>Legal</strong>
          <Link className="text-muted-foreground hover:text-foreground outline-none transition-colors focus-visible:underline" href="/terms">
            Terms
          </Link>
          <Link className="text-muted-foreground hover:text-foreground outline-none transition-colors focus-visible:underline" href="/privacy">
            Privacy
          </Link>
        </div>
      </div>
      <div className="text-muted-foreground mx-auto hidden max-w-[1280px] px-8 pb-8 text-[13px] md:block">© 2026 RallyHub · Cebu, Philippines</div>
    </footer>
  )
}

export { SiteFooter }

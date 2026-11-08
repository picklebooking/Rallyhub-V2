import Link from "next/link"

const COLUMNS = [
  { title: "Play", links: [{ label: "Book a court", href: "/venues" }, { label: "Open Play", href: "/open-play" }, { label: "Venues", href: "/venues" }] },
  { title: "Venues", links: [{ label: "List your venue", href: "/sign-up" }, { label: "Venue dashboard", href: "/dashboard" }, { label: "Contact", href: "/sign-up" }] },
]

function SiteFooter() {
  return (
    <footer className="site-theme bg-background text-foreground border-t border-border font-sans">
      <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-8 px-4 pt-14 pb-10 text-sm md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] md:px-8">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <span className="font-heading text-[22px] font-extrabold">RallyHub</span>
          <span className="text-muted-foreground leading-relaxed">Pickleball courts and Open Play across Cebu.</span>
        </div>
        {COLUMNS.map((col) => (
          <div className="flex flex-col gap-2.5" key={col.title}>
            <strong>{col.title}</strong>
            {col.links.map((l) => (
              <Link className="text-muted-foreground hover:text-foreground inline-flex min-h-6 items-center outline-none transition-colors focus-visible:underline" href={l.href} key={l.label}>
                {l.label}
              </Link>
            ))}
          </div>
        ))}
        <div className="flex flex-col gap-2.5">
          <strong>Legal</strong>
          <span className="text-muted-foreground">Terms</span>
          <span className="text-muted-foreground">Privacy</span>
        </div>
      </div>
      <div className="text-muted-foreground mx-auto max-w-[1280px] px-4 pb-8 text-[13px] md:px-8">© 2026 RallyHub · Cebu, Philippines</div>
    </footer>
  )
}

export { SiteFooter }

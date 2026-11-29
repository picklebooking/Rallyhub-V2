function SampleTag({ children }: { children: string }) {
  return (
    <span className="inline-flex rounded-full bg-muted px-3 py-1 text-[11px] font-semibold tracking-[.08em] text-muted-foreground uppercase">
      {children}
    </span>
  )
}

export { SampleTag }

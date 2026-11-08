export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <div className="site-theme min-h-svh font-sans">{children}</div>
}

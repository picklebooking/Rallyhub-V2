import type { Metadata } from "next"
import { Geist_Mono, Inter, Poppins } from "next/font/google"
import NextTopLoader from "nextjs-toploader"

import "@workspace/ui/globals.css"
import { AppProviders } from "@/components/providers/app-providers"
import { cn } from "@workspace/ui/lib/utils"

import { DEFAULT_DESCRIPTION, pageMetadata, siteUrl } from "@/lib/site/seo"

export const metadata: Metadata = {
  ...pageMetadata({
    title: "RallyHub",
    description: DEFAULT_DESCRIPTION,
  }),
  metadataBase: new URL(siteUrl(process.env)),
  title: { default: "RallyHub", template: "%s | RallyHub" },
}

// Inter sets running text; Poppins sets headings (see globals.css). 800 is the wordmark.
const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["500", "600", "700", "800"],
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "overflow-x-clip antialiased",
        fontMono.variable,
        "font-sans",
        poppins.variable,
        inter.variable
      )}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('rallyhub-site-theme');if(t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-svh overflow-x-clip">
        <NextTopLoader
          color="var(--primary)"
          showSpinner={false}
          shadow={false}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}

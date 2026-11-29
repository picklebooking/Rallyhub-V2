import { Geist_Mono, Inter } from "next/font/google"
import NextTopLoader from "nextjs-toploader"

import "@workspace/ui/globals.css"
import { AppProviders } from "@/components/providers/app-providers"
import { cn } from "@workspace/ui/lib/utils"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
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
        inter.variable
      )}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('rallyhub-site-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}",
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

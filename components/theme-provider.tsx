"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

// Dark ("Obsidian") is the brand default. Light ("Paper") is opt-in via a visible toggle.
function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
      // Not run: lib/boot-scripts.ts does this job, with a fixed text the security policy can recognise.
      scriptProps={{ type: "text/plain" }}
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}

export { ThemeProvider }

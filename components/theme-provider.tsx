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
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}

export { ThemeProvider }

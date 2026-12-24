"use client"

import { Literata } from "next/font/google"
import Link from "next/link"
import { useTheme } from "next-themes"
import type { MouseEvent } from "react"

import { Button } from "@workspace/ui/components/button"

import { SpaceBackground } from "./space-background"
import { useMotion } from "./use-motion"

// A typeface drawn for long reading in e-books
const literata = Literata({ subsets: ["latin"] })

// Book face for titles, the theme sweep, and stronger contrast in light mode
const STYLES = `
h1, [data-slot="card-title"] { font-family: ${literata.style.fontFamily}; }
::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
:root:not(.dark) {
  --background: oklch(0.97 0.008 285);
  --card: oklch(1 0 0);
  --muted: oklch(0.93 0.012 285);
  --muted-foreground: oklch(0.4 0.03 285);
  --border: oklch(0.8 0.025 285);
  --input: oklch(0.68 0.04 285);
}
:root:not(.dark) [data-slot="card"] { box-shadow: 0 0 0 1px var(--border), 0 8px 24px oklch(0.4 0.08 285 / 0.1); }
:root:not(.dark) [data-slot="input"], :root:not(.dark) [data-slot="textarea"] { background-color: var(--card); }
`

export function SiteHeader() {
  const { resolvedTheme, setTheme } = useTheme()
  const [moving, toggleMotion] = useMotion()

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const next = resolvedTheme === "dark" ? "light" : "dark"
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!document.startViewTransition || calm) {
      setTheme(next)
      return
    }

    // The new theme spreads out in a circle from the button
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

    const transition = document.startViewTransition(() => {
      // Set the class now so the browser captures the new colours
      document.documentElement.classList.toggle("dark", next === "dark")
      setTheme(next)
    })
    void transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
      )
    })
  }

  return (
    <>
      {/* Outside the header: its blur would trap a fixed element inside it */}
      <SpaceBackground />
      <header className="bg-background/60 sticky top-0 z-20 border-b backdrop-blur">
        <style>{STYLES}</style>
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <Link href="/" className={`${literata.className} text-xl font-semibold`}>
            folio-rag
          </Link>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={toggleMotion} aria-label={moving ? "Pause background motion" : "Play background motion"} title={moving ? "Pause motion" : "Play motion"}>
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
                <path d={moving ? "M7 5h3v14H7zM14 5h3v14h-3z" : "M8 5l11 7-11 7z"} />
              </svg>
            </Button>
            <Button variant="ghost" size="icon" className="grid place-items-center" onClick={toggleTheme} aria-label="Switch theme">
              {/* Sun in light mode, crescent moon in dark mode */}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="col-start-1 row-start-1 size-5 transition duration-500 dark:-rotate-90 dark:scale-0" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
              <svg viewBox="0 0 24 24" fill="currentColor" className="col-start-1 row-start-1 size-5 rotate-90 scale-0 transition duration-500 dark:rotate-0 dark:scale-100" aria-hidden="true">
                <path d="M21 14.5A9 9 0 0 1 9.5 3a9 9 0 1 0 11.5 11.5z" />
              </svg>
            </Button>
          </div>
        </div>
      </header>
    </>
  )
}

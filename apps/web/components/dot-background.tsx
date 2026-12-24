"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

/** Distance in pixels under which two dots are joined by a line. */
const LINK_DISTANCE = 120

/**
 * Slowly drifting points that link to close neighbours, echoing how vector
 * search finds nearby chunks. Decorative only.
 */
export function DotBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onLibrary = usePathname() === "/"

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    let dots: { x: number; y: number; dx: number; dy: number }[] = []
    let frame = 0

    function draw() {
      const { innerWidth: width, innerHeight: height } = window
      ctx!.clearRect(0, 0, width, height)
      // Follows the theme's text colour, so it works in light and dark
      const color = getComputedStyle(canvas!).color
      ctx!.fillStyle = color
      ctx!.strokeStyle = color

      dots.forEach((a, i) => {
        ctx!.globalAlpha = 0.45
        ctx!.beginPath()
        ctx!.arc(a.x, a.y, 1.5, 0, Math.PI * 2)
        ctx!.fill()

        for (const b of dots.slice(i + 1)) {
          const distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance > LINK_DISTANCE) continue
          ctx!.globalAlpha = 0.18 * (1 - distance / LINK_DISTANCE)
          ctx!.beginPath()
          ctx!.moveTo(a.x, a.y)
          ctx!.lineTo(b.x, b.y)
          ctx!.stroke()
        }
      })
    }

    function move() {
      const { innerWidth: width, innerHeight: height } = window
      for (const dot of dots) {
        dot.x = (dot.x + dot.dx + width) % width
        dot.y = (dot.y + dot.dy + height) % height
      }
      draw()
      frame = requestAnimationFrame(move)
    }

    function start() {
      cancelAnimationFrame(frame)
      const { innerWidth: width, innerHeight: height } = window
      const scale = window.devicePixelRatio || 1
      canvas!.width = width * scale
      canvas!.height = height * scale
      ctx!.setTransform(scale, 0, 0, scale, 0, 0)

      const count = Math.min(110, Math.round((width * height) / 14000))
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        dx: (Math.random() - 0.5) * 0.25,
        dy: (Math.random() - 0.5) * 0.25,
      }))

      if (still.matches) draw()
      else move()
    }

    // A still picture needs redrawing when the theme changes
    const themeWatcher = new MutationObserver(() => {
      if (still.matches) draw()
    })
    themeWatcher.observe(document.documentElement, { attributes: true })

    start()
    window.addEventListener("resize", start)
    still.addEventListener("change", start)
    return () => {
      cancelAnimationFrame(frame)
      themeWatcher.disconnect()
      window.removeEventListener("resize", start)
      still.removeEventListener("change", start)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`text-foreground pointer-events-none fixed inset-0 -z-10 h-full w-full transition-opacity duration-500 ${
        onLibrary ? "opacity-100" : "opacity-35"
      }`}
    />
  )
}
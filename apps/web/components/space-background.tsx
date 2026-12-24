"use client"

import { useEffect, useRef } from "react"

import { useMotion } from "./use-motion"

interface Star { x: number; y: number; r: number; phase: number }
interface Meteor { x: number; y: number; vx: number; vy: number; age: number; life: number }

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Drifting, twinkling stars with shooting stars, behind the whole page. */
export function SpaceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [moving] = useMotion()
  const movingRef = useRef(moving)

  useEffect(() => {
    movingRef.current = moving
  }, [moving])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let width = 0
    let height = 0
    let stars: Star[] = []
    let meteors: Meteor[] = []
    let last = performance.now()
    let clock = 0
    let nextMeteor = 0.3
    let frame = 0

    function resize() {
      const ratio = Math.min(window.devicePixelRatio, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas!.width = width * ratio
      canvas!.height = height * ratio
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
      stars = Array.from({ length: Math.round((width * height) / 5500) }, () => ({
        x: random(0, width),
        y: random(0, height),
        r: random(0.4, 1.6),
        phase: random(0, Math.PI * 2),
      }))
    }

    function draw(now: number) {
      // Time stands still while paused
      const dt = movingRef.current ? Math.min(Math.max(now - last, 0) / 1000, 0.05) : 0
      last = now
      clock += dt
      const dark = document.documentElement.classList.contains("dark")
      const ink = dark ? "226, 232, 255" : "67, 56, 202"
      ctx!.clearRect(0, 0, width, height)

      for (const star of stars) {
        // Bigger stars drift faster, which reads as depth
        star.x = (star.x - star.r * 7 * dt + width) % width
        const glow = 0.25 + 0.6 * Math.abs(Math.sin(clock * 1.4 + star.phase))
        ctx!.fillStyle = `rgba(${ink}, ${glow})`
        ctx!.beginPath()
        ctx!.arc(star.x, star.y, star.r, 0, Math.PI * 2)
        ctx!.fill()
      }

      if (!movingRef.current) {
        meteors = []
      } else if (clock > nextMeteor) {
        const angle = random(0.35, 0.65)
        const speed = random(600, 950)
        const side = Math.random() < 0.5 ? -1 : 1
        meteors.push({
          x: random(width * 0.1, width * 0.9),
          y: random(0, height * 0.5),
          vx: side * Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: random(0.7, 1.3),
        })
        nextMeteor = clock + random(0.4, 1.6)
      }

      meteors = meteors.filter((m) => (m.age += dt) < m.life)
      for (const m of meteors) {
        m.x += m.vx * dt
        m.y += m.vy * dt
        const fade = Math.sin((Math.PI * m.age) / m.life)
        const tailX = m.x - m.vx * 0.2
        const tailY = m.y - m.vy * 0.2
        const tail = ctx!.createLinearGradient(m.x, m.y, tailX, tailY)
        tail.addColorStop(0, `rgba(${ink}, ${fade})`)
        tail.addColorStop(1, `rgba(${ink}, 0)`)
        ctx!.strokeStyle = tail
        ctx!.lineWidth = 2
        ctx!.lineCap = "round"
        ctx!.beginPath()
        ctx!.moveTo(m.x, m.y)
        ctx!.lineTo(tailX, tailY)
        ctx!.stroke()
      }

      frame = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener("resize", resize)
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 size-full"
    />
  )
}

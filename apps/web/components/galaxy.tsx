"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

import { useMotion } from "./use-motion"

const COUNT = 9000
const ARMS = 4
const RADIUS = 5

/** Positions and colours for a spiral galaxy: warm core, blue-violet edges. */
function createGeometry() {
  const positions = new Float32Array(COUNT * 3)
  const colors = new Float32Array(COUNT * 3)
  const core = new THREE.Color("#ffd9a0")
  const edge = new THREE.Color("#6d7cff")
  const color = new THREE.Color()

  for (let i = 0; i < COUNT; i++) {
    const distance = Math.pow(Math.random(), 1.4) * RADIUS
    const angle = ((i % ARMS) / ARMS) * Math.PI * 2 + distance * 0.95
    // Scatter is tight near each arm, with a few strays
    const scatter = () =>
      Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? -1 : 1) * (0.25 + distance * 0.22)

    positions.set(
      [
        Math.cos(angle) * distance + scatter(),
        scatter() * 0.45,
        Math.sin(angle) * distance + scatter(),
      ],
      i * 3
    )
    color.copy(core).lerp(edge, distance / RADIUS)
    colors.set([color.r, color.g, color.b], i * 3)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3))
  return geometry
}

/** A soft round dot, so particles don't render as squares. */
function createDotTexture() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext("2d")!
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, "rgba(255,255,255,1)")
  gradient.addColorStop(0.4, "rgba(255,255,255,0.8)")
  gradient.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

/** An interactive 3D galaxy that fills its parent. Decorative only. */
export function Galaxy({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [moving] = useMotion()
  const movingRef = useRef(moving)

  useEffect(() => {
    movingRef.current = moving
  }, [moving])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      return // No WebGL: the page works without the graphic
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(0, 0, 11)

    const geometry = createGeometry()
    const texture = createDotTexture()
    const material = new THREE.PointsMaterial({
      size: 0.08,
      map: texture,
      transparent: true,
      depthWrite: false,
    })
    const spin = new THREE.Points(geometry, material)
    const tilt = new THREE.Group()
    tilt.add(spin)
    scene.add(tilt)

    const pointer = { x: 0, y: 0 }
    tilt.rotation.x = 0.55
    let last = 0
    let clock = 0

    const render = () => renderer.render(scene, camera)

    // Glowing colour on dark, indigo ink on light
    function applyTheme() {
      const dark = document.documentElement.classList.contains("dark")
      material.vertexColors = dark
      material.color.set(dark ? "#ffffff" : "#4338ca")
      material.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending
      material.opacity = dark ? 0.95 : 0.75
      material.needsUpdate = true
      render()
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = host!
      if (!width || !height) return
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      render()
    }

    function animate(time: number) {
      const delta = Math.min(time - last, 50)
      last = time
      if (!movingRef.current) return
      clock += delta
      spin.rotation.y += delta * 0.00025 // one turn in about 25 seconds
      // The disc sways on its own and leans toward the pointer
      const sway = Math.sin(clock * 0.0006) * 0.12
      tilt.rotation.x += (0.55 + sway + pointer.y * 0.35 - tilt.rotation.x) * 0.05
      tilt.rotation.z += (sway * 0.6 - pointer.x * 0.3 - tilt.rotation.z) * 0.05
      render()
    }

    const onMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1
    }

    const themeWatcher = new MutationObserver(applyTheme)
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })
    const sizeWatcher = new ResizeObserver(resize)
    sizeWatcher.observe(host)

    resize()
    applyTheme()
    window.addEventListener("pointermove", onMove)
    renderer.setAnimationLoop(animate)

    return () => {
      renderer.setAnimationLoop(null)
      window.removeEventListener("pointermove", onMove)
      themeWatcher.disconnect()
      sizeWatcher.disconnect()
      geometry.dispose()
      material.dispose()
      texture.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={hostRef} aria-hidden="true" className={className} />
}

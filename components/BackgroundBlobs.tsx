"use client"

import { motion, useMotionValue, useSpring } from "framer-motion"
import { useEffect, useState, useSyncExternalStore } from "react"

function seededRandom(seed: number) {
  const value = Math.sin(seed * 78.233 + 12.9898) * 43758.5453
  return value - Math.floor(value)
}

const STAR_SIZES = [1, 1.5, 2] as const
const DARK_STARS = Array.from({ length: 70 }, (_, index) => {
  const seed = index + 1
  return {
    id: index,
    x: seededRandom(seed * 11) * 100,
    y: seededRandom(seed * 17) * 100,
    size: STAR_SIZES[Math.floor(seededRandom(seed * 23) * STAR_SIZES.length)] ?? 1,
    duration: 2.5 + seededRandom(seed * 31) * 3.5,
    delay: seededRandom(seed * 43) * 6,
    isBright: index < 6,
    sparkSize: 8 + seededRandom(seed * 53) * 4,
  }
})

const SHOOTING_STAR = {
  x: 5 + seededRandom(701) * 35,
  y: 2 + seededRandom(709) * 20,
  duration: 10 + seededRandom(719) * 8,
  delay: seededRandom(727) * 8,
}

function subscribeTheme(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
  return () => observer.disconnect()
}

function getThemeSnapshot(): boolean {
  if (typeof document === "undefined") return false
  return document.documentElement.classList.contains("dark")
}

function subscribeMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {}
  const query = window.matchMedia("(prefers-reduced-motion: reduce)")
  query.addEventListener("change", callback)
  return () => query.removeEventListener("change", callback)
}

function getMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getServerSnapshot(): boolean {
  return false
}

export function BackgroundBlobs() {
  const isDark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerSnapshot)
  const reducedMotion = useSyncExternalStore(subscribeMotion, getMotionSnapshot, getServerSnapshot)
  const [pageVisible, setPageVisible] = useState(true)
  const [hasFinePointer, setHasFinePointer] = useState(false)
  const [cursorVisible, setCursorVisible] = useState(false)
  const cursorX = useMotionValue(-1000)
  const cursorY = useMotionValue(-1000)
  const smoothCursorX = useSpring(cursorX, { stiffness: 120, damping: 28, mass: 0.5 })
  const smoothCursorY = useSpring(cursorY, { stiffness: 120, damping: 28, mass: 0.5 })

  useEffect(() => {
    const updateVisibility = () => {
      setPageVisible(document.visibilityState === "visible")
    }

    updateVisibility()
    document.addEventListener("visibilitychange", updateVisibility)
    return () => document.removeEventListener("visibilitychange", updateVisibility)
  }, [])

  useEffect(() => {
    const finePointerQuery = window.matchMedia("(pointer: fine)")
    const updatePointerCapability = () => setHasFinePointer(finePointerQuery.matches)

    updatePointerCapability()
    finePointerQuery.addEventListener("change", updatePointerCapability)
    return () => finePointerQuery.removeEventListener("change", updatePointerCapability)
  }, [])

  useEffect(() => {
    if (!isDark || reducedMotion || !hasFinePointer) {
      return
    }

    const updateCursor = (event: MouseEvent) => {
      cursorX.set(event.clientX)
      cursorY.set(event.clientY)
      setCursorVisible(true)
    }

    window.addEventListener("mousemove", updateCursor, { passive: true })
    return () => window.removeEventListener("mousemove", updateCursor)
  }, [cursorX, cursorY, hasFinePointer, isDark, reducedMotion])

  return (
    <div
      className={`pointer-events-none fixed inset-0 -z-10 overflow-hidden ${pageVisible ? "" : "dark-background-layer--paused"}`}
      aria-hidden="true"
    >
      {isDark ? (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[55vh]"
            style={{ background: "var(--dark-page-highlight)" }}
          />
          <div className="absolute inset-0">
            {DARK_STARS.map((star) => (
              <span
                key={star.id}
                className={[
                  "dark-background-star",
                  star.isBright && "dark-background-star--spark",
                  star.id >= 35 && "dark-background-star--desktop-only",
                  reducedMotion && "dark-background-star--static",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: `${star.isBright ? star.sparkSize : star.size}px`,
                  height: `${star.isBright ? star.sparkSize : star.size}px`,
                  animationDuration: `${star.isBright ? 4 + seededRandom((star.id + 1) * 61) * 3 : star.duration}s`,
                  animationDelay: `${star.delay}s`,
                }}
              />
            ))}
          </div>
          {!reducedMotion && (
            <span
              className="dark-shooting-star"
              style={{
                left: `${SHOOTING_STAR.x}%`,
                top: `${SHOOTING_STAR.y}%`,
                animationDuration: `${SHOOTING_STAR.duration}s`,
                animationDelay: `${SHOOTING_STAR.delay}s`,
              }}
            />
          )}
          {!reducedMotion && hasFinePointer && cursorVisible && (
            <motion.div
              className="dark-cursor-light"
              style={{
                x: smoothCursorX,
                y: smoothCursorY,
                translateX: "-50%",
                translateY: "-50%",
              }}
            />
          )}
        </>
      ) : (
        <>
          {/* Light Mode: Light Blue, Soft Lavender, Pale Lavender Blobs (TETAP SAMA PERSIS) */}
          <motion.div
            className="absolute -top-16 left-1/6 h-80 w-80 md:h-[34rem] md:w-[34rem] rounded-full bg-[#BAE6FD] opacity-55 blur-[60px] md:blur-[100px]"
            animate={
              reducedMotion
                ? undefined
                : {
                    x: [0, 45, 0],
                    y: [0, -35, 0],
                    scale: [1, 1.06, 1],
                  }
            }
            transition={{
              duration: 25,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <motion.div
            className="absolute top-1/3 right-6 md:right-1/6 h-72 w-72 md:h-[30rem] md:w-[30rem] rounded-full bg-[#C4B5FD] opacity-45 blur-[60px] md:blur-[100px]"
            animate={
              reducedMotion
                ? undefined
                : {
                    x: [0, -40, 0],
                    y: [0, 30, 0],
                    scale: [1, 1.05, 1],
                  }
            }
            transition={{
              duration: 28,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <motion.div
            className="absolute bottom-10 left-1/4 h-80 w-80 md:h-[32rem] md:w-[32rem] rounded-full bg-[#EDE9FE] opacity-60 blur-[60px] md:blur-[100px]"
            animate={
              reducedMotion
                ? undefined
                : {
                    x: [0, 35, 0],
                    y: [0, -25, 0],
                    scale: [1, 1.04, 1],
                  }
            }
            transition={{
              duration: 26,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(36, 87, 214, 0.12) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
        </>
      )}
    </div>
  )
}

import * as React from "react"
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from "framer-motion"
import { films } from "../../data/films.js"

const { useRef, useState, useEffect } = React
type Item = { id: number; title: string; price: number }
interface Props {
  style?: React.CSSProperties
  photo?: string
  campus?: string
  movie?: string
  smallMovie?: string
  headline?: string
  campusTitle?: string
  autoplay?: boolean
  items?: Item[]
  blocked?: boolean
  select?: (id: number) => void
  browse?: (latest: boolean) => void
  staticView?: boolean
}

const ink = "#153156"
const clear: React.CSSProperties = {
  appearance: "none",
  padding: 0,
  border: 0,
  background: "none",
  color: "inherit",
  cursor: "pointer",
  font: "inherit",
  lineHeight: 1,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0
}
const row: React.CSSProperties = { display: "flex", alignItems: "center" }

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      style={{ transform: back ? "rotate(180deg)" : "" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  )
}

function DownArrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    >
      <path d="M12 4v15m-6-6 6 6 6-6" />
    </svg>
  )
}

function MediaIcon({ playing = false }: { playing?: boolean }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
      <path d={playing ? "M6 4h4v16H6zm8 0h4v16h-4z" : "M6 3l15 9-15 9z"} />
    </svg>
  )
}

const notify = (name: string, value: any) =>
  window.dispatchEvent(new CustomEvent("dq-" + name, { detail: value }))
const markers = [
  [11, 75.2, 38],
  [12, 89, 50],
  [10, 58.8, 71]
]
const names = ["山海好物", "产品三维宣传片", "校园印象"]

export default function Coast(props: Props) {
  const {
    style,
    photo = "/tide.png",
    campus = "/campus.png",
    headline = "把海风带回家。",
    campusTitle = "山海之间的校园印象。",
    autoplay = true,
    items,
    blocked = false,
    select,
    browse,
    staticView = false
  } = props

  const ref = useRef<HTMLDivElement>(null)
  const filmRef = useRef<HTMLVideoElement>(null)
  const start = useRef([0, 0])
  const [width, resize] = useState(1200)
  const [slide, setSlide] = useState(0)
  const [filmIdx, setFilmIdx] = useState(0)
  const [paused, pause] = useState(!autoplay)
  const [mute, muteFilm] = useState(true)
  const [visible, inView] = useState(true)
  const [busy, hold] = useState(false)
  const [hover, focus] = useState(0)
  const [failed, fail] = useState(false)
  const [frozen, freeze] = useState(false)
  const [registry, register] = useState<Record<number, Item>>({})
  const reduced = useReducedMotion()
  const still = staticView || reduced
  const [optin, allow] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const mx = useSpring(x, { stiffness: 70, damping: 24 })
  const my = useSpring(y, { stiffness: 70, damping: 24 })

  const mobile = width < 720
  const video = slide === 1
  const scene = slide === 0
  const active = visible && !staticView && !paused && !blocked && !frozen && (!reduced || optin)
  const height = mobile
    ? Math.max(520, Math.min(720, width * 1.25))
    : Math.max(560, Math.min(820, typeof window !== "undefined" ? window.innerHeight * 0.88 : 740))
  const padX = mobile ? "18px" : "clamp(20px, 3vw, 40px)"
  const activeFilm = films[filmIdx] || films[0]
  const filmSrc = mobile && activeFilm.mobileSrc ? activeFilm.mobileSrc : activeFilm.src

  const get = (id: number) => (items ? items.find(p => p.id === id) : registry[id])

  function change(next: number, manual = true) {
    if (manual) {
      allow(true)
      pause(false)
    }
    if (slide === next && next === 1 && filmRef.current) filmRef.current.currentTime = 0
    muteFilm(true)
    fail(false)
    focus(0)
    hold(false)
    setSlide((next + 3) % 3)
  }

  function pickFilm(idx: number) {
    allow(true)
    pause(false)
    fail(false)
    setFilmIdx(idx)
    setSlide(1)
  }

  function toggle() {
    if (reduced && !optin) {
      allow(true)
      pause(false)
    } else pause(p => !p)
  }

  function shop(id: number) {
    if (select) select(id)
    else notify("pick", id)
  }

  function explore(latest: boolean) {
    if (browse) browse(latest)
    else notify("browse", latest)
  }

  function scrollDown() {
    const nextEl = ref.current?.parentElement?.nextElementSibling as HTMLElement | null
    if (nextEl) {
      nextEl.scrollIntoView({ behavior: "smooth" })
    } else {
      window.scrollBy({ top: height - 64, behavior: "smooth" })
    }
  }

  useEffect(() => {
    const root = ref.current!
    const sizing = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) resize(e.contentRect.width)
    })
    resize(root.clientWidth || 1200)
    sizing.observe(root)
    let on = true
    function visibility() {
      inView(on && !document.hidden)
    }
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting
      visibility()
    })
    io.observe(root)
    function overlay(e: any) {
      freeze(e.detail)
    }
    function list(e: any) {
      register(e.detail)
    }
    window.addEventListener("dq-modal", overlay)
    window.addEventListener("dq-items", list)
    document.addEventListener("visibilitychange", visibility)
    notify("request", true)
    return () => {
      sizing.disconnect()
      io.disconnect()
      window.removeEventListener("dq-modal", overlay)
      window.removeEventListener("dq-items", list)
      document.removeEventListener("visibilitychange", visibility)
    }
  }, [])

  useEffect(() => {
    if (video && !failed) {
      const player = filmRef.current
      if (!player) return
      if (!active) player.pause()
      else
        player.play().catch(e => {
          if (e.name === "NotAllowedError") pause(true)
        })
      return
    }
    if (!active || busy || hover) return
    const tick = setTimeout(() => change(slide + 1, false), 10500)
    return () => clearTimeout(tick)
  }, [slide, filmIdx, active, busy, hover, mobile, failed])

  const motionIn = (delay: number) => ({
    initial: still ? (false as const) : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }
  })

  const label = scene ? headline : campusTitle
  const artW = mobile ? Math.max(width * 2.1, 760) : Math.max(width * 1.06, height * 2.35)
  const artH = Math.max(height * 1.06, artW / 3)
  const artX = (width - artW) * 0.88
  const artY = (height - artH) * 0.5

  const squareCtrl: React.CSSProperties = {
    ...clear,
    width: 36,
    height: 36,
    background: "rgba(16,33,54,0.48)",
    color: "#ffffff",
    backdropFilter: "blur(8px)",
    border: "1px solid rgba(255,255,255,0.28)"
  }

  return (
    <div ref={ref} style={{ width: "100%", position: "relative", ...style }}>
      <section
        aria-label="首页推荐"
        aria-roledescription="轮播图"
        onTouchStart={e => {
          start.current = [e.touches[0].clientX, e.touches[0].clientY]
        }}
        onTouchEnd={e => {
          const dx = e.changedTouches[0].clientX - start.current[0]
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.current[1]))
            change(slide + (dx < 0 ? 1 : -1))
        }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault()
            change(slide + (e.key === "ArrowLeft" ? -1 : 1))
          }
        }}
        onPointerMove={e => {
          if (still || mobile || video) return
          const r = e.currentTarget.getBoundingClientRect()
          x.set(((e.clientX - r.left) / r.width - 0.5) * 12)
          y.set(((e.clientY - r.top) / r.height - 0.5) * 8)
        }}
        onPointerLeave={() => {
          x.set(0)
          y.set(0)
          hold(false)
          focus(0)
        }}
        style={{
          position: "relative",
          overflow: "hidden",
          height,
          background: "#153156",
          color: "#ffffff",
          isolation: "isolate",
          touchAction: "pan-y pinch-zoom"
        }}
      >
        <AnimatePresence initial={false}>
          {!video && (
            <motion.div
              key={slide}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: still ? 0 : 0.55 }}
              style={{ position: "absolute", inset: 0 }}
            >
              <motion.div
                style={{
                  position: "absolute",
                  left: artX,
                  top: artY,
                  width: artW,
                  height: artH,
                  x: mx,
                  y: my,
                  scale: mobile ? 1 : 1.03
                }}
              >
                <img
                  src={scene ? photo : campus}
                  alt={scene ? "海鸥挂件、磨砂玻璃杯和学院短袖" : "海岸与校园钟楼"}
                  draggable={false}
                  style={{
                    display: "block",
                    height: "100%",
                    width: "100%",
                    objectFit: "cover",
                    userSelect: "none"
                  }}
                />
                {scene &&
                  markers.map(([id, l, t]) => {
                    const item = get(id)
                    if (items && !item) return null
                    const name =
                      item?.title ||
                      ({
                        10: "NEUQ 浪花短袖 T 恤",
                        11: "小海鸥毛绒挂件",
                        12: "逐浪磨砂玻璃杯"
                      } as Record<number, string>)[id]
                    return (
                      <div
                        key={id}
                        style={{
                          position: "absolute",
                          left: l + "%",
                          top: t + "%",
                          transform: "translate(-50%,-50%)",
                          zIndex: 4
                        }}
                      >
                        <motion.button
                          aria-label={"选购" + name}
                          onClick={() => shop(id)}
                          onHoverStart={() => focus(id)}
                          onHoverEnd={() => focus(0)}
                          onFocus={() => focus(id)}
                          onBlur={() => focus(0)}
                          whileHover={{ scale: 1.12 }}
                          whileTap={{ scale: 0.92 }}
                          style={{
                            ...clear,
                            position: "relative",
                            width: mobile ? 28 : 32,
                            height: mobile ? 28 : 32,
                            borderRadius: "50%",
                            background: "#faf8f4",
                            color: ink,
                            boxShadow: "0 4px 20px rgba(16,33,54,0.28)"
                          }}
                        >
                          <motion.span
                            aria-hidden
                            style={{
                              border: "1px solid rgba(255,255,255,0.85)",
                              borderRadius: "50%",
                              position: "absolute",
                              inset: -5
                            }}
                            animate={
                              still || !active
                                ? { scale: 1, opacity: 0.6 }
                                : { scale: [0.9, 1.35, 1.35], opacity: [0.85, 0, 0] }
                            }
                            transition={{ duration: 2.2, delay: id * 0.17, repeat: Infinity }}
                          />
                          <span style={{ width: 11, height: 1.5, background: ink }} />
                          <span style={{ width: 1.5, height: 11, position: "absolute", background: ink }} />
                        </motion.button>
                        {hover === id && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{
                              position: "absolute",
                              pointerEvents: "none",
                              right: l > 82 ? 0 : "auto",
                              left: l > 82 ? "auto" : -12,
                              bottom: "145%",
                              whiteSpace: "nowrap",
                              fontSize: 13,
                              fontWeight: 600,
                              padding: "10px 14px",
                              background: "#faf8f4",
                              color: ink,
                              border: "1px solid #dbd4c5",
                              boxShadow: "0 12px 32px rgba(16,33,54,0.2)"
                            }}
                          >
                            {name}
                            {item && (
                              <span style={{ color: "#153156", marginLeft: 10 }}>
                                ¥{item.price / 100}
                              </span>
                            )}
                          </motion.div>
                        )}
                      </div>
                    )
                  })}
              </motion.div>

              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                  background:
                    "linear-gradient(180deg, rgba(16,33,54,0.44) 0%, rgba(16,33,54,0.06) 38%, rgba(16,33,54,0.66) 100%)"
                }}
              />

              <div
                style={{
                  position: "absolute",
                  left: padX,
                  bottom: mobile ? 76 : 48,
                  maxWidth: 520,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 14,
                  zIndex: 5
                }}
                onMouseEnter={() => hold(true)}
                onMouseLeave={() => hold(false)}
              >
                <motion.span
                  {...motionIn(0.02)}
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "rgba(255,255,255,0.88)"
                  }}
                >
                  {scene ? "NEUQ / COASTAL COLLECTION" : "NEUQ / CAMPUS EDITION"}
                </motion.span>
                <motion.h1
                  {...motionIn(0.08)}
                  style={{
                    margin: 0,
                    color: "#ffffff",
                    fontSize: mobile ? "28px" : "clamp(34px, 3.2vw, 44px)",
                    fontWeight: 600,
                    lineHeight: 1.2,
                    letterSpacing: "-0.015em"
                  }}
                >
                  {label}
                </motion.h1>
                <motion.div {...motionIn(0.16)} style={{ ...row, gap: 12, marginTop: 4, flexWrap: "wrap" }}>
                  <button
                    onClick={() => explore(scene)}
                    style={{
                      ...clear,
                      height: 44,
                      padding: "0 22px",
                      background: "#faf8f4",
                      color: ink,
                      fontSize: 15,
                      fontWeight: 600,
                      gap: 8
                    }}
                  >
                    {scene ? "选购新品" : "浏览全部"} <Arrow />
                  </button>
                  <button
                    onClick={() => pickFilm(0)}
                    style={{
                      ...clear,
                      height: 44,
                      padding: "0 18px",
                      gap: 8,
                      color: "#ffffff",
                      fontSize: 14,
                      fontWeight: 500,
                      background: "rgba(21,49,86,0.52)",
                      border: "1px solid rgba(250,248,244,0.45)",
                      backdropFilter: "blur(6px)"
                    }}
                  >
                    <MediaIcon /> 观看 4 支产品短片
                  </button>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {video && (
          <>
            {failed ? (
              <a
                href={activeFilm.src}
                style={{ ...row, justifyContent: "center", height: "100%", color: "white" }}
              >
                打开{activeFilm.title}宣传片
              </a>
            ) : (
              <video
                ref={filmRef}
                key={activeFilm.id + (mobile ? "-m" : "-w")}
                playsInline
                muted={mute}
                poster={activeFilm.poster}
                src={filmSrc}
                onClick={toggle}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "center center",
                  cursor: "pointer"
                }}
                aria-label={activeFilm.title + "宣传片"}
                onError={() => fail(true)}
                onEnded={() => {
                  if (filmIdx < films.length - 1) setFilmIdx(filmIdx + 1)
                  else {
                    setFilmIdx(0)
                    change(2, false)
                  }
                }}
              />
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background:
                  "linear-gradient(180deg, rgba(16,33,54,0.42) 0%, transparent 26%, rgba(16,33,54,0.52) 100%)"
              }}
            />
            <div
              style={{
                position: "absolute",
                left: padX,
                bottom: mobile ? 76 : 42,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 12,
                zIndex: 5,
                maxWidth: mobile ? "88%" : 620
              }}
            >
              {/* 4-film switcher strip */}
              <div style={{ ...row, gap: 6, flexWrap: "wrap" }}>
                {films.map((f, idx) => (
                  <button
                    key={f.id}
                    onClick={() => pickFilm(idx)}
                    style={{
                      ...clear,
                      height: 32,
                      padding: "0 12px",
                      fontSize: 13,
                      fontWeight: idx === filmIdx ? 600 : 500,
                      background: idx === filmIdx ? "#faf8f4" : "rgba(16,33,54,0.55)",
                      color: idx === filmIdx ? ink : "#ffffff",
                      border: "1px solid rgba(250,248,244,0.38)",
                      backdropFilter: "blur(6px)"
                    }}
                  >
                    {f.shortName}
                  </button>
                ))}
              </div>

              {(!items || get(activeFilm.productId)) && (
                <button
                  style={{
                    ...clear,
                    height: 44,
                    padding: "0 22px",
                    background: "#faf8f4",
                    color: ink,
                    fontSize: 15,
                    fontWeight: 600,
                    gap: 8,
                    boxShadow: "0 6px 24px rgba(16,33,54,0.22)"
                  }}
                  onClick={() => shop(activeFilm.productId)}
                >
                  查看同款 · {activeFilm.title} <Arrow />
                </button>
              )}
            </div>
          </>
        )}

        {/* Bottom-Right Controls & Scroll Down Cue */}
        <div
          style={{
            ...row,
            gap: 6,
            position: "absolute",
            right: padX,
            bottom: mobile ? 20 : 42,
            zIndex: 6
          }}
        >
          <div style={{ ...row, gap: 6, marginRight: 8 }}>
            {names.map((s, i) => (
              <button
                key={s}
                title={s}
                aria-label={"第 " + (i + 1) + " 屏，" + s}
                aria-current={slide === i ? "true" : undefined}
                style={{ ...clear, width: slide === i ? 28 : 12, height: 24 }}
                onClick={() => change(i)}
              >
                <span
                  style={{
                    display: "block",
                    width: "100%",
                    height: 2,
                    background: slide === i ? "#ffffff" : "rgba(255,255,255,0.42)",
                    transition: "all .25s ease"
                  }}
                />
              </button>
            ))}
          </div>

          {video && !failed && (
            <>
              <button
                style={{ ...squareCtrl, width: "auto", padding: "0 12px", fontSize: 12 }}
                onClick={() => {
                  muteFilm(!mute)
                  allow(true)
                  pause(false)
                }}
              >
                {mute ? "开声音" : "静音"}
              </button>
              {!mobile && (
                <button
                  style={{ ...squareCtrl, width: "auto", padding: "0 12px", fontSize: 12 }}
                  onClick={() => filmRef.current?.requestFullscreen?.()}
                >
                  全屏
                </button>
              )}
            </>
          )}

          <button
            style={squareCtrl}
            aria-label={active ? "暂停播放" : "继续播放"}
            onClick={toggle}
          >
            <MediaIcon playing={active} />
          </button>
          <button style={squareCtrl} aria-label="上一屏" onClick={() => change(slide - 1)}>
            <Arrow back />
          </button>
          <button style={squareCtrl} aria-label="下一屏" onClick={() => change(slide + 1)}>
            <Arrow />
          </button>
          <button
            style={{ ...clear, color: "#ffffff", width: 36, height: 36, marginLeft: 4 }}
            aria-label="向下浏览"
            onClick={scrollDown}
          >
            <DownArrow />
          </button>
        </div>
      </section>
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, ArrowUpRight, X } from "lucide-react"

const WHATSAPP_DEMO =
  "https://wa.me/5511945699915?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20M%C3%A9todo%20Slark%20para%20minha%20escola."

const NAV_LINKS = [
  { href: "/#metodo", label: "Método" },
  { href: "/#runaway", label: "Runaway" },
  { href: "/#slark-live", label: "Slark Live" },
  { href: "/#precos", label: "Planos" },
]

const MOBILE_LINKS = [
  { href: "/#metodo", label: "Método" },
  { href: "/#runaway", label: "Runaway" },
  { href: "/#slark-live", label: "Slark Live" },
  { href: "/#dashboard", label: "Dashboard" },
  { href: "/#precos", label: "Planos" },
  { href: "/documentacao", label: "Documentação" },
  { href: "/login", label: "Entre no app" },
]

export function SlarkHeader({
  documentation = false,
  onLogoClick,
}: {
  documentation?: boolean
  onLogoClick?: React.MouseEventHandler<HTMLAnchorElement>
}) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false })

  const listRef = useRef<HTMLUListElement>(null)
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const lastScrollY = useRef(0)

  const currentIndex = hoveredIndex ?? activeIndex

  // Measure sliding blue pill position & width
  useEffect(() => {
    const updateIndicator = () => {
      const target = itemRefs.current[currentIndex]
      const list = listRef.current
      if (!target || !list) return
      const listRect = list.getBoundingClientRect()
      const targetRect = target.getBoundingClientRect()
      setIndicator({
        left: targetRect.left - listRect.left,
        width: targetRect.width,
        ready: true,
      })
    }

    updateIndicator()
    window.addEventListener("resize", updateIndicator, { passive: true })
    return () => window.removeEventListener("resize", updateIndicator)
  }, [currentIndex])

  // Halden smart scroll: transparent at top, hide on scroll down, frosted reveal on scroll up
  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(
        window.scrollY || 0,
        document.documentElement?.scrollTop || 0,
        document.body?.scrollTop || 0
      )
      const delta = y - lastScrollY.current
      lastScrollY.current = y

      setScrolled(y > 40)

      if (open) {
        setHidden(false)
        return
      }

      if (y <= 80) {
        setHidden(false)
      } else if (delta > 6) {
        setHidden(true)
      } else if (delta < -6) {
        setHidden(false)
      }
    }

    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true, capture: true })
    return () => window.removeEventListener("scroll", onScroll, true)
  }, [open])

  // Lock body scroll when full-screen mobile menu is open
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <>
      <header
        data-documentation={documentation ? "true" : "false"}
        className={`slark-halden-header fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${
          open
            ? "bg-transparent"
            : scrolled
            ? "bg-[#0A0A0A]/80 backdrop-blur-md"
            : "bg-transparent"
        }`}
        style={{
          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
          WebkitBackdropFilter: scrolled && !open ? "blur(14px)" : undefined,
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false)
        }}
      >
        <style>{`
          .slark-halden-cta {
            position: relative;
            overflow: hidden;
          }
          .slark-halden-cta .cta-fill {
            position: absolute;
            right: 5px;
            top: 50%;
            width: 38px;
            height: 38px;
            border-radius: 9999px;
            background: #2E5BFF;
            transform: translateY(-50%) scale(1);
            transition: transform 0.45s cubic-bezier(0.8, 0.1, 0.2, 0.9);
            z-index: 0;
          }
          .slark-halden-cta:hover .cta-fill,
          .slark-halden-cta:focus-visible .cta-fill {
            transform: translateY(-50%) scale(11);
          }
          .slark-halden-cta:hover .cta-arrow {
            transform: translateX(3px);
          }
        `}</style>

        <div className="relative mx-auto flex h-[78px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:h-[86px] sm:px-8 lg:px-[5vw]">
          {/* Left: Brand Logo */}
          <a
            href={documentation ? "/" : "/#topo"}
            onClick={(e) => {
              setOpen(false)
              onLogoClick?.(e)
            }}
            aria-label="Slark, início"
            className="relative z-10 flex shrink-0 items-center py-2 focus:outline-none"
          >
            <img
              src="/landing/logo.svg"
              alt="Slark"
              width={106}
              height={22}
              className="h-5 w-auto sm:h-[22px]"
            />
          </a>

          {/* Center: Halden Black Pill Nav with Sliding Blue Indicator (Desktop >= 1024px) */}
          <nav
            aria-label="Navegação principal"
            className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
          >
            <ul
              ref={listRef}
              onMouseLeave={() => setHoveredIndex(null)}
              className="relative flex items-center rounded-full border border-white/12 bg-[#080708] p-1 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
            >
              {/* Sliding Blue Pill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[#2E5BFF] transition-all duration-300"
                style={{
                  width: indicator.width,
                  transform: `translate3d(${indicator.left}px, 0, 0)`,
                  opacity: indicator.ready ? 1 : 0,
                  transitionTimingFunction: "cubic-bezier(0.2, 1, 0.3, 1)",
                }}
              />

              {NAV_LINKS.map((link, idx) => {
                const isSelected = currentIndex === idx
                return (
                  <li key={link.href} className="relative z-10">
                    <a
                      ref={(el) => {
                        itemRefs.current[idx] = el
                      }}
                      href={link.href}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onFocus={() => setHoveredIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                      className={`inline-flex h-[42px] items-center rounded-full px-5 text-sm font-medium leading-none transition-colors duration-200 ${
                        isSelected ? "text-white" : "text-white/70 hover:text-white"
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* Right: Controls (Entrar pill + Halden expanding-blue CTA + Mobile Toggle) */}
          <div className="relative z-10 flex items-center gap-3">
            {/* Secondary app login pill (Desktop & Tablet) */}
            <a
              href="/login"
              className={`hidden h-[48px] items-center justify-center rounded-full border px-5 text-sm font-medium transition-colors duration-200 sm:inline-flex ${
                open
                  ? "border-white/40 text-white hover:bg-white hover:text-[#2E5BFF]"
                  : "border-white/25 bg-[#080708]/55 text-white backdrop-blur-md hover:border-white hover:bg-white hover:text-[#080708]"
              }`}
            >
              Entrar
            </a>

            {/* Halden Signature CTA Pill: dark pill with expanding blue circle + arrow */}
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              aria-label="Agendar demo"
              className="slark-halden-cta hidden h-[48px] items-center gap-3.5 rounded-full border border-white/15 bg-[#080708] pl-5 pr-1.5 text-sm font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.4)] md:inline-flex"
            >
              <span aria-hidden="true" className="cta-fill" />
              <span className="relative z-10 leading-none">Agendar demo</span>
              <span className="relative z-10 flex h-[38px] w-[38px] items-center justify-center rounded-full text-white">
                <ArrowRight className="cta-arrow h-4 w-4 transition-transform duration-300" />
              </span>
            </a>

            {/* Mobile / Tablet Circular Menu Toggle (<1024px) */}
            <button
              type="button"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              aria-expanded={open}
              aria-controls="slark-halden-mobile-menu"
              onClick={() => setOpen((value) => !value)}
              className={`inline-flex h-[48px] w-[48px] items-center justify-center rounded-full transition-colors duration-300 lg:hidden ${
                open
                  ? "bg-white text-[#2E5BFF]"
                  : "border border-white/15 bg-[#080708] text-white"
              }`}
            >
              {open ? (
                <X className="h-5 w-5" />
              ) : (
                <span className="flex flex-col gap-1.5">
                  <span className="block h-[1.5px] w-5 bg-white" />
                  <span className="block h-[1.5px] w-5 bg-white" />
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Halden-style Full-Screen Blue Overlay Menu (<1024px) */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="slark-halden-mobile-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.45, ease: [0.77, 0, 0.175, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#2E5BFF] px-6 pt-28 pb-10 text-white lg:hidden"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
          >
            <nav aria-label="Menu mobile" className="mt-4 flex flex-col">
              {MOBILE_LINKS.map((link, idx) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + idx * 0.045, duration: 0.35 }}
                  className="group flex items-center justify-between border-t border-white/25 py-4 text-3xl font-medium tracking-[-0.03em] text-white transition-opacity hover:opacity-100 sm:text-4xl"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-6 w-6 opacity-60 transition-transform duration-300 group-hover:rotate-45 group-hover:opacity-100" />
                </motion.a>
              ))}
            </nav>

            <div className="border-t border-white/25 pt-6">
              <a
                href={WHATSAPP_DEMO}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#080708] px-6 py-4 text-sm font-semibold text-white"
              >
                Agendar demo pelo WhatsApp
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <div className="mt-5 flex items-center justify-between text-xs font-medium text-white/80">
                <a href="https://slark.site" target="_blank" rel="noreferrer">
                  slark.site ↗
                </a>
                <a href="https://instagram.com/larkedu" target="_blank" rel="noreferrer">
                  @larkedu ↗
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

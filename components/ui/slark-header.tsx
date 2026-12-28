import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, Menu, X } from "lucide-react"

const WHATSAPP_DEMO =
  "https://wa.me/5511945699915?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20M%C3%A9todo%20Slark%20para%20minha%20escola."

const NAV_LINKS = [
  { href: "/#metodo", label: "Método" },
  { href: "/#runaway", label: "Runaway" },
  { href: "/#slark-live", label: "Slark Live" },
  { href: "/#dashboard", label: "Dashboard" },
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

  useEffect(() => {
    const onScroll = () => {
      const next =
        Math.max(
          window.scrollY || 0,
          document.documentElement?.scrollTop || 0,
          document.body?.scrollTop || 0
        ) > 36
      setScrolled(next)
      if (next) setOpen(false)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true, capture: true })
    return () => window.removeEventListener("scroll", onScroll, true)
  }, [])

  return (
    <header
      data-documentation={documentation ? "true" : "false"}
      className="slark-liquid-header fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false)
      }}
    >
      <style>{`
        .slark-liquid-header {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
          color: #ffffff;
        }
        .slark-liquid-header .slh-glass {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.16) 0%,
            rgba(255, 255, 255, 0.06) 48%,
            rgba(255, 255, 255, 0.12) 100%
          ), rgba(8, 12, 16, 0.38);
          backdrop-filter: blur(28px) saturate(185%);
          -webkit-backdrop-filter: blur(28px) saturate(185%);
          border: 1px solid rgba(255, 255, 255, 0.24);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.42),
            inset 0 -1px 0 rgba(255, 255, 255, 0.08),
            0 16px 42px rgba(0, 0, 0, 0.3);
        }
        .slark-liquid-header .slh-glass-strong {
          background: linear-gradient(
            140deg,
            rgba(255, 255, 255, 0.22) 0%,
            rgba(255, 255, 255, 0.08) 52%,
            rgba(255, 255, 255, 0.16) 100%
          ), rgba(8, 12, 16, 0.5);
          backdrop-filter: blur(34px) saturate(200%);
          -webkit-backdrop-filter: blur(34px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.34);
          box-shadow:
            inset 0 1.5px 0 rgba(255, 255, 255, 0.52),
            inset 0 -1px 0 rgba(255, 255, 255, 0.12),
            0 22px 54px rgba(0, 0, 0, 0.4);
        }
        .slark-liquid-header .slh-btn-glass {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.2) 0%,
            rgba(255, 255, 255, 0.08) 100%
          ), rgba(8, 12, 16, 0.28);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4);
          transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease;
        }
        .slark-liquid-header .slh-btn-glass:hover {
          transform: translateY(-1px);
          border-color: rgba(255, 255, 255, 0.55);
          background: rgba(255, 255, 255, 0.22);
        }
        .slark-liquid-header .slh-btn-primary {
          background: linear-gradient(180deg, #ffffff 0%, #e7ecf2 100%);
          color: #090d14;
          border: 1px solid rgba(255, 255, 255, 0.9);
          box-shadow: inset 0 1px 0 #ffffff, 0 10px 28px rgba(0, 0, 0, 0.32);
        }
      `}</style>

      <div className="mx-auto flex max-w-5xl items-center justify-center gap-2.5">
        {/* Pílula principal: Logo + Links + Agendar demo */}
        <div
          className={`flex items-center gap-4 rounded-full py-1.5 pl-5 pr-1.5 transition-all duration-300 sm:gap-6 sm:pl-6 ${
            scrolled ? "slh-glass-strong" : "slh-glass"
          }`}
        >
          <a
            href={documentation ? "/" : "/#topo"}
            onClick={onLogoClick}
            aria-label="Slark, início"
            className="flex shrink-0 items-center focus:outline-none"
          >
            <img
              src="/landing/logo.svg"
              alt="Slark"
              width={96}
              height={20}
              className="h-[18px] w-auto sm:h-5"
            />
          </a>

          <nav aria-label="Navegação principal" className="hidden items-center gap-5 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[13px] font-medium text-white/85 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <a
            href={WHATSAPP_DEMO}
            target="_blank"
            rel="noreferrer"
            className="slh-btn-glass hidden items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium md:inline-flex"
          >
            Agendar demo
            <ArrowRight className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="slark-mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="slh-btn-glass inline-flex h-9 w-9 items-center justify-center rounded-full text-white md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Pílula separada: Entre no app */}
        <a
          href="/login"
          className={`hidden shrink-0 items-center justify-center rounded-full px-6 py-3 text-[13px] font-medium text-white transition-all hover:bg-white/20 md:inline-flex ${
            scrolled ? "slh-glass-strong" : "slh-glass"
          }`}
        >
          Entre no app
        </a>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="slark-mobile-menu"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="slh-glass-strong mx-auto mt-3 max-w-md rounded-3xl p-4 md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium text-white/90 transition-colors hover:bg-white/15"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-white/15 pt-3">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="slh-btn-glass inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"
                >
                  Agendar demo
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/login"
                  className="slh-btn-primary rounded-full px-4 py-2.5 text-center text-sm font-semibold"
                >
                  Entre no app
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

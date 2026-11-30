'use client'

import { useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { spring } from '@/lib/motion'
import { useFocusTrap } from '@/lib/use-focus-trap'
import { useCart, useLocale } from '@/components/providers'
import { Logo } from '@/components/logo'
import type { Locale } from '@/lib/i18n'
import { NAV } from '@/lib/nav'

const LOCALE_OPTIONS: { value: Locale; label: string }[] = [
  { value: 'uk', label: 'УКР' },
  { value: 'en', label: 'EN' },
]

function LocaleSwitch() {
  const { locale, setLocale } = useLocale()
  // Per instance: the header and menu copies must not trade the pill between them.
  const pillId = useId()
  return (
    <div
      role="group"
      aria-label="Мова / Language"
      className="relative inline-flex items-center rounded-full border border-ink/15 p-0.5"
    >
      {LOCALE_OPTIONS.map((opt) => {
        const active = locale === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setLocale(opt.value)}
            aria-pressed={active}
            className={cn(
              'relative z-10 rounded-full px-3 py-1 text-xs font-medium transition-colors',
              active ? 'text-surface' : 'text-ink-soft hover:text-ink',
            )}
          >
            {active && (
              <m.span
                layoutId={pillId}
                // Measure on locale change only: navigation re-renders the sticky
                // header mid scroll-to-top, which flew the pill in from the old offset.
                layoutDependency={locale}
                transition={spring.settle}
                className="absolute inset-0 -z-10 rounded-full bg-ink"
              />
            )}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

function CartButton() {
  const { count, open, bump } = useCart()
  const { t } = useLocale()
  const reduced = useReducedMotion()
  return (
    <m.button
      type="button"
      onClick={open}
      whileTap={{ scale: 0.97 }}
      transition={spring.snap}
      aria-label={`${t.nav.cart}${count ? `, ${count}` : ''}`}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-alt"
    >
      <ShoppingBag className="size-5" strokeWidth={1.75} aria-hidden="true" />
      <AnimatePresence>
        {count > 0 && (
          <m.span
            key={bump}
            // Two keyframes only — springs reject a 1 → 1.3 → 1 sequence. The
            // `key={bump}` remount replays this on every add, so overshooting
            // from 1.3 down to 1 still reads as the pop the guidelines ask for.
            initial={reduced ? false : { scale: 1.3 }}
            animate={reduced ? {} : { scale: 1 }}
            transition={spring.snap}
            className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-surface tabular-nums"
          >
            {count}
          </m.span>
        )}
      </AnimatePresence>
    </m.button>
  )
}

export function Header() {
  const { t } = useLocale()
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const [instantExit, setInstantExit] = useState(false)
  // A menu link closes the menu only once the new route renders: fading it out
  // on tap showed it ghosting over whichever page was underneath.
  if (menuPath !== null && menuPath !== pathname) {
    setMenuPath(null)
    setInstantExit(true)
  }
  const menuOpen = menuPath !== null
  const closeMenu = () => setMenuPath(null)
  const closeIfCurrent = (href: string) => {
    if (href === pathname) closeMenu()
  }
  const menuRef = useFocusTrap<HTMLDivElement>(menuOpen, closeMenu)

  const nav = NAV.map((item) => ({ href: item.href, label: t.nav[item.key] }))

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <>
    <header
      className={cn(
        'sticky top-0 z-50 bg-surface/80 backdrop-blur-md transition-[border-color,box-shadow] duration-300',
        scrolled ? 'border-b border-hairline' : 'border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Головна навігація">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                  active ? 'text-ink' : 'text-ink-soft hover:text-ink hover:bg-surface-alt',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <LocaleSwitch />
          </div>
          <CartButton />
          <button
            type="button"
            onClick={() => {
              setInstantExit(false)
              setMenuPath(pathname)
            }}
            aria-label={t.nav.menu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-alt md:hidden"
          >
            <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>

    {/* Outside <header>: its backdrop-filter would become the containing block
        for this fixed overlay, shrinking inset-0 to the 64px header bar. */}
    <AnimatePresence custom={instantExit}>
        {menuOpen && (
          <m.div
            ref={menuRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
            custom={instantExit}
            variants={{
              hidden: { opacity: 0 },
              shown: { opacity: 1, transition: { duration: 0.2 } },
              exit: (instant: boolean) => ({ opacity: 0, transition: { duration: instant ? 0 : 0.2 } }),
            }}
            initial="hidden"
            animate="shown"
            exit="exit"
            className="fixed inset-0 z-[56] flex flex-col bg-surface md:hidden"
          >
            <div className="flex h-16 items-center justify-between px-4">
              <Logo onClick={() => closeIfCurrent('/')} />
              <button
                type="button"
                onClick={closeMenu}
                aria-label={t.nav.close}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-alt"
              >
                <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <m.nav
              className="flex flex-1 flex-col gap-2 px-6 pt-6"
              aria-label="Мобільна навігація"
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }}
            >
              {nav.map((item) => (
                <m.div
                  key={item.href}
                  variants={{
                    hidden: { opacity: 0, y: 16 },
                    visible: { opacity: 1, y: 0, transition: spring.settle },
                  }}
                >
                  <Link
                    href={item.href}
                    onClick={() => closeIfCurrent(item.href)}
                    className="block py-2 text-3xl font-semibold tracking-[-0.02em] text-ink"
                  >
                    {item.label}
                  </Link>
                </m.div>
              ))}
            </m.nav>
            <div className="flex items-center justify-between border-t border-hairline px-6 py-5">
              <LocaleSwitch />
            </div>
          </m.div>
        )}
    </AnimatePresence>
    </>
  )
}

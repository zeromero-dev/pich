'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useLocale } from '@/components/providers'
import { useConsent } from '@/components/consent'
import { Logo } from '@/components/logo'
import { NAV } from '@/lib/nav'
import { CONTACTS } from '@/lib/contacts'

/* lucide-react 1.x removed brand icons; this replicates the old Instagram glyph. */
export function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

const SOCIALS = [
  { href: CONTACTS.instagramUrl, label: 'Instagram', Icon: InstagramIcon },
]

export function Footer() {
  const { t } = useLocale()
  const { enabled, reopen } = useConsent()
  const year = new Date().getFullYear()

  const nav = NAV.map((item) => ({ href: item.href, label: t.nav[item.key] }))

  // Funder marks keep their brand colors (donor visibility) — the one colored
  // UI element besides photography. Heights preserve the composite's ratios.
  const funders = [
    { src: '/images/sponsors/ucord.png', width: 366, height: 170, alt: t.footer.funding.ucord, className: 'h-10 md:h-14' },
    { src: '/images/sponsors/swiss.png', width: 439, height: 199, alt: t.footer.funding.swiss, className: 'h-12 md:h-16' },
    { src: '/images/sponsors/niras.png', width: 325, height: 101, alt: t.footer.funding.niras, className: 'h-6 md:h-8' },
  ]

  return (
    <footer className="mt-24 bg-surface-alt">
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Logo showWordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft text-pretty">
              {t.footer.tagline}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">{t.footer.visit}</h3>
            <address className="mt-3 text-sm leading-relaxed text-ink-soft not-italic">
              {t.footer.street}
              <br />
              {t.footer.city}
              <br />
              <a href={`mailto:${CONTACTS.email}`} className="hover:text-ink">
                {CONTACTS.email}
              </a>
            </address>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">{t.footer.hours}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {t.footer.hoursValue}
            </p>
            <h3 className="mt-6 text-sm font-semibold text-ink">{t.footer.follow}</h3>
            <div className="mt-3 flex gap-2">
              {SOCIALS.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-surface hover:text-ink"
                >
                  <Icon className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink">{t.footer.nav}</h3>
            <ul className="mt-3 space-y-2">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-ink-soft transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-sm font-semibold text-ink">{t.footer.customers}</h3>
            <ul className="mt-3 space-y-2">
              {(
                [
                  { href: '/delivery', label: t.footer.delivery },
                  { href: '/returns', label: t.footer.returns },
                  { href: '/privacy', label: t.footer.privacy },
                ] as const
              ).map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-sm text-ink-soft transition-colors hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
              {enabled && (
                <li>
                  <button
                    type="button"
                    onClick={reopen}
                    className="text-sm text-ink-soft transition-colors hover:text-ink"
                  >
                    {t.footer.cookieSettings}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-hairline pt-8">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {funders.map((f) => (
              <img
                key={f.src}
                src={f.src}
                alt={f.alt}
                width={f.width}
                height={f.height}
                loading="lazy"
                className={cn('w-auto', f.className)}
              />
            ))}
          </div>
          <p className="mt-5 max-w-2xl text-xs leading-relaxed text-ink-soft text-pretty">
            {t.footer.funding.disclaimer}
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Простір Піч. {t.footer.rights}</p>
          <p>Made in Ukraine</p>
        </div>
      </div>
    </footer>
  )
}

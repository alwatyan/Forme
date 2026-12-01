import Link from 'next/link'

import { isVisibleBrand } from '@/lib/brands'
import type { Dictionary, Locale } from '@/lib/i18n'
import type { Setting } from '@/payload-types'

import { Wordmark } from './Wordmark'

export function Footer({ lang, t, settings }: { lang: Locale; t: Dictionary; settings: Setting }) {
  return (
    <footer className="footer">
      <div className="footer__cols">
        {isVisibleBrand('forme') && (
          <div>
            <Link href={`/${lang}/forme`} className="footer__brand">
              <Wordmark brand="forme" />
            </Link>
            <p className="muted">{settings.formeTagline || t.formeLine}</p>
            {settings.formeInstagram && (
              <a href={settings.formeInstagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            )}
          </div>
        )}
        <div>
          <Link href={`/${lang}/sienna`} className="footer__brand">
            <Wordmark brand="sienna" />
          </Link>
          <p className="muted">{settings.sienaTagline || t.sienaLine}</p>
          {settings.sienaInstagram && (
            <a href={settings.sienaInstagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
          )}
        </div>
        <div>
          <span className="eyebrow">{t.contact}</span>
          {settings.whatsapp && (
            <a
              href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
          )}
          {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
        </div>
      </div>
      <div className="footer__bottom muted">
        <span>© {new Date().getFullYear()} Sienna</span>
        <span className="footer__credit">
          Developed by{' '}
          <a href="https://www.multitude.studio/" target="_blank" rel="noreferrer">
            multitude studio
          </a>
        </span>
      </div>
    </footer>
  )
}

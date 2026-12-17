import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ClerkProvider } from '@clerk/nextjs';
import { appBodyStyle } from '@/components/app/chrome';
import { BrandMark } from '@/components/app/brand-mark';
import { AppThemeProvider, ThemeSwitcher } from '@/components/app/theme-provider';
import { THEME_INIT_SCRIPT } from '@/components/app/theme';
import { getAppBranding, getBrandingCss } from '@/server/branding';
import '@fontsource-variable/instrument-sans/standard.css';
import '@fontsource/dm-mono/latin-400.css';
import './globals.css';

export function generateMetadata(): Metadata {
  const branding = getAppBranding();

  return {
    title: branding.title,
    description: branding.description,
    other: { 'page-type': 'software', 'site-kind': 'software' },
    icons: branding.faviconUrl ? { icon: branding.faviconUrl } : undefined,
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  const branding = getAppBranding();
  const brandingCss = getBrandingCss(branding);
  const body = (
    <AppThemeProvider>
      <header className="nav">
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="wrap nav__bar">
          <Link className="nav__logo" href="/">
            <BrandMark branding={branding} />
          </Link>
          <ThemeSwitcher />
        </div>
      </header>
      {children}
    </AppThemeProvider>
  );

  return (
    <html lang="en" data-type="software" data-buttons="pill" className="m-enter" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {brandingCss && <style>{brandingCss}</style>}
      </head>
      <body style={appBodyStyle}>
        {process.env['AUTH_PROVIDER'] === 'clerk' ? (
          <ClerkProvider>{body}</ClerkProvider>
        ) : (
          body
        )}
      </body>
    </html>
  );
}

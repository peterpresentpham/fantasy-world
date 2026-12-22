import type { Metadata } from 'next';
import {
  Be_Vietnam_Pro,
  EB_Garamond,
  Fira_Code,
  Geist,
  IM_Fell_English,
  JetBrains_Mono,
  MedievalSharp,
} from 'next/font/google';
import { type ReactNode } from 'react';
import MapLayout from 'src/components/MapLayout';
import { APP_NAME, siteMetadata } from 'src/configs/constance';
import { cn } from 'src/lib/utils';
import '../src/styles/globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
const firaCode = Fira_Code({ subsets: ['latin'] });

const fellEnglish = IM_Fell_English({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-fell',
});

const medievalSharp = MedievalSharp({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-medieval',
});

// The fonts above have no Vietnamese letters. These stand in for them in Vietnamese only
// (globals.css), and are not preloaded, so English pages never download them.
const vietnameseSans = Be_Vietnam_Pro({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin', 'vietnamese'],
  variable: '--font-vn-sans',
  preload: false,
});

const vietnameseSerif = EB_Garamond({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-vn-serif',
  preload: false,
});

const vietnameseMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-vn-mono',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteMetadata.url),
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: siteMetadata.description,
  applicationName: siteMetadata.siteName,
  keywords: siteMetadata.keywords,
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: siteMetadata.icon, sizes: 'any' },
    ],
  },
  openGraph: {
    title: siteMetadata.title,
    description: siteMetadata.description,
    url: siteMetadata.url,
    siteName: siteMetadata.siteName,
    type: 'website',
    images: [siteMetadata.image],
  },
  twitter: {
    card: 'summary_large_image',
    site: `@${siteMetadata.twitterHandle}`,
    title: siteMetadata.title,
    description: siteMetadata.description,
    images: [siteMetadata.image],
  },
};

interface TProps {
  children: ReactNode;
}

// Sets the saved theme and language before the first paint, so a parchment visitor never sees the
// dark page and a Vietnamese one gets fonts with Vietnamese letters from the start. The language
// rule is the one in uiStore: the visitor's choice, else the browser's first language.
const THEME_SCRIPT = [
  'try{',
  'var d=document.documentElement;',
  'var t=JSON.parse(localStorage.getItem("ui-state")||"{}").state||{};',
  'if(t.theme==="parchment")d.dataset.theme="parchment";',
  'var l=t.chosenLocale==="vi"||t.chosenLocale==="en"?t.chosenLocale:',
  '((navigator.languages&&navigator.languages[0])||"").toLowerCase().indexOf("vi")===0?"vi":"en";',
  'd.dataset.locale=l;d.lang=l',
  '}catch(e){}',
].join('');

export default function RootLayout({ children }: TProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        'font-sans',
        geist.variable,
        fellEnglish.variable,
        medievalSharp.variable,
        vietnameseSans.variable,
        vietnameseSerif.variable,
        vietnameseMono.variable
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={cn('flex min-h-full flex-col antialiased', firaCode.className)}>
        <MapLayout>{children}</MapLayout>
      </body>
    </html>
  );
}

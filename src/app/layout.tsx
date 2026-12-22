import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "./globals.css";
import "@/vendor/glisse/styles.css";

export const metadata: Metadata = {
  title: "LOPE",
  description: "LOPE — мессенджер для личных разговоров",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

// Applies the saved theme and text size before first paint.
const bootScript = `(function(){try{if(/; wv\\)/.test(navigator.userAgent)||window.Capacitor)document.documentElement.classList.add('native');var s=JSON.parse(localStorage.getItem('lope-settings')||'{}');var t=s.theme||'system';if(t==='system'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t);if(s.textSize){document.documentElement.style.setProperty('--msg-size',s.textSize+'px')}if(navigator.userAgentData&&navigator.userAgentData.brands.some(function(b){return /Chrom/.test(b.brand)}))document.documentElement.classList.add('chromium')}catch(e){}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/vendor/liquid-glass-kit.css" />
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
          <filter id="liquid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="7" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="2.5" result="soft" />
            <feDisplacementMap in="SourceGraphic" in2="soft" scale="26" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        {children}
        <Script src="/vendor/liquid-glass.min.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://mindstrat-prospector.vercel.app"),
  title: "Mindstrat Prospector",
  description: "Prospecção de clientes para sites: busca no Maps, mensagens prontas no WhatsApp e resultados.",
  applicationName: "Mindstrat",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/ms-favicon-32.png", sizes: "32x32" }, { url: "/ms-logo-192.png", sizes: "192x192" }],
    shortcut: "/favicon.ico",
    apple: "/ms-apple-180.png",
  },
  openGraph: {
    title: "Mindstrat Prospector",
    description: "Prospecção de clientes para sites.",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
  appleWebApp: { capable: true, title: "Mindstrat", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06103f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("mindstrat:tema");if(t)document.documentElement.dataset.tema=t}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

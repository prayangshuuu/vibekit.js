import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "vibekit.js", template: "%s · vibekit.js" },
  description: "A TypeScript starter for building and shipping your own app.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const theme = 'try{const t=localStorage.getItem("vibekit-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}';
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}</body></html>;
}

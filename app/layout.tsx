import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Credifox — Catálogo de teléfonos",
  description: "Crédito claro. Teléfono nuevo hoy. Catálogo de teléfonos, micas y protectores. Precios solo en tienda.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-white text-ink-900 antialiased">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <Image src="/credifox-logo.png" alt="Credifox" width={140} height={60} priority />
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link href="/" className="hover:text-credifox-600">Catálogo</Link>
              <Link href="/pos" className="hover:text-credifox-600">POS</Link>
              <Link href="/admin" className="hover:text-credifox-600">Admin</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-ink-500">
            <p className="font-semibold text-ink-900">Credifox</p>
            <p>Crédito claro. Teléfono nuevo hoy.</p>
            <p>Precios solo en tienda. Este catálogo no vende en línea.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

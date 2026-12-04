import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { RegistroServiceWorker } from "@/components/registro-service-worker";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "EncajaMatch", template: "%s · EncajaMatch" },
  description: "Prácticas y voluntariados que encajan contigo, con recomendaciones que explican por qué.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster theme="light" />
        <RegistroServiceWorker />
      </body>
    </html>
  );
}

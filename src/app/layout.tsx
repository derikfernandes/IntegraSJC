import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { queueIds } from "@/lib/queue";
import "./globals.css";

export const metadata: Metadata = {
  title: "Integra Intelligence — SJC",
  description:
    "Base de conhecimento estratégica municipal a partir de IEGM, ISO, PPA e planejamento da SEQV.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AppShell queueIds={queueIds()}>{children}</AppShell>
      </body>
    </html>
  );
}

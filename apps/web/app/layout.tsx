import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@/ui/globals.css";
import "@/ui/office-shell.css";
import "@/ui/office-floor.css";

export const metadata: Metadata = {
  title: "Oficina · Mesa editorial",
  description: "Encargos y entregas de tus agentes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}

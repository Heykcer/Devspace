import "./globals.css";
import { Navbar } from "@/components/Navbar.jsx";

export const metadata = {
  title: "DevSpace — Team & Competition Workspace",
  description: "Personal and team workspace for ICPC, IICPC, hackathons, projects, docs, and research.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 text-zinc-950">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}

import "./globals.css";
import { Navbar } from "@/components/Navbar.jsx";

export const metadata = {
  title: "DevSpace — Team & Competition Workspace",
  description: "Personal and team workspace for ICPC, IICPC, hackathons, projects, docs, and research.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">
        <script dangerouslySetInnerHTML={{__html: "try{var t=localStorage.getItem('devspace-theme');document.documentElement.dataset.theme=['light','dark','system'].includes(t)?t:'system';document.documentElement.dataset.sidebar=localStorage.getItem('devspace-sidebar')==='collapsed'?'collapsed':'expanded'}catch(e){}"}} />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Navbar />
        <main id="main-content" className="workspace-main">{children}</main>
      </body>
    </html>
  );
}

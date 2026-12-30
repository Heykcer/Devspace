import "./globals.css";
import { Navbar } from "@/components/Navbar.jsx";
import { ToastProvider } from "@/components/ToastProvider.jsx";

export const metadata = {
  title: "CodeKaisen — Unified Developer Workspace",
  description: "Learn, compete, build and collaborate in one developer workspace.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">
        <script dangerouslySetInnerHTML={{__html: "try{var t=localStorage.getItem('devspace-theme');document.documentElement.dataset.theme=['light','dark','system'].includes(t)?t:'system';document.documentElement.dataset.sidebar=localStorage.getItem('devspace-sidebar')==='collapsed'?'collapsed':'expanded'}catch(e){}"}} />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <ToastProvider>
          <Navbar />
          <main id="main-content" className="workspace-main">{children}</main>
        </ToastProvider>
      </body>
    </html>
  );
}

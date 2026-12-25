import Link from "next/link";

export function BrandLogo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 text-zinc-950 hover:opacity-85 transition-opacity">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="1.75" />
        <path d="M8 8L12 12L8 16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 16H16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
      <span className="font-semibold tracking-tight text-base">DevSpace</span>
    </Link>
  );
}

import Link from "next/link";

export function BrandLogo() {
  return (
    <Link href="/" aria-label="CodeKaisen home" className="inline-flex items-center gap-2.5 text-ink hover:opacity-85 transition-opacity">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="ck-mark">
        <path d="M16 2 30 16 16 30 2 16Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M12 9 5 16l7 7m8-14 7 7-7 7M18 7l-4 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="ck-wordmark">Code<b>Kaisen</b></span>
    </Link>
  );
}

import Image from "next/image";
import Link from "next/link";

const adminLoginHref = "/login?callbackUrl=/admin/dashboard";

const footerLinkClass =
  "text-sm font-medium text-zinc-600 transition-colors hover:text-teal-800";

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200/90 bg-gradient-to-b from-zinc-50 to-white py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 px-4 sm:flex-row sm:items-start sm:px-6">
        <div className="flex max-w-md flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Image
            src="/ummah-jobs-mark.png"
            alt=""
            width={44}
            height={44}
            className="size-11 shrink-0 opacity-95"
          />
          <div>
            <p className="text-sm font-semibold tracking-tight text-zinc-900">
              Ummah Jobs
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-500">
              Purpose-led hiring for Bangladesh — verified employers, structured
              listings, and a mobile-first experience.
            </p>
          </div>
        </div>
        <div className="flex w-full max-w-xs flex-col items-center gap-4 sm:items-end">
          <nav
            className="flex flex-col items-center gap-2 sm:items-end"
            aria-label="Footer"
          >
            <Link href="/terms" className={footerLinkClass}>
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className={footerLinkClass}>
              Privacy Policy
            </Link>
            <Link href={adminLoginHref} className={footerLinkClass}>
              Admin sign in
            </Link>
          </nav>
          <p className="text-center text-xs text-zinc-400 sm:text-right">
            © {new Date().getFullYear()} Ummah Jobs. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

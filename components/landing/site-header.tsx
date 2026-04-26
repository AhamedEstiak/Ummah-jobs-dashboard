import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const adminLoginHref = "/login?callbackUrl=/admin/dashboard";

const navLinkClass =
  "rounded-md px-2.5 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/70 bg-white/90 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:min-h-16 sm:flex-nowrap sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center outline-offset-4 hover:opacity-90"
          aria-label="Ummah Jobs home"
        >
          <Image
            src="/ummah-jobs-lockup.png"
            alt=""
            width={320}
            height={68}
            className="h-11 w-auto sm:h-[52px] sm:max-h-[52px]"
            priority
          />
        </Link>
        <nav
          className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 sm:gap-x-6"
          aria-label="Main"
        >
          <Link href="/terms" className={navLinkClass}>
            Terms
          </Link>
          <Link href="/privacy" className={navLinkClass}>
            Privacy
          </Link>
          <Link
            href={adminLoginHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "border-zinc-200 bg-white/80 text-zinc-800 shadow-sm hover:border-teal-300/80 hover:bg-teal-50/80 hover:text-teal-950",
            )}
          >
            Admin sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

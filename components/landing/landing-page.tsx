import Link from "next/link";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";

import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const adminLoginHref = "/login?callbackUrl=/admin/dashboard";

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-teal-800/90">
      {children}
    </p>
  );
}

function AppStoreCtas() {
  const iosUrl = process.env.NEXT_PUBLIC_IOS_APP_URL?.trim();
  const androidUrl = process.env.NEXT_PUBLIC_ANDROID_APP_URL?.trim();

  if (iosUrl || androidUrl) {
    return (
      <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        {iosUrl ? (
          <a
            href={iosUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 rounded-xl border-0 bg-teal-700 px-6 text-[15px] font-medium text-white shadow-lg shadow-teal-900/15 transition hover:bg-teal-800 hover:shadow-teal-900/25",
            )}
          >
            <Smartphone className="size-4" aria-hidden />
            App Store
          </a>
        ) : null}
        {androidUrl ? (
          <a
            href={androidUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-12 rounded-xl border-zinc-200/90 bg-white/90 px-6 text-[15px] font-medium text-zinc-900 shadow-md shadow-zinc-900/5 transition hover:border-teal-200 hover:bg-teal-50/50",
            )}
          >
            <Smartphone className="size-4" aria-hidden />
            Google Play
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white/70 px-6 py-5 text-center shadow-lg shadow-zinc-900/[0.04] ring-1 ring-white/60 backdrop-blur-sm">
      <p className="text-sm font-semibold text-zinc-900">
        Get the Ummah Jobs mobile app
      </p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-500">
        Search, save, and apply on the go. Store links can be enabled via
        environment variables when your listings are live.
      </p>
    </div>
  );
}

function HeroVisual() {
  return (
    <div
      className="relative mx-auto w-full max-w-md lg:mx-0"
      aria-hidden
    >
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-teal-400/20 via-transparent to-zinc-300/20 blur-2xl" />
      <div className="relative space-y-4 rounded-3xl border border-zinc-200/80 bg-white/80 p-6 shadow-xl shadow-zinc-900/[0.06] ring-1 ring-white/80 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-4">
          <div className="h-2.5 w-24 rounded-full bg-zinc-200" />
          <div className="h-6 w-16 rounded-full bg-teal-100" />
        </div>
        <div className="space-y-3">
          <div className="rounded-xl border border-zinc-100 bg-zinc-50/80 p-4">
            <div className="h-2 w-3/4 max-w-[85%] rounded bg-zinc-200" />
            <div className="mt-3 h-2 w-1/2 rounded bg-zinc-100" />
            <div className="mt-4 flex gap-2">
              <span className="h-6 rounded-md bg-teal-100/80 px-2 text-[10px] leading-6 font-medium text-teal-800">
                Full-time
              </span>
              <span className="h-6 rounded-md bg-zinc-100 px-2 text-[10px] leading-6 font-medium text-zinc-600">
                Dhaka
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-100 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="size-10 shrink-0 rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 opacity-90" />
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <div className="h-2 w-full rounded bg-zinc-200" />
                <div className="h-2 w-4/5 rounded bg-zinc-100" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const featureItems = [
  {
    icon: MapPin,
    title: "Local by design",
    body: "Browse and filter by Bangladesh districts and upazilas — aligned with how people actually search for work.",
  },
  {
    icon: ShieldCheck,
    title: "Verified employers",
    body: "Organizations can complete verification so seekers see which employers have been reviewed.",
  },
  {
    icon: Briefcase,
    title: "Structured jobs",
    body: "Categories, skills, and clear listings help the right candidates find the right openings faster.",
  },
  {
    icon: Users,
    title: "Community-first",
    body: "A professional space that respects dignity in hiring and applying — built for the Ummah in spirit and practice.",
  },
] as const;

const howSteps = [
  {
    step: "01",
    title: "Discover",
    body: "Explore moderated listings with geography and role filters tuned for Bangladesh.",
  },
  {
    step: "02",
    title: "Connect",
    body: "Build a trusted profile or institution presence so both sides know who they are engaging with.",
  },
  {
    step: "03",
    title: "Progress",
    body: "Apply, track, and stay informed — with workflows designed for clarity at every step.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.45]"
          style={{
            backgroundImage: `linear-gradient(to right, rgb(24 24 27 / 0.06) 1px, transparent 1px),
              linear-gradient(to bottom, rgb(24 24 27 / 0.06) 1px, transparent 1px)`,
            backgroundSize: "56px 56px",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_50%_-25%,rgba(13,148,136,0.16),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_100%_0%,rgba(59,130,246,0.06),transparent_45%)]" />
      </div>

      <SiteHeader />

      <main>
        <section className="relative mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="text-center lg:col-span-6 lg:text-left">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/90 px-3.5 py-1.5 text-xs font-medium text-teal-900 shadow-sm shadow-teal-900/5">
                <Sparkles className="size-3.5 shrink-0 text-teal-600" aria-hidden />
                Purpose-led hiring for Bangladesh
              </div>
              <h1 className="text-balance text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.08] lg:text-[2.75rem] lg:leading-[1.06] xl:text-5xl xl:leading-[1.05]">
                Connect trustworthy employers with talented job seekers
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-zinc-500 lg:mx-0">
                Ummah Jobs brings structured profiles, local districts and
                upazilas, and verification together — so your community can hire
                with clarity and confidence.
              </p>
              <div className="mx-auto mt-8 max-w-md lg:mx-0 lg:max-w-lg">
                <AppStoreCtas />
              </div>
              <dl className="mx-auto mt-10 grid max-w-lg grid-cols-1 gap-4 border-t border-zinc-200/80 pt-8 sm:grid-cols-3 lg:mx-0 lg:max-w-none">
                {[
                  ["Local search", "Districts & upazilas"],
                  ["Trust layer", "Employer verification"],
                  ["Quality", "Moderated listings"],
                ].map(([dt, dd]) => (
                  <div key={dt} className="text-center lg:text-left">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                      {dt}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-zinc-800">
                      {dd}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="lg:col-span-6 lg:pl-4">
              <HeroVisual />
            </div>
          </div>
        </section>

        <section
          id="platform"
          className="border-y border-zinc-200/80 bg-white/70 py-16 backdrop-blur-[2px] sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionLabel>Platform</SectionLabel>
            <h2 className="mx-auto max-w-2xl text-center text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              Built for real hiring workflows
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-zinc-500">
              From discovery to application, every screen is designed for clarity
              — whether you are scaling a team or taking the next step in your
              career.
            </p>
            <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {featureItems.map(({ icon: Icon, title, body }) => (
                <li
                  key={title}
                  className="group relative flex flex-col rounded-2xl border border-zinc-200/90 bg-gradient-to-b from-white to-zinc-50/80 p-6 shadow-sm transition duration-300 hover:border-teal-200/70 hover:shadow-md hover:shadow-zinc-900/[0.04]"
                >
                  <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-teal-100/80 text-teal-800 ring-1 ring-teal-900/5 transition group-hover:from-teal-100 group-hover:to-teal-50">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="text-base font-semibold tracking-tight text-zinc-950">
                    {title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600">
                    {body}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <SectionLabel>How it works</SectionLabel>
          <h2 className="mx-auto max-w-2xl text-center text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
            A clear path from browse to apply
          </h2>
          <ol className="mt-14 grid gap-8 md:grid-cols-3 md:gap-6">
            {howSteps.map(({ step, title, body }) => (
              <li
                key={step}
                className="relative rounded-2xl border border-zinc-200/90 bg-white p-8 pt-10 shadow-sm"
              >
                <span className="absolute left-8 top-0 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white text-xs font-bold tracking-tight text-teal-700 shadow-sm">
                  {step}
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-zinc-950">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-zinc-200/80 bg-zinc-50/80 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionLabel>Audience</SectionLabel>
            <h2 className="mx-auto max-w-2xl text-center text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              One platform, two journeys
            </h2>
            <div className="mt-14 grid gap-6 lg:grid-cols-2 lg:gap-8">
              <div className="flex flex-col rounded-3xl border border-zinc-200/90 bg-gradient-to-b from-white via-white to-zinc-50/90 p-8 shadow-lg shadow-zinc-900/[0.04] ring-1 ring-white/80 sm:p-10">
                <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500/15 to-teal-700/10 text-teal-800 ring-1 ring-teal-900/5">
                  <Users className="size-6" aria-hidden />
                </div>
                <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
                  Job seekers
                </h3>
                <p className="mt-3 leading-relaxed text-zinc-600">
                  Create a profile, explore moderated listings, save jobs, and
                  track applications — with notifications when things move
                  forward.
                </p>
                <ul className="mt-8 space-y-3 text-sm text-zinc-700">
                  {[
                    "Tailored discovery for your area and skills",
                    "Transparent view of employer verification status",
                    "Apply with context the employer can trust",
                  ].map((item) => (
                    <li key={item} className="flex gap-3">
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-teal-600"
                        aria-hidden
                      />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col rounded-3xl border border-zinc-200/90 bg-gradient-to-b from-white via-white to-zinc-50/90 p-8 shadow-lg shadow-zinc-900/[0.04] ring-1 ring-white/80 sm:p-10">
                <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500/15 to-teal-700/10 text-teal-800 ring-1 ring-teal-900/5">
                  <Building2 className="size-6" aria-hidden />
                </div>
                <h3 className="text-xl font-semibold tracking-tight text-zinc-950">
                  Employers and institutions
                </h3>
                <p className="mt-3 leading-relaxed text-zinc-600">
                  Publish roles, review applicants, and grow your team with a
                  flow that supports verification and responsible hiring.
                </p>
                <ul className="mt-8 space-y-3 text-sm text-zinc-700">
                  {[
                    "Institution profiles and job management in one place",
                    "Verification pathway for organizational trust",
                    "Moderation-aligned listings for quality job posts",
                  ].map((item) => (
                    <li key={item} className="flex gap-3">
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-teal-600"
                        aria-hidden
                      />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden border-t border-white/10 bg-gradient-to-br from-teal-950 via-teal-900 to-zinc-900 py-14 text-teal-50 sm:py-16">
          <div className="pointer-events-none absolute inset-0 opacity-30">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(to right, rgb(255 255 255 / 0.04) 1px, transparent 1px),
                  linear-gradient(to bottom, rgb(255 255 255 / 0.04) 1px, transparent 1px)`,
                backgroundSize: "40px 40px",
              }}
            />
          </div>
          <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 text-center sm:px-6 md:flex-row md:justify-between md:gap-10 md:text-left">
            <div className="max-w-xl space-y-3 md:pr-8">
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Quality listings, thoughtful oversight
              </h2>
              <p className="text-sm leading-relaxed text-teal-100/90 sm:text-base">
                Jobs and institutions are supported by verification and
                moderation workflows — so the directory stays accurate,
                respectful, and useful for everyone in the ecosystem.
              </p>
            </div>
            <Link
              href={adminLoginHref}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 shrink-0 rounded-xl border-0 bg-white px-7 text-[15px] font-medium text-teal-950 shadow-lg shadow-black/20 transition hover:bg-teal-50",
              )}
            >
              Staff admin console
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

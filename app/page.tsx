import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { LandingPage } from "@/components/landing/landing-page";
import { authOptions } from "@/lib/auth/options";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    redirect("/admin/dashboard");
  }
  return <LandingPage />;
}

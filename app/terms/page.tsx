import type { Metadata } from "next";

import { LegalPageLayout } from "@/components/landing/legal-page-layout";
import { TermsOfServiceContent } from "@/components/landing/terms-of-service-content";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms governing use of Ummah Jobs in Bangladesh — eligibility, acceptable use, liability, and governing law.",
};

export default function TermsPage() {
  return (
    <LegalPageLayout title="Terms & Conditions" lastUpdated="26 April 2026">
      <TermsOfServiceContent />
    </LegalPageLayout>
  );
}

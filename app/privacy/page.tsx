import type { Metadata } from "next";

import { LegalPageLayout } from "@/components/landing/legal-page-layout";
import { PrivacyPolicyContent } from "@/components/landing/privacy-policy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Ummah Jobs collects and uses personal data for users in Bangladesh, including rights and retention.",
};

export default function PrivacyPage() {
  return (
    <LegalPageLayout title="Privacy Policy" lastUpdated="26 April 2026">
      <PrivacyPolicyContent />
    </LegalPageLayout>
  );
}

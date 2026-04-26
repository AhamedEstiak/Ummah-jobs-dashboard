import type { ReactNode } from "react";

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-t border-zinc-200/80 pt-8">
      <h2 className="scroll-mt-24 text-base font-semibold text-zinc-950">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PrivacyPolicyContent() {
  const legalEmail = process.env.NEXT_PUBLIC_LEGAL_EMAIL?.trim();

  return (
    <>
      <p className="text-zinc-600">
        This Privacy Policy explains how Ummah Jobs (&quot;we&quot;,
        &quot;us&quot;, &quot;our&quot;) collects, uses, stores, and shares
        personal information when you use our websites, web dashboards, mobile
        applications, and related services (the &quot;Service&quot;), with
        particular attention to users located in or directed at Bangladesh.
      </p>
      <p className="text-zinc-600">
        This Policy is designed to align with expectations under Bangladesh law,
        including the evolving framework for personal data protection (such as
        the Personal Data Protection Ordinance, 2025, and related instruments,
        where and to the extent they apply to us) and other applicable statutes
        (including the Cyber Security Act, 2023, and the Information and
        Communication Technology Act, 2006, as amended from time to time, where
        relevant). It is not legal advice; consult your own advisers for specific
        compliance questions.
      </p>

      <Section title="1. Data controller">
        <p>
          The entity operating the Service for your region is the data controller
          (or equivalent role under local law) for personal information processed
          through the Service, unless we state otherwise for a specific program
          (for example a co-branded initiative).
        </p>
      </Section>

      <Section title="2. What we collect">
        <p>Depending on how you use the Service, we may process:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account and identity data:</strong> name, email address,
            phone number, password hashes, role (for example job seeker, employer,
            administrator), and security-related logs.
          </li>
          <li>
            <strong>Profile and employment data:</strong> CV or resume details,
            skills, education, work history, preferences, district and upazila or
            other location selections, and similar fields you choose to provide.
          </li>
          <li>
            <strong>Employer and institution data:</strong> organization name,
            description, verification-related documents or references you submit,
            job listing content, and contact channels you add to postings.
          </li>
          <li>
            <strong>Application data:</strong> applications, messages, and status
            updates exchanged through hiring workflows.
          </li>
          <li>
            <strong>Technical and usage data:</strong> IP address, device type,
            app or browser version, approximate region derived from IP, cookies
            or similar identifiers, and diagnostic or performance logs.
          </li>
        </ul>
        <p>
          We do not knowingly require sensitive categories of data (such as health
          data) for core features; please avoid uploading such information unless a
          specific feature clearly requires it and you choose to proceed.
        </p>
      </Section>

      <Section title="3. Why we use personal information">
        <p>We process personal information to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Provide, secure, and improve the Service;</li>
          <li>Create and manage accounts and authenticate users;</li>
          <li>Show relevant jobs, profiles, and employer information;</li>
          <li>Operate verification, moderation, and safety processes;</li>
          <li>Communicate service updates, security notices, and support responses;</li>
          <li>Meet legal, regulatory, and law-enforcement requirements in Bangladesh
            or elsewhere where we are subject to jurisdiction;</li>
          <li>Analyze aggregated or de-identified usage trends.</li>
        </ul>
        <p>
          Where Bangladesh law requires a legal basis, we rely on combinations of
          contract (providing the Service you request), legitimate interests (such as
          fraud prevention and product improvement, balanced against your rights),
          consent where we ask for it (for example optional marketing), and legal
          obligation where applicable.
        </p>
      </Section>

      <Section title="4. How we share information">
        <p>We may share personal information with:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Other users of the Service,</strong> as directed by the
            product (for example an employer seeing an applicant&apos;s submitted
            profile, or a seeker seeing non-confidential employer information).
          </li>
          <li>
            <strong>Service providers</strong> who host infrastructure, deliver
            email or push notifications, or support security and analytics, under
            confidentiality and processing terms.
          </li>
          <li>
            <strong>Authorities</strong> when we believe in good faith that
            disclosure is required by Bangladesh law or lawful requests, or to
            protect rights, safety, and integrity.
          </li>
          <li>
            <strong>Professional advisers</strong> (such as lawyers or auditors)
            where necessary.
          </li>
          <li>
            <strong>Business transfers:</strong> a successor in a merger,
            acquisition, or asset sale, subject to appropriate safeguards.
          </li>
        </ul>
        <p>We do not sell your personal information in the conventional sense.</p>
      </Section>

      <Section title="5. Bangladesh and cross-border processing">
        <p>
          Our systems may be operated using servers or subprocessors located in
          Bangladesh and/or other countries. Where personal data is transferred
          outside Bangladesh, we take steps consistent with applicable law (such as
          contractual safeguards or adequacy assessments) where those mechanisms
          are available and required.
        </p>
      </Section>

      <Section title="6. Retention">
        <p>
          We retain information for as long as your account is active, as needed to
          provide the Service, and as required to resolve disputes, enforce our
          agreements, and meet legal, tax, and regulatory record-keeping obligations
          in Bangladesh or other applicable jurisdictions. Retention periods may vary
          by data category; we may de-identify or aggregate information where
          ongoing retention is not necessary.
        </p>
      </Section>

      <Section title="7. Security">
        <p>
          We implement technical and organizational measures appropriate to the risk,
          such as access controls, encryption in transit where supported, and
          monitoring. No online service is completely secure; please use a strong,
          unique password and protect your devices.
        </p>
      </Section>

      <Section title="8. Your rights">
        <p>
          Subject to conditions and exceptions under applicable Bangladesh law (and
          any regulations or guidance issued under the Personal Data Protection
          Ordinance, 2025, or successor rules), you may have rights to access,
          correct, update, or delete certain personal information, to withdraw
          consent where processing is consent-based, and to object to or restrict
          certain processing. You may also have the right to lodge a concern with a
          competent supervisory or regulatory authority once designated under local
          law.
        </p>
        <p>
          To exercise rights, use in-product tools where available or contact us as
          described below. We may need to verify your identity before responding.
        </p>
      </Section>

      <Section title="9. Cookies and similar technologies">
        <p>
          We use cookies and similar technologies for session management, security,
          preferences, and analytics. You can control cookies through browser
          settings; disabling some cookies may limit functionality.
        </p>
      </Section>

      <Section title="10. Children">
        <p>
          The Service is not directed to children under 18, and we do not knowingly
          collect personal information from children under 18 for recruitment
          purposes. If you believe we have collected such information, contact us so
          we can delete it promptly where required by law.
        </p>
      </Section>

      <Section title="11. Third-party links">
        <p>
          The Service may link to third-party sites (for example government
          resources or app stores). Their privacy practices are governed by their own
          policies.
        </p>
      </Section>

      <Section title="12. Changes to this Policy">
        <p>
          We may update this Privacy Policy from time to time. We will revise the
          &quot;Last updated&quot; date and, where changes are material, provide
          additional notice as appropriate. Continued use after the effective date
          constitutes acceptance of the updated Policy where permitted by law.
        </p>
      </Section>

      <Section title="13. Contact">
        <p>
          For privacy requests or questions, use the official channels published on
          the Ummah Jobs website or mobile application
          {legalEmail ? (
            <>
              , or email{" "}
              <a href={`mailto:${legalEmail}`}>{legalEmail}</a>
            </>
          ) : null}
          .
        </p>
      </Section>
    </>
  );
}

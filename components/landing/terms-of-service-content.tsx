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

export function TermsOfServiceContent() {
  const legalEmail = process.env.NEXT_PUBLIC_LEGAL_EMAIL?.trim();

  return (
    <>
      <p className="text-zinc-600">
        These Terms &amp; Conditions (&quot;Terms&quot;) govern access to and use
        of the Ummah Jobs websites, web dashboards, APIs, and related services
        (together, the &quot;Service&quot;) operated for users in or directed at
        Bangladesh. By using the Service, you agree to these Terms.
      </p>

      <Section title="1. Who we are">
        <p>
          The Service is provided by the operator of Ummah Jobs
          (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;). Where an institution,
          employer, or other organization uses the Service on behalf of its
          users, that organization is responsible for its own compliance and for
          instructing its personnel accordingly.
        </p>
      </Section>

      <Section title="2. The Service">
        <p>
          Ummah Jobs is a digital hiring platform focused on Bangladesh,
          including tools for job discovery, applications, employer and
          institution profiles, optional verification workflows, and
          moderation-related features. We may update, suspend, or discontinue
          features as we improve the product or meet legal or operational
          requirements.
        </p>
        <p>
          We do not guarantee that any job listing will result in employment, or
          that any employer is suitable for a particular candidate. Verification
          and moderation are designed to support trust and quality; they are not
          a substitute for your own judgment, interviews, and due diligence.
        </p>
      </Section>

      <Section title="3. Eligibility and accounts">
        <p>
          You must be at least 18 years old (or the age of majority in your
          jurisdiction, if higher) and capable of entering a binding agreement
          under the laws of Bangladesh to use the Service in a personal capacity.
          You agree that registration information and material you submit are
          accurate and kept up to date where the Service allows.
        </p>
        <p>
          You are responsible for safeguarding credentials and for activity under
          your account. Notify us promptly through the contact channels we
          publish if you suspect unauthorized access.
        </p>
      </Section>

      <Section title="4. Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Post false, misleading, or fraudulent jobs, profiles, or
            applications, or misuse verification or moderation processes.
          </li>
          <li>
            Harass, threaten, or discriminate unlawfully against others, or use
            the Service in a manner inconsistent with applicable labour,
            anti-discrimination, and criminal laws of Bangladesh.
          </li>
          <li>
            Scrape, overload, or attack the Service; reverse engineer except where
            mandatory law allows; or circumvent security or access controls.
          </li>
          <li>
            Upload malware or unlawful content, or infringe intellectual property
            or privacy rights of others.
          </li>
        </ul>
        <p>
          We may investigate suspected abuse and take action including removing
          content, restricting accounts, or cooperating with authorities where
          required by law.
        </p>
      </Section>

      <Section title="5. Employers, institutions, and job content">
        <p>
          Employers and institutions are responsible for the accuracy of their
          listings, compliance with applicable employment advertising and
          recruitment laws in Bangladesh, and lawful handling of applicant data.
          Job seekers are responsible for the accuracy of their applications and
          profiles.
        </p>
      </Section>

      <Section title="6. Third-party services">
        <p>
          The Service may link to or integrate with third parties (for example app
          stores, authentication providers, or cloud infrastructure). Those
          services are governed by their own terms and privacy notices.
        </p>
      </Section>

      <Section title="7. Intellectual property">
        <p>
          We and our licensors own the Service, branding, and related content
          except as otherwise stated. You retain rights in content you submit;
          you grant us a non-exclusive licence to host, process, display, and
          distribute that content as needed to operate and improve the Service,
          including moderation and safety.
        </p>
      </Section>

      <Section title="8. Disclaimers">
        <p>
          To the fullest extent permitted by the laws of Bangladesh, the Service
          is provided on an &quot;as is&quot; and &quot;as available&quot; basis.
          We disclaim implied warranties such as merchantability, fitness for a
          particular purpose, and non-infringement, except any that cannot be
          excluded under applicable law.
        </p>
      </Section>

      <Section title="9. Limitation of liability">
        <p>
          To the fullest extent permitted by the laws of Bangladesh, we are not
          liable for indirect, incidental, special, consequential, or punitive
          damages, or for loss of profits, data, or goodwill, arising from your
          use of the Service. Our aggregate liability for claims relating to the
          Service in any twelve-month period is limited to the greater of (a)
          amounts you paid us specifically for the Service in that period, or (b)
          BDT 5,000, except where mandatory law requires otherwise (including
          liability for death or personal injury caused by negligence where such
          limitation is not permitted).
        </p>
      </Section>

      <Section title="10. Indemnity">
        <p>
          You will defend and indemnify us against third-party claims, damages,
          and costs (including reasonable legal fees) arising from your misuse of
          the Service, your content, or your breach of these Terms, except to the
          extent caused by our wilful misconduct.
        </p>
      </Section>

      <Section title="11. Suspension and termination">
        <p>
          We may suspend or terminate access where we reasonably believe there is
          a breach of these Terms, legal risk, or harm to users or the platform.
          You may stop using the Service at any time. Provisions that by their
          nature should survive (including intellectual property, disclaimers,
          limitation of liability, governing law, and dispute resolution) will
          survive termination.
        </p>
      </Section>

      <Section title="12. Changes">
        <p>
          We may update these Terms from time to time. We will indicate the
          &quot;Last updated&quot; date at the top of this page and, where
          changes are material, provide additional notice as appropriate (for
          example via the Service or email if we have your address). Continued
          use after the effective date constitutes acceptance of the revised
          Terms where permitted by law.
        </p>
      </Section>

      <Section title="13. Governing law and disputes">
        <p>
          These Terms are governed by the laws of the People&apos;s Republic of
          Bangladesh, without regard to conflict-of-law rules that would require
          another jurisdiction&apos;s law to apply.
        </p>
        <p>
          Subject to any non-waivable rights you may have to bring claims in other
          courts, you agree that the courts of Dhaka, Bangladesh shall have
          exclusive jurisdiction over disputes arising out of or relating to these
          Terms or the Service, except where applicable law requires otherwise.
        </p>
      </Section>

      <Section title="14. Electronic communications">
        <p>
          You consent to receive notices and agreements electronically, including
          via the Service or email, consistent with requirements under applicable
          Bangladesh law relating to electronic records and transactions (such as
          the Information and Communication Technology Act, 2006, as amended from
          time to time, where relevant).
        </p>
      </Section>

      <Section title="15. Contact">
        <p>
          For questions about these Terms, contact us using the official support
          or legal contact details published on the Ummah Jobs website or mobile
          application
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

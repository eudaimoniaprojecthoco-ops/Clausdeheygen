export const metadata = { title: "Privacy Policy — Arena of Talent" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-neutral-300">
      <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
      <p>
        This policy describes what data Arena of Talent collects and why. Replace this placeholder with
        counsel-reviewed language before launch — in particular, confirm your lawful basis for processing under
        GDPR, your data retention periods, and your international transfer mechanism if you serve EEA/UK users
        from servers outside those regions.
      </p>

      <section>
        <h2 className="text-xl font-semibold text-white">What we collect</h2>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>Account data: email address, display name, country, authentication provider (email, Google, Apple).</li>
          <li>Activity data: votes cast, credits earned/spent, contestant submissions.</li>
          <li>Payment data: handled entirely by Stripe. We store the resulting purchase record (amount, credits, status) but never raw card numbers.</li>
          <li>Technical data: IP address and user agent, recorded per vote for fraud prevention and rate limiting.</li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Your rights</h2>
        <p className="mt-2">
          You can request a copy of your data, ask us to correct it, or ask us to delete your account and
          associated data (subject to records we're legally required to retain, such as payment records).
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Contact</h2>
        <p className="mt-2">For privacy requests, contact the address listed in your account settings or competition footer.</p>
      </section>
    </div>
  );
}

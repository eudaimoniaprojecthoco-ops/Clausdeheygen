export const metadata = { title: "Rules & Terms — Arena of Talent" };

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 text-neutral-300">
      <h1 className="text-3xl font-bold text-white">Official Rules & Terms</h1>

      <section>
        <h2 className="text-xl font-semibold text-white">Eligibility & International Participation</h2>
        <p className="mt-2">
          Arena of Talent is open to participants and voters worldwide, subject to the laws of your country of
          residence. Contestants must be at least 13 years old (or the age of digital consent in their
          jurisdiction) and, where under 18, must have a parent or guardian's consent on file. Employees of the
          competition operator and their immediate family are not eligible to enter as contestants.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">No Purchase Necessary</h2>
        <p className="mt-2">
          Every new account receives 50 free voting credits at signup — no payment is required to enter as a
          contestant, to vote, or to be eligible for any prize. Paid credit packages are offered only as an
          optional way to cast additional votes faster; purchasing credits does not increase your odds of winning
          as a contestant and confers no advantage beyond additional votes to cast for entrants of your choosing.
          Where local law requires an alternative free method of entry or additional disclosures, that alternative
          method will be posted on this page for the relevant competition.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Voting & Credits</h2>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>Credits are awarded to and spent by a single account only — they are non-transferable and have no cash value.</li>
          <li>Credits cannot be redeemed for cash, and unused credits do not expire unless a competition season is discontinued, in which case notice will be given.</li>
          <li>Contestants may not vote for themselves, and self-voting is blocked at the account level.</li>
          <li>Automated, scripted, or bulk voting (bots) is prohibited and may result in vote invalidation and account suspension.</li>
          <li>Reasonable rate limits apply to voting per account/IP address per hour and per day to protect fairness.</li>
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Anti-Gambling Disclaimer</h2>
        <p className="mt-2">
          This is a skill- and popularity-based voting competition, not a game of chance. Outcomes are determined
          by audience votes and, where applicable, judged performance criteria — not by random chance or odds.
          Purchasing credits is a purchase of additional votes to express support, not a wager, and no purchase
          is required to win. This platform is not gambling and is not intended for use in jurisdictions where
          such voting/prize mechanics are restricted or prohibited.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Content & Submissions</h2>
        <p className="mt-2">
          By submitting a contestant profile, photos, or video, you confirm you own the rights to the content or
          have permission to submit it, and you grant the competition operator a non-exclusive, worldwide license
          to display, promote, and distribute the submission in connection with the competition. All entries are
          subject to admin review and approval before appearing publicly, and may be removed at any time for
          violating these rules.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Data Privacy (GDPR & Beyond)</h2>
        <p className="mt-2">
          We collect the minimum data needed to run the competition: account/profile details, voting activity, and
          payment records for credit purchases (processed by Stripe — we never store your card details). If you
          are located in the EEA/UK, you have rights to access, correct, export, and delete your personal data
          under GDPR; residents of other regions have equivalent rights under applicable local law (e.g. CCPA).
          Contact us to exercise these rights. See our <a href="/privacy" className="text-arena-gold hover:underline">Privacy Policy</a> for full details.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Prizes</h2>
        <p className="mt-2">
          Prize structure, value, and eligibility for each competition season are published on that competition's
          page before voting opens. Prizes are awarded based on final round standings as determined by the
          leaderboard at the announced close of voting, subject to verification of eligibility.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white">Changes</h2>
        <p className="mt-2">
          We may update these rules to reflect new competition seasons, legal requirements, or platform changes.
          Material changes will be posted here with an updated effective date.
        </p>
      </section>
    </div>
  );
}

import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactEmail } from "@/components/ContactEmail";
import { LEGAL_LAST_UPDATED, MINIMUM_AGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata = { title: `Privacy Policy - ${SITE_NAME}` };

const h2 = "mt-9 font-display text-xl font-semibold tracking-tight";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-3xl px-4 sm:px-6">
        <article className="glass-sheet p-6 text-[15px] leading-relaxed sm:p-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate">Last updated: {LEGAL_LAST_UPDATED}</p>

        <p className="mt-6">
          This policy explains what personal information {SITE_NAME} (&quot;we&quot;,
          &quot;us&quot;), available at {SITE_URL}, collects when you use the
          service, why, and what rights you have. We are based in South
          Africa and handle personal information in line with the
          Protection of Personal Information Act, 2013 (POPIA).
        </p>

        <h2 className={h2}>1. Who is responsible for your information</h2>
        <p className="mt-2">
          {SITE_NAME} is an independent, early-stage service run in South
          Africa. It is not yet a registered company: the responsible party
          under POPIA is the individual who runs {SITE_NAME}, who also acts as
          its Information Officer. For any privacy question or request, or if
          you need the responsible party&apos;s full name and address for a
          complaint or legal request, email <ContactEmail /> and we will give
          them to you.
        </p>

        <h2 className={h2}>2. What we collect</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>Your name and surname</strong>, as you type them into the
            analysis form. We use what you type, not the name in your CV.
          </li>
          <li>
            <strong>Your CV</strong> (PDF, Word, OpenDocument, RTF or text file). We read the text to work
            out which skills it shows. See section 5 for what happens to the
            file.
          </li>
          <li>
            <strong>The career you choose</strong> (a South African job title or
            an international one) and your <strong>results</strong>: your score,
            which skills were found or missing, recommended next steps, whether
            your CV mentions registrations, licences or other things South African
            employers usually ask for in that job (for example SANC, a trade
            test or matric), and whether it has basic parts such as a Skills
            section or dates. We keep these results, not the wording of your CV.
          </li>
          <li>
            <strong>Which kinds of personal details your CV includes</strong>, if
            any: for example that it contains an ID number, a date of birth or a
            race. We check for these only so we can suggest you consider
            removing them. We record only the kind of detail found, never the
            detail itself: your actual ID number, birth date or other values are
            not saved and are not shown back to you.
          </li>
          <li>
            <strong>Account details</strong> (such as your email address). You
            need a free account to check your CV, look for jobs or hire.
            Accounts are run by our sign-in provider, Clerk.
          </li>
          <li>
            <strong>Your profile</strong>: your answer to &ldquo;employer, job
            seeker or just a CV check?&rdquo;, and which of your CV checks is
            the latest, with its score and career. We keep it so we don&apos;t
            ask again and can open the jobs section once you&apos;ve checked
            your CV. We delete it if you ask us to.
          </li>
          <li>
            <strong>Certificate details</strong>: name, career, score, issue and
            expiry dates and certificate ID, if you create a certificate.
          </li>
          <li>
            <strong>Job applications</strong>, if you apply for a job on
            {SITE_NAME}: the name, email address and phone number you type in,
            the job you applied for, your readiness score and skill breakdown
            for that job, and the text of your CV (see section 5).
          </li>
          <li>
            <strong>Saved CVs</strong>, if you are signed in and leave
            &ldquo;Save this CV to my account&rdquo; ticked when you check or
            apply: the text of that CV (not the file), the name you typed, the
            file name and the careers you checked it for. You use them to apply
            again without uploading, and auto-apply sends one of them for you.
          </li>
          <li>
            <strong>Auto-apply settings</strong>, if you set it up: whether
            it&apos;s on, up to 3 industries, the provinces you&apos;d work in,
            whether remote work suits you, the email address and phone number
            employers can reach you on, and which saved CV to send. For each job
            auto-apply applies for, we keep why it was picked (location,
            industry, skills and qualifications matched) so you can see it.
          </li>
          <li>
            <strong>Updates about your applications</strong>, if you apply
            while signed in: when the employer opens your application, when they
            shortlist, turn down or hire you, and each job auto-apply sends your
            CV to. These appear only in your own notification box.
          </li>
          <li>
            <strong>Messages</strong> between you and an employer about a job
            you applied for, and when each was read. Only you and that employer
            can see them. We don&apos;t read them, except to investigate a
            report of abuse or a fake job, or when the law requires it.
          </li>
          <li>
            <strong>Employer details</strong>, if you post jobs: your account,
            your organisation&apos;s name, website and location (saved so we can
            fill them in on your next job), the jobs you post, the online certifications you
            say you trust, your auto-apply bar, and what you mark applicants as
            (shortlisted, not a fit or hired).
          </li>
          <li>
            <strong>Fault reports</strong>, if you use &ldquo;Report a
            fault&rdquo;: what you write, your email address if you give it,
            the page you were on, your browser type and, if you&apos;re signed
            in, your account ID. We use them only to find and fix problems
            and, if you gave an email address, to reply.
          </li>
          <li>
            <strong>Usage statistics</strong>: which steps of the site are used,
            for example opening the check page, picking a career, choosing a file,
            getting a score, tapping &ldquo;Get my certificate&rdquo; or a share
            button, the career involved, the type of file (for example
            &ldquo;docx&rdquo;) and, if a check fails, the general reason. To count
            unique visitors we store a random ID in your browser (section 10).
            These statistics do not include your name, email address, account ID
            or anything from your CV, and we only look at them as totals.
          </li>
          <li>
            <strong>Basic technical data</strong> our hosting providers record
            automatically, such as IP address and browser type in server logs,
            used to keep the service running and secure.
          </li>
        </ul>
        <p className="mt-2">
          Please leave out of your CV anything you don&apos;t need to share
          for a job application, such as your ID number, health information,
          religion, or race. We don&apos;t need it, and we don&apos;t use it.
        </p>

        <h2 className={h2}>3. Why we use it</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>To score your CV against the career you chose and show your results.</li>
          <li>
            To point out things you could add or change on your CV, and personal
            details you might prefer not to share. This is done by fixed rules on
            our own server; your CV is not sent to any AI service.
          </li>
          <li>To create your certificate and let others check it is genuine.</li>
          <li>
            When you apply for a job, to score your CV against that job and send
            your application, score and skill breakdown to the employer who
            posted it.
          </li>
          <li>
            For employers, to list their jobs, rank the people who apply and
            explain each ranking.
          </li>
          <li>
            To show how often employers trust each online certification, only as
            totals and only once enough employers have answered.
          </li>
          <li>To keep your account working, if you have one.</li>
          <li>To fix problems, prevent misuse, and improve the service using overall, non-identifying statistics.</li>
          <li>
            To understand how the site is used, for example which careers people
            check most and where they get stuck, so we can decide what to build
            next. Only the person running {SITE_NAME} can see these totals, on a
            private dashboard.
          </li>
        </ul>
        <p className="mt-2">
          We rely on your consent, which you give when you tick the box before
          uploading your CV, and on our legitimate interest in running a
          secure service. You can withdraw consent at any time (section 8);
          this doesn&apos;t affect processing that already happened.
        </p>

        <p className="mt-2">
          <strong>Automated scoring.</strong> Your score is worked out
          automatically by fixed rules. When you check your CV, the score is
          given to you, for you to use as you choose. When you apply for a job,
          the employer sees your score and where you rank among other
          applicants, but every application you send yourself reaches the
          employer, whatever your score, and the employer, not {SITE_NAME},
          decides whether to contact or hire you. If you switch on auto-apply,
          {SITE_NAME} sends your chosen saved CV, your name, contact details
          and score automatically, but only to open jobs in the provinces (or
          remote work) and industries you chose, where your score meets that
          employer&apos;s bar, and never as one of more than 20 auto-applicants
          for a job. Each one is listed in My applications with why it was
          picked. You can switch auto-apply off at any time; applications
          already sent stay with those employers. If you think a score is
          wrong, email us and a person will look at it.
        </p>

        <h2 className={h2}>4. What we never do</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>We do not sell your personal information.</li>
          <li>We do not show ads or share your information with advertisers.</li>
          <li>
            We do not share your CV or results with employers or recruiters
            unless you apply for their job on {SITE_NAME}, yourself or through
            auto-apply you switched on. We then share them only with that one
            employer.
          </li>
          <li>
            We do not use your CV to train AI models. Your score comes from a
            fixed scoring method, and no AI provider receives your CV.
          </li>
        </ul>
        <p className="mt-2">
          If we ever offer a way for employers to find you without you
          applying, it will be a separate, optional feature that is off unless
          you switch it on.
        </p>

        <h2 className={h2}>5. Your CV file</h2>
        <p className="mt-2">
          When you check your CV, it is read in memory to extract its text and
          is not kept as a file after your analysis finishes. We keep the
          results of the analysis (section 2). We keep the CV&apos;s text only
          if you are signed in and leave &ldquo;Save this CV to my
          account&rdquo; ticked; you can delete a saved CV at any time on the
          Auto-apply page, and it is deleted for good.
        </p>
        <p className="mt-2">
          <strong>When you apply for a job</strong>, we keep the text of your
          CV (not the file) with your application, so the employer can read it.
          You agree to this, and to the employer seeing your CV, score and
          contact details, by ticking the box on the application form.
        </p>
        <p className="mt-2">
          <strong>What employers must do.</strong> An employer who receives
          your application becomes responsible for how they use it. Our Terms
          require them to use it only to consider you for that job and to
          handle it in line with POPIA. If an employer contacts you about
          something unrelated, please tell us.
        </p>

        <h2 className={h2}>6. What is public</h2>
        <p className="mt-2">
          If you create a certificate, anyone with its verification link or ID
          can see your name, the career, your score, the issue and expiry
          dates, and the certificate ID. The same details appear in the
          certificate PDF, the downloadable certificate images and the preview
          picture shown when the link is shared. That is how an employer checks
          a certificate is real. Your CV, email address and detailed results
          are never shown. We ask search engines not to list certificate pages,
          so they are found through the link you share, not by searching your
          name. Only create and share a certificate if you are comfortable with
          this.
        </p>
        <p className="mt-2">
          <strong>Your results link.</strong> Your results page has a long,
          random link that only you are given. Anyone you give that link to can
          see the name you typed, the career and your results, so keep it
          private unless you want to share them. Results pages are not listed
          by search engines. To have your results deleted, email us the link.
        </p>
        <p className="mt-2">
          <strong>Sharing is your choice.</strong> If you use the share buttons
          (LinkedIn, WhatsApp, Facebook, X) or download and post an image, you
          are sharing through that platform, under its own terms and privacy
          policy. Once you share, others can save or reshare it; we can&apos;t
          undo that, but we can withdraw the certificate so the link no longer
          verifies.
        </p>

        <h2 className={h2}>7. Who processes data for us</h2>
        <p className="mt-2">
          We use these service providers (&quot;operators&quot; under POPIA) to run
          the service. They process information only to provide their service
          to us:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>Vercel</strong>: hosts the website (United States, with servers worldwide).</li>
          <li><strong>Render</strong>: runs the analysis engine that reads your CV (United States).</li>
          <li><strong>Supabase</strong>: our database, which stores analysis results, certificates, jobs, applications and usage statistics (Ireland, EU).</li>
          <li><strong>Clerk</strong>: sign-in and accounts (United States).</li>
          <li><strong>Google (Gmail)</strong>: delivers fault reports to our team&apos;s mailbox (United States).</li>
        </ul>
        <p className="mt-2">
          These providers store or process data outside South Africa (in the
          United States and the European Union). We use providers bound by
          data-protection laws or agreements that give protection comparable to
          POPIA, and by using the service you agree to this transfer.
        </p>

        <h2 className={h2}>8. How long we keep it, and your rights</h2>
        <p className="mt-2">
          We delete data automatically on this schedule, unless you ask us to
          delete it sooner:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Your CV file: never stored. The text of your CV is kept only with a job application (see section 5).</li>
          <li>Analysis results without a certificate: deleted 12 months after the analysis.</li>
          <li>
            Certificates and the analysis behind them: kept while the
            certificate is valid (12 months) so it can be verified, then
            deleted 24 months after it expires.
          </li>
          <li>Job applications, including the CV text, the updates and the messages about them: deleted 12 months after you apply.</li>
          <li>Saved CVs: kept until you delete them, or deleted 12 months after you last used them. At most 10 per account; saving an 11th replaces the oldest.</li>
          <li>Job posts: deleted 12 months after they are posted, together with their applications.</li>
          <li>Usage statistics: deleted after 12 months.</li>
          <li>Fault reports: deleted from our database after 12 months; copies in our mailbox are deleted once the fault is dealt with.</li>
          <li>Account details: kept until you delete your account with our sign-in provider.</li>
        </ul>
        <p className="mt-2">
          Hosting providers may keep server logs and backups for a short time
          under their own policies.
        </p>
        <p className="mt-2">Under POPIA you have the right to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>ask what personal information we hold about you;</li>
          <li>ask us to correct or delete it, including withdrawing a certificate or an application;</li>
          <li>object to our processing of it;</li>
          <li>withdraw your consent; and</li>
          <li>
            complain to the Information Regulator (South Africa) at{" "}
            <a
              href="https://inforegulator.org.za"
              className="underline hover:text-ink"
              rel="noopener noreferrer"
              target="_blank"
            >
              inforegulator.org.za
            </a>
            .
          </li>
        </ul>
        <p className="mt-2">
          To make a request, email <ContactEmail /> and include your certificate
          ID or analysis link if you have one. We may ask you to confirm it is
          you, and we aim to reply within 30 days.
        </p>

        <h2 className={h2}>9. Security</h2>
        <p className="mt-2">
          We use encrypted connections (HTTPS), keep access keys on the server
          only, and limit what the public verification page shows. Our database
          can only be reached by our own server, and an employer can only see
          applications for jobs they posted. No online
          service is completely secure. If a breach affects your personal
          information, we will tell you and the Information Regulator as POPIA
          requires.
        </p>

        <h2 className={h2}>10. Cookies and browser storage</h2>
        <p className="mt-2">
          We use only cookies needed to run the site, such as keeping you
          signed in. We don&apos;t use advertising cookies, and we don&apos;t
          use third-party analytics or tracking services.
        </p>
        <p className="mt-2">
          For our own usage statistics (section 2), the site keeps a random ID
          in your browser&apos;s local storage so we can tell how many different
          people use the site, rather than counting the same person twice. It
          is not linked to your name, email or account, and it is never shared
          with anyone else. Clearing your browser&apos;s site data removes it.
        </p>
        <p className="mt-2">
          While you fill in the check form, your browser also keeps the name,
          surname and career you&apos;ve typed, so they aren&apos;t lost if you
          open another page and come back. This stays on your device, is never
          sent to us until you press &ldquo;Check my CV&rdquo;, and is cleared
          when you close the tab or finish the check.
        </p>

        <h2 className={h2}>11. Children</h2>
        <p className="mt-2">
          The service is meant for people aged {MINIMUM_AGE} and over. If you
          are under {MINIMUM_AGE}, you may only use it with the permission of
          a parent or guardian, who must agree to this policy for you.
        </p>

        <h2 className={h2}>12. Changes</h2>
        <p className="mt-2">
          We may update this policy. We will change the date at the top, and
          for important changes we will show a notice on the site.
        </p>

        <p className="mt-8 text-xs text-ink">
          See also our{" "}
          <Link href="/terms" className="underline hover:text-ink">
            Terms of Service
          </Link>
          .
        </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}

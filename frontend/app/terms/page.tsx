import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ContactEmail } from "@/components/ContactEmail";
import { LEGAL_LAST_UPDATED, MINIMUM_AGE, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata = { title: `Terms of Service - ${SITE_NAME}` };

const h2 = "mt-9 font-display text-xl font-semibold tracking-tight";

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="page-top mx-auto max-w-3xl px-4 sm:px-6">
        <article className="glass-sheet p-6 text-[15px] leading-relaxed sm:p-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Terms of Service</h1>
        <p className="mt-2 text-sm text-slate">Last updated: {LEGAL_LAST_UPDATED}</p>

        <p className="mt-6">
          These terms apply when you use {SITE_NAME} (&quot;the service&quot;,
          &quot;we&quot;, &quot;us&quot;) at {SITE_URL}. By using the service you agree
          to them and to our{" "}
          <Link href="/privacy" className="underline hover:text-ink">
            Privacy Policy
          </Link>
          . If you don&apos;t agree, please don&apos;t use the service.
        </p>

        <h2 className={h2}>1. What the service does</h2>
        <p className="mt-2">
          You upload a CV (as a PDF, Word, OpenDocument, RTF or plain text
          file) and choose a career. The service compares the skills
          your CV shows with the skills that matter for that career and gives
          you a readiness score out of 100, a skills breakdown and
          suggestions. You can also create a {SITE_NAME} Readiness Certificate.
          Employers can post jobs, and job seekers can apply for them on{" "}
          {SITE_NAME}; each application is scored against the job.
        </p>
        <p className="mt-2">
          The service can only read typed text. A photo or scan of a CV, or a
          password-protected file, can&apos;t be scored. If your CV&apos;s layout
          makes some text hard to read, your score may be lower than it should
          be, so check that your results match what your CV says.
        </p>

        <h2 className={h2}>2. What the score and certificate are, and are not</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            The score is an automated estimate based only on the text of the CV
            you upload. It measures how well your CV matches a career&apos;s
            skills on that date.
          </li>
          <li>
            For jobs that South African law only allows registered people to
            do (for example nurses, security officers, electricians, teachers
            and professional drivers), the score stops at 69 until your CV
            mentions the required registration or licence. We don&apos;t check
            the registration itself; employers do. Our list of these jobs is
            our best reading of South African law, not legal advice, and it may
            be incomplete. Where a professional body is usual but not required
            by law (for example SAICA, ECSA or SACQSP), we show it as a
            checklist item and it does not limit the score.
          </li>
          <li>
            It is <strong>not</strong> a qualification, a SAQA-registered
            credential, a professional accreditation, a job offer, or a
            guarantee of interviews or employment.
          </li>
          <li>
            A score of 70 or more means the skills on your CV match the career.
            It doesn&apos;t measure years of experience, and many jobs ask for
            experience as well. A high score can only be reached when your CV
            shows most of the career&apos;s essential skills.
          </li>
          <li>
            We do not check whether what your CV says is true, and we do not
            verify your identity. The name on a certificate is the name you
            typed in.
          </li>
          <li>
            Certificates are valid for 12 months from the issue date. After
            that, the verification page shows them as expired.
          </li>
          <li>
            Career skills data comes from the O*NET Database (see section 10),
            which describes occupations in the United States, checked against
            the European Commission&apos;s ESCO classification (see section
            10). Local job requirements in South Africa or elsewhere may
            differ.
          </li>
          <li>
            South African job titles come from the Organising Framework for
            Occupations (OFO 2021). Each one is linked to the closest
            international occupation, whose skills are used for the score. The
            link is our best match, not an official equivalence, and the results
            page shows which occupation was used.
          </li>
          <li>
            The &ldquo;Required in South Africa&rdquo; and &ldquo;Employers
            usually ask for&rdquo; checklists, the CV basics and the
            recommended next steps are general information to help you, not
            legal, professional or career advice. &ldquo;Employers usually ask
            for&rdquo; describes what is common in job adverts, not a legal
            requirement, and any one employer may ask for more or less.
            Registration and licensing rules can change and may not be complete;
            always confirm with the relevant council, authority or employer. The
            checklists only show whether your CV mentions an item; they do not
            check that you hold it.
          </li>
          <li>
            Next steps and checks are produced automatically by fixed rules from
            the text of your CV. They can miss things your CV does say (for
            example if its layout is hard to read) or flag things it doesn&apos;t
            need, so use your own judgement about what to change. Following them
            does not guarantee a higher score, an interview or a job.
          </li>
          <li>
            If your CV seems to include personal details such as an ID number,
            date of birth, race, religion, marital status or health, we point
            this out so you can decide whether to remove them. This is a privacy
            suggestion, not legal advice; whether to include them is your choice.
          </li>
          <li>
            Scoring methods improve over time. A certificate records the score
            and method version on the date issued; a new analysis may give a
            different score.
          </li>
          <li>
            The score is not career, financial or legal advice. Use it as one
            input among others.
          </li>
        </ul>

        <h2 className={h2}>3. Who can use it</h2>
        <p className="mt-2">
          You must be {MINIMUM_AGE} or older, or have permission from a parent
          or guardian who accepts these terms for you. You need a free account
          to check your CV, look for or apply for jobs, or post jobs, and you
          must keep your sign-in details safe. Job seekers check their CV
          before the jobs section opens.
        </p>

        <h2 className={h2}>4. Your responsibilities</h2>
        <p className="mt-2">You agree not to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>upload someone else&apos;s CV without their permission;</li>
          <li>create a certificate in another person&apos;s name, or use a certificate to pretend to be someone else;</li>
          <li>change, edit or fake a certificate, its images or its verification page, or present it as a qualification;</li>
          <li>share a certificate that isn&apos;t yours, or describe a certificate in a way that suggests we endorse you or vouch for your skills or character;</li>
          <li>upload files containing viruses or harmful code, or try to break, overload or get unauthorised access to the service;</li>
          <li>use automated tools to scrape the service or collect other people&apos;s information; or</li>
          <li>use the service for anything unlawful.</li>
        </ul>
        <p className="mt-2">
          You are responsible for the content of the CV you upload, and you
          confirm you have the right to share it with us.
        </p>

        <h2 className={h2}>5. Withdrawing certificates and access</h2>
        <p className="mt-2">
          We may withdraw a certificate, or suspend access, if we reasonably
          believe these terms were broken (for example a certificate in
          someone else&apos;s name), or if a certificate was created because of
          an error in the service. A withdrawn certificate will no longer
          verify.
        </p>

        <h2 className={h2}>6. Your content</h2>
        <p className="mt-2">
          Your CV stays yours. You let us process it only to give you your
          results and certificate and, when you apply for a job, to send it to
          that employer, as described in the Privacy Policy.
        </p>
        <p className="mt-2">
          We also record anonymous usage statistics, such as which careers are
          picked and which steps of the site are used, to understand and
          improve the service. These never include your name, contact details
          or CV, and are only looked at as totals. The Privacy Policy explains
          what is recorded and how long it is kept.
        </p>

        <h2 className={h2}>7. Applying for jobs</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            When you apply, we score your CV against the job and send your
            application, CV text, score, skill breakdown and contact details to
            the employer who posted it. You confirm this by ticking the box on
            the application form.
          </li>
          <li>
            Every application you send yourself reaches the employer, ranked by
            score. The employer, not {SITE_NAME}, decides whether to contact,
            interview or hire you. We don&apos;t guarantee a reply, an interview
            or a job.
          </li>
          <li>
            <strong>Auto-apply.</strong> If you switch it on, you ask{" "}
            {SITE_NAME} to apply on your behalf, using the saved CV and contact
            details you chose, to open jobs that match your provinces (or
            remote work), your industries (up to 3) and the employer&apos;s
            bar. Each such application counts as yours, as if you had sent it
            yourself. Keep your saved CV and contact details accurate, and
            switch auto-apply off when you no longer want jobs. We don&apos;t
            guarantee it will find you any job, and some jobs take applications
            only on the employer&apos;s own site, where auto-apply can&apos;t
            apply.
          </li>
          <li>
            We check that employers have an account, but we can&apos;t check every
            job is genuine. Never pay anyone to get a job, and report a job that
            looks wrong to <ContactEmail />.
          </li>
          <li>
            Employers are independent of {SITE_NAME}. We are not part of any
            hiring decision, interview or employment contract, and we are not
            responsible for what an employer says or does. Before you share
            anything beyond your application (such as ID or bank details),
            check that the employer is genuine.
          </li>
          <li>
            Employers can message you on {SITE_NAME} about a job you applied
            for while signed in, and you can reply. Be respectful; we may
            suspend accounts that send abusive messages.
          </li>
        </ul>

        <h2 className={h2}>8. Employers</h2>
        <p className="mt-2">If you post jobs, you also agree that:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>your jobs are real, open positions that you are allowed to fill, and the details are accurate;</li>
          <li>you will not ask applicants for money, or post adverts that discriminate unfairly, contrary to the Employment Equity Act, 1998;</li>
          <li>
            you become the responsible party under POPIA for the applications
            you receive. You will use them only to consider people for the job
            they applied for, keep them secure, not pass them to anyone else,
            and delete them when you no longer need them;
          </li>
          <li>
            the readiness score and ranking are an automated estimate based on
            the text of each CV (section 2). Use them as one input, together
            with your own judgement, and not as the only reason to reject
            someone; and
          </li>
          <li>
            applicants who are signed in are told when you first open their
            application and when you shortlist, turn them down or hire them;
          </li>
          <li>
            you will use Sirius messages only to talk to applicants about the
            job they applied for: no advertising, no requests for money, and
            nothing abusive;
          </li>
          <li>we may remove a job or suspend an employer account that breaks these terms; and</li>
          <li>
            you will cover our reasonable costs and losses (including legal
            costs) if someone makes a claim against us because of your job
            posts, how you used applicants&apos; information, or how you
            treated an applicant.
          </li>
        </ul>
        <p className="mt-2">
          <strong>Price.</strong> Posting jobs and receiving ranked applicants
          is free while {SITE_NAME} launches. If we start charging for any
          feature, we will tell you at least 30 days before, and you will never
          be charged without agreeing first.
        </p>

        <h2 className={h2}>9. Our content</h2>
        <p className="mt-2">
          The website design, scoring method, text and certificate layout
          belong to us. You may share your own results and certificate, but
          you may not copy the service or reuse its content commercially
          without permission.
        </p>
        <p className="mt-2">
          <strong>Sharing.</strong> You may share your own certificate, its
          link and its images, unchanged, on social media, in job applications
          and on profiles such as LinkedIn. When you use a share button you
          leave our site and the other platform&apos;s terms apply. We are not
          responsible for those platforms or for what other people do with what
          you share.
        </p>

        <h2 className={h2}>10. O*NET and ESCO data</h2>
        <p className="mt-2">
          This site uses information from the{" "}
          <a
            href="https://www.onetcenter.org/database.html"
            className="underline hover:text-ink"
            rel="noopener noreferrer"
            target="_blank"
          >
            O*NET Database
          </a>{" "}
          by the U.S. Department of Labor, Employment and Training
          Administration (USDOL/ETA), used under the{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            className="underline hover:text-ink"
            rel="noopener noreferrer"
            target="_blank"
          >
            CC BY 4.0 licence
          </a>
          . We have modified the data for use in this service. USDOL/ETA has
          not approved, endorsed, or tested these modifications. O*NET&reg; is
          a trademark of USDOL/ETA.
        </p>
        <p className="mt-2">
          This service uses the{" "}
          <a
            href="https://esco.ec.europa.eu"
            className="underline hover:text-ink"
            rel="noopener noreferrer"
            target="_blank"
          >
            ESCO classification
          </a>{" "}
          of the European Commission. We use it to check which skills are
          essential for each career. Our version is adapted: we link ESCO skills
          to our own skill areas and leave out requirements that apply only in
          Europe (such as EU laws or a second European language). The European
          Commission doesn&apos;t guarantee that ESCO is accurate, up to date or
          complete.
        </p>

        <h2 className={h2}>11. Availability</h2>
        <p className="mt-2">
          We try to keep the service running but can&apos;t promise it will
          always be available, fast or error-free. The analysis engine may take
          up to a minute to start after a quiet period. We may change, pause or
          stop the service, or parts of it, at any time.
        </p>

        <h2 className={h2}>12. Limitation of liability</h2>
        <p className="mt-2">
          The service is provided &quot;as is&quot;. To the extent the law
          allows, we are not liable for any loss arising from your use of the
          service or reliance on a score or certificate, including lost job
          opportunities, income or data. Nothing in these terms limits rights
          you have under the Consumer Protection Act, 2008, or any other law
          that cannot be excluded, or our liability for gross negligence.
        </p>

        <h2 className={h2}>13. Changes to these terms</h2>
        <p className="mt-2">
          We may update these terms. We will change the date at the top, and
          for important changes we will show a notice on the site. If you keep
          using the service after a change, the new terms apply.
        </p>

        <h2 className={h2}>14. Law and contact</h2>
        <p className="mt-2">
          These terms are governed by the laws of the Republic of South
          Africa. Questions or complaints: <ContactEmail />. We will try to
          resolve any issue with you informally first.
        </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}

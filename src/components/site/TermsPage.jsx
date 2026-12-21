import React from 'react';
import { FREE_BOOK_LIMIT, LIMITS, PLANS, TRIAL_DAYS } from '../../lib/plans';

const books = LIMITS.proBookLimit.toLocaleString('en-US');

const ROWS = [
  ['Books in your library', `${FREE_BOOK_LIMIT} at a time`, `Up to ${books}`],
  ['Cloud storage', 'None', `${LIMITS.proStorageGb} GB`],
  ['Size of each PDF', `Up to ${LIMITS.maxFileMb} MB`, `Up to ${LIMITS.maxFileMb} MB`],
  ['Devices signed in', `Up to ${LIMITS.maxDevices}`, `Up to ${LIMITS.maxDevices}`],
  ['Reading speed', 'Up to 900 WPM', 'Up to 900 WPM'],
  ['Reading battle', 'Free', 'Free']
];

const Block = ({ title, children }) => (
  <section className="mt-10">
    <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
    <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-2">{children}</div>
  </section>
);

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16">
      <p className="eyebrow">Terms</p>
      <h1 className="mt-2 display text-[2.25rem] sm:text-[2.75rem]">Terms and account limits</h1>
      <p className="mt-3 text-[14px] text-muted">Last updated 21 December 2026</p>
      <p className="mt-6 lead text-[16px]">These are the limits on every Readimentary account, so you know exactly what you get before you sign up or pay.</p>

      <Block title="Plans and limits">
        <div className="card overflow-hidden">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="border-b border-line text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Limit</th>
                <th scope="col" className="px-4 py-3 font-medium">Free</th>
                <th scope="col" className="px-4 py-3 font-medium">Pro</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, free, pro]) => (
                <tr key={label} className="border-b border-line last:border-0">
                  <th scope="row" className="px-4 py-3 font-normal text-ink-2">{label}</th>
                  <td className="px-4 py-3 text-ink tabular">{free}</td>
                  <td className="px-4 py-3 text-ink tabular">{pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Why these numbers: an average book PDF is about 5 MB, so {books} books is about {LIMITS.proStorageGb} GB. That is more than ten years of reading at 100 books a year. The limits stop a handful of accounts from running up costs that every reader would end up paying for.</p>
      </Block>

      <Block title="Your files">
        <p>Your PDFs open in your browser and stay on your device. Your account stores book titles, word counts, reading progress and settings, not the files themselves.</p>
        <p>If cloud sync is added later, anything synced counts toward the {LIMITS.proStorageGb} GB, and you will be told before anything is uploaded.</p>
      </Block>

      <Block title="Pro">
        <p>Pro comes two ways, both for the account they were bought on, with the limits above.</p>
        <p>Pro Yearly costs {PLANS.yearly.price} a year and starts with a {TRIAL_DAYS}-day free trial. Cancel before the trial ends and you are not charged. After that it renews each year until you cancel, and Pro stays on until the end of the year you paid for. To cancel, email support@readimentary.app.</p>
        <p>Pro Lifetime is a single payment of {PLANS.lifetime.price}. It never renews and includes every future Pro feature.</p>
        <p>Payments are processed by our payment partner, and taxes are worked out at checkout.</p>
      </Block>

      <Block title="Fair use">
        <p>Use your account on your own devices, up to {LIMITS.maxDevices} at a time. Please don't share an account, upload books with automated tools, or tamper with the reading battle board.</p>
        <p>If an account goes well past these limits, we will contact you before limiting it.</p>
      </Block>

      <Block title="Changes">
        <p>If these limits change, this page will show the new limits and the date, and Pro accounts will get an email before the change takes effect.</p>
      </Block>

      <Block title="Contact">
        <p>Questions about your account or these terms: <a className="text-ink underline underline-offset-4" href="mailto:support@readimentary.app">support@readimentary.app</a></p>
      </Block>
    </div>
  );
}

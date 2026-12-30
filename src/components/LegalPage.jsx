import React, { useEffect } from 'react';

const CONTACT = 'chirag42012@gmail.com';
const UPDATED = '30 December 2026';

const Mail = ({ subject }) => (
  <a href={`mailto:${CONTACT}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`} className="text-amber-500 hover:text-amber-400 transition-colors">{CONTACT}</a>
);

const Section = ({ index, title, children }) => (
  <section className="grid md:grid-cols-[72px_1fr] gap-3 md:gap-7 py-8 border-b border-white/10">
    <div className="text-[10px] font-mono text-white/25 pt-1">[{String(index).padStart(2, '0')}]</div>
    <div>
      <h2 className="text-lg md:text-xl font-bold leading-tight text-white mb-4">{title}</h2>
      <div className="space-y-3 text-sm leading-7 text-white/55">{children}</div>
    </div>
  </section>
);

const List = ({ items }) => (
  <ul className="space-y-2">
    {items.map((item, i) => (
      <li key={i} className="flex gap-3"><span className="mt-[11px] w-1 h-1 shrink-0 rounded-full bg-teal-400" /><span>{item}</span></li>
    ))}
  </ul>
);

const Strong = ({ children }) => <span className="text-white/80 font-semibold">{children}</span>;

const terms = [
  ['Agreement', <>
    <p>These terms cover your use of Readimentary, the PDF reader at readimentary.vercel.app (the "service"). By creating an account, buying a plan or using the service, you agree to them. If you don't agree, please don't use the service.</p>
    <p>Readimentary is made and run by Chirag Venkatesh, an individual based in Bengaluru, India ("we", "us"). You can reach us at <Mail subject="Readimentary terms" />.</p>
  </>],
  ['What Readimentary does', <>
    <p>Readimentary opens PDFs in your browser, finds their chapters and shows the text one word at a time (RSVP reading) at a speed you choose. It has a free plan and paid Pro plans. We keep improving it, so features can be added, changed or removed over time.</p>
    <p>The Readimentary source code is published under the MIT License. These terms cover the hosted service, not your rights under that license.</p>
  </>],
  ['Your account', <>
    <List items={[
      'You can sign up with an email and password or with Google. Use an email address that is yours and that you can read.',
      'Keep your password safe. You are responsible for what happens under your account.',
      'An account is for one person. Please don\'t share it, sell it or let others sign in with it.',
      'You need to be at least 18, or have the permission of a parent or guardian, to create an account or buy a plan.'
    ]} />
  </>],
  ['Your files', <>
    <p>You keep every right you have in the PDFs you open. We don't claim any ownership of them.</p>
    <p>Your PDFs are read inside your browser and stored on your device. They are not uploaded to our servers. Only open files you have the right to read and use.</p>
  </>],
  ['Fair use', <>
    <p>When you use Readimentary, please don't:</p>
    <List items={[
      'use it for anything illegal, or to read or spread material you have no right to use',
      'try to break into, overload or disrupt the service, its servers or other people\'s accounts',
      'get around plan limits, payment checks or other limits in the service',
      'use bots or scripts to create accounts, add books or play the reading battle',
      'tamper with reading battle results or the leaderboard'
    ]} />
  </>],
  ['Plans and payments', <>
    <p>The free plan costs nothing. Pro is a paid upgrade for your account. The plans, prices and what each includes are shown on the site and at checkout before you pay.</p>
    <p>Payments are handled by <Strong>Dodo Payments</Strong>, which acts as the merchant of record for your purchase. Dodo Payments collects your payment details, charges you, works out and collects any sales tax, VAT or GST, and sends your receipt. Dodo Payments' own terms also apply to the purchase. We never see or store your full card details.</p>
    <List items={[
      <><Strong>One-time purchases</Strong> are charged once and unlock Pro on the account they were bought for. They do not renew.</>,
      <><Strong>Subscriptions</Strong> renew automatically at the end of each billing period, at the price shown at checkout, until you cancel. If you cancel, Pro stays on until the end of the period you have already paid for.</>,
      <><Strong>Free trials</Strong>, where offered, turn into a paid subscription when the trial ends unless you cancel before then. If you cancel during the trial, you are not charged.</>
    ]} />
    <p>To cancel a subscription, email <Mail subject="Cancel my Readimentary subscription" /> from the address on your account, and we will cancel it.</p>
  </>],
  ['Refunds', <>
    <p>If Pro isn't right for you, email <Mail subject="Readimentary refund" /> within 14 days of your payment and we will refund it in full. The refund goes back through Dodo Payments to the way you paid, and your account returns to the free plan.</p>
    <p>After 14 days, payments are not refundable, except where the law requires a refund or where a billing mistake was ours.</p>
  </>],
  ['Availability', <>
    <p>We work to keep Readimentary running, but we can't promise it will always be available or free of bugs. We may need to pause it for maintenance or fixes. Keep your own copies of your PDFs, since the reader stores its data in your browser and clearing your browser data removes it.</p>
  </>],
  ['No warranty', <>
    <p>The service is provided "as is" and "as available". As far as the law allows, we make no promises about it beyond those in these terms, including any promise that it fits a particular purpose.</p>
  </>],
  ['Limit of liability', <>
    <p>As far as the law allows, we are not liable for indirect or consequential losses, such as lost data, lost profits or lost time, that come from using or not being able to use Readimentary. Our total liability to you for any claim about the service is limited to the amount you paid us for it in the 12 months before the claim.</p>
    <p>Nothing in these terms limits any right you have under consumer protection law that can't be limited by agreement.</p>
  </>],
  ['Ending your account', <>
    <p>You can stop using Readimentary at any time, and you can ask us to delete your account by email. We may suspend or close an account that breaks these terms. If we close a paid account for a reason that is not a breach of these terms, we will refund the unused part of what you paid.</p>
  </>],
  ['Changes to these terms', <>
    <p>We may update these terms as the service changes. The date at the top of this page shows when they last changed. If a change matters for paid accounts, we will email those accounts before it takes effect. If you keep using the service after a change, the new terms apply.</p>
  </>],
  ['Law and disputes', <>
    <p>These terms are governed by the laws of India. Any dispute about them or about the service is subject to the courts in Bengaluru, Karnataka, India. Before going to court, please email us so we can try to sort it out together.</p>
  </>],
  ['Contact', <>
    <p>Questions about these terms: <Mail subject="Readimentary terms" />. Chirag Venkatesh, Bengaluru, India.</p>
  </>]
];

const privacy = [
  ['Who we are', <>
    <p>Readimentary is made and run by Chirag Venkatesh, an individual based in Bengaluru, India ("we", "us"). This policy explains what information Readimentary uses, why, and the choices you have. Questions go to <Mail subject="Readimentary privacy" />.</p>
  </>],
  ['What stays on your device', <>
    <p>Your PDFs are opened and read inside your browser. The files, the text taken from them, your library, chapter progress, reading settings and reading stats are saved in your browser's own storage (local storage and IndexedDB) on your device.</p>
    <p>This data is not uploaded to our servers. Clearing your browser's data for this site deletes it.</p>
  </>],
  ['What we store when you create an account', <>
    <List items={[
      <><Strong>Your email address</Strong>, to identify your account and contact you about it.</>,
      <><Strong>Your password</Strong>, if you sign up with email. We only store a salted, one-way hash of it, never the password itself.</>,
      <><Strong>Your Google account ID and email</Strong>, if you sign in with Google. We ask Google only for your basic profile, email and sign-in, and we don't get access to your Google files or contacts.</>,
      <><Strong>Basic details about the books in your library</Strong>: the title, page count, word count and how far processing has got. We use these to show your library and to apply your plan's book limit. The files themselves stay on your device.</>,
      <><Strong>Your plan</Strong>: whether you are on Free or Pro, when you upgraded, and the payment or subscription reference from our payment provider.</>
    ]} />
  </>],
  ['Payments', <>
    <p>Purchases are handled by <Strong>Dodo Payments</Strong>, our merchant of record. When you pay, Dodo Payments collects your name, email, billing address and payment details and processes them under its own privacy policy. We never receive or store your full card details.</p>
    <p>From Dodo Payments we receive confirmation of your payment or subscription: its status, the product bought, the dates and a reference ID. We use this only to turn Pro on or off for your account and to handle refunds and support.</p>
  </>],
  ['Reading battle', <>
    <p>If you play the reading battle, we store the name you choose, the answers you type and your results for that match. If you are signed in, your best score and the name you chose can appear on the weekly leaderboard that other players see. Use a nickname if you don't want your real name shown.</p>
    <p>If you choose to answer out loud, your voice is turned into text on your device. The speech model downloads once to your browser from a public file server, and your audio is not sent to us.</p>
  </>],
  ['Cookies', <>
    <p>We use one cookie, <span className="font-mono text-white/75">readimentary_session</span>. It keeps you signed in for up to 30 days and is removed when you sign out. It can't be read by scripts on the page.</p>
    <p>We don't use advertising cookies, analytics or tracking tools, and we don't follow you across other sites. Your browser also keeps your theme and reading settings in local storage on your device.</p>
  </>],
  ['Services we rely on', <>
    <p>We share information with these providers only so the service can work:</p>
    <List items={[
      <><Strong>Vercel</Strong> hosts the site and its server. Like any web host, it handles your IP address and browser details when you visit.</>,
      <><Strong>Our database provider</Strong> stores the account details listed above on our behalf.</>,
      <><Strong>Google</Strong> handles Google sign-in when you choose it. The site may also load its fonts from Google Fonts, which sees your IP address when the font files load.</>,
      <><Strong>Dodo Payments</Strong> handles checkout, billing, tax and receipts.</>
    ]} />
    <p>Some of these providers process data outside India. We don't sell your information, and we don't share it with advertisers.</p>
  </>],
  ['How long we keep it', <>
    <p>We keep your account details for as long as you have an account. If you ask us to delete your account, we delete its details within 30 days. Payment records are kept by Dodo Payments for as long as tax and accounting law requires.</p>
  </>],
  ['Your choices and rights', <>
    <p>You can ask us to show you the information we hold about you, correct it, give you a copy, or delete your account and its data. Email <Mail subject="Readimentary privacy request" /> from the address on your account and we will reply within 30 days. These rights apply wherever you live, including under India's Digital Personal Data Protection Act, 2023 and, for readers in Europe, the GDPR.</p>
  </>],
  ['Security', <>
    <p>The site uses HTTPS, passwords are stored only as salted hashes, and the sign-in cookie can't be read by page scripts. No system is perfectly secure, so please use a strong password that you don't use elsewhere.</p>
  </>],
  ['Children', <>
    <p>Readimentary is not meant for children. You need to be at least 18, or have the permission of a parent or guardian, to create an account. If you believe a child has given us information without that permission, email us and we will delete it.</p>
  </>],
  ['Changes to this policy', <>
    <p>If we change how we use your information, we will update this page and the date at the top. If a change is significant, we will email account holders before it takes effect.</p>
  </>],
  ['Contact', <>
    <p>Privacy questions or requests: <Mail subject="Readimentary privacy" />. Chirag Venkatesh, Bengaluru, India.</p>
  </>]
];

const PAGES = {
  terms: { eyebrow: 'Legal', title: 'Terms of Service', intro: 'The rules for using Readimentary and buying a Pro plan, in plain words.', sections: terms },
  privacy: { eyebrow: 'Legal', title: 'Privacy Policy', intro: 'What Readimentary stores, where it lives and who else sees it.', sections: privacy }
};

export default function LegalPage({ page }) {
  const content = PAGES[page];

  useEffect(() => {
    document.title = `${content.title} | Readimentary`;
    window.scrollTo(0, 0);
  }, [content.title]);

  const tab = (key, label) => (
    <a
      href={`/${key}`}
      aria-current={page === key ? 'page' : undefined}
      className={`rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.16em] transition-colors ${page === key ? 'border-amber-500/45 bg-amber-500/10 text-amber-400' : 'border-white/10 text-white/45 hover:text-white hover:border-white/25'}`}
    >
      {label}
    </a>
  );

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-black/85 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3">
            <div className="w-6 h-6 border border-amber-500/40 flex items-center justify-center"><div className="w-2 h-2 bg-amber-500" /></div>
            <span className="text-[10px] font-bold tracking-[0.32em] uppercase text-white/70">Readimentary</span>
          </a>
          <nav className="flex gap-2">
            {tab('terms', 'Terms')}
            {tab('privacy', 'Privacy')}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="flex items-center gap-3 text-[10px] tracking-[0.24em] uppercase text-amber-500/80 font-bold mb-6">
          <span className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_14px_rgba(245,158,11,.8)]" /> {content.eyebrow}
        </div>
        <h1 className="text-4xl md:text-6xl font-black tracking-[-0.04em] leading-[1.05] text-white">{content.title}</h1>
        <p className="mt-5 text-sm md:text-base leading-7 text-white/50 max-w-xl">{content.intro}</p>
        <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.16em] text-white/30">Last updated {UPDATED}</p>

        <div className="mt-10 border-t border-white/10">
          {content.sections.map(([title, body], i) => (
            <Section key={title} index={i + 1} title={title}>{body}</Section>
          ))}
        </div>
      </main>

      <footer className="w-full border-t border-white/[0.06] px-4 md:px-6 py-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[9px] text-white/25 tracking-[0.16em] uppercase">© 2026 Readimentary. All rights reserved.</p>
          <div className="flex gap-5 text-[10px] uppercase tracking-[0.16em] text-white/40">
            <a href="/" className="hover:text-white">Home</a>
            <a href="/terms" className="hover:text-white">Terms</a>
            <a href="/privacy" className="hover:text-white">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

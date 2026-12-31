import Link from "next/link";

const features = [
  {
    number: "01",
    eyebrow: "Understand the request",
    title: "Evidence-led request analysis",
    description: "Review a client message and organise the points BriefReady identifies as confirmed, unclear, or missing. Findings include supporting wording where available.",
    accent: "violet",
    symbol: "✦",
  },
  {
    number: "02",
    eyebrow: "Spot uncertainty",
    title: "Ambiguity spotlight",
    description: "Bring vague phrases into view so you can discuss what words like “modern”, “simple”, or “affordable” mean for this particular project.",
    accent: "coral",
    symbol: "⌕",
  },
  {
    number: "03",
    eyebrow: "Ask with purpose",
    title: "Prioritised clarification questions",
    description: "Review suggested questions, add client answers, and keep important decisions visible while shaping the project scope.",
    accent: "mint",
    symbol: "↗",
  },
  {
    number: "04",
    eyebrow: "Prepare the handoff",
    title: "Editable project brief",
    description: "Bring the project summary, findings, client answers, and deliverables into one brief that you can review and update.",
    accent: "butter",
    symbol: "▤",
  },
  {
    number: "05",
    eyebrow: "Keep work organised",
    title: "Saved analyses",
    description: "Save and reopen analyses in the same browser, so you can return to a project later on the device where it was saved.",
    accent: "violet",
    symbol: "◷",
  },
  {
    number: "06",
    eyebrow: "Review scope changes",
    title: "Change history",
    description: "Compare a revised client message with the previous version, review the differences, and accept an update when it is appropriate.",
    accent: "coral",
    symbol: "⟳",
  },
  {
    number: "07",
    eyebrow: "Take your brief with you",
    title: "PDF and TXT exports",
    description: "Export the current project brief as a PDF or plain-text file for your own review and handoff workflow.",
    accent: "mint",
    symbol: "↓",
  },
  {
    number: "08",
    eyebrow: "Start with an example",
    title: "Interactive sample project",
    description: "Explore a sample client request and see how the analysis workspace organises evidence, unclear wording, and open decisions.",
    accent: "butter",
    symbol: "◎",
  },
];

const accentClasses: Record<string, string> = {
  violet: "bg-[#EEE9FF] text-[#6544D5]",
  coral: "bg-[#FFF0EC] text-[#C56B5D]",
  mint: "bg-[#E5F4ED] text-[#34765B]",
  butter: "bg-[#FFF4D9] text-[#98712D]",
};

export default function FeaturesPage() {
  return (
    <main className="min-h-screen bg-[#F7F5FC] text-[#241D31]">
      <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xl font-black tracking-tight text-[#251A34] sm:text-2xl">
            BriefReady<span className="text-[#FF826F]">.</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm font-semibold">
            <Link href="/" className="text-[#777184] transition hover:text-[#7654E8]">Home</Link>
            <Link href="/#client-request" className="rounded-xl bg-[#7654E8] px-4 py-2.5 text-white shadow-sm transition hover:bg-[#5D3ACB]">
              Open workspace <span aria-hidden="true">→</span>
            </Link>
          </nav>
        </header>

        <section className="relative mt-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#251A34] via-[#49336F] to-[#7654E8] px-6 py-12 text-white shadow-[0_22px_54px_rgba(69,48,115,.18)] sm:px-10 sm:py-16">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/15 shadow-[0_0_0_30px_rgba(255,255,255,.035),0_0_0_65px_rgba(255,255,255,.025)]" />
          <div className="relative max-w-3xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.22em] text-[#FFE6A7]">The BriefReady toolkit</p>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-[-.045em] sm:text-6xl">Less guessing.<br /><span className="text-[#FFE6A7]">More clarity.</span></h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#E8DFF7] sm:text-base">
              From the first client message to a structured project brief, BriefReady helps you review what is known, notice what is unclear, and keep decisions organised.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/#client-request" className="rounded-xl bg-[#FFE6A7] px-5 py-3 text-sm font-extrabold text-[#342543] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#FFF0C8]">Start an analysis <span aria-hidden="true">→</span></Link>
              <Link href="/#sample-project" className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">Explore the sample</Link>
            </div>
          </div>
          <div className="relative mt-10 grid max-w-2xl grid-cols-3 gap-3 border-t border-white/15 pt-5">
            <div><p className="text-lg font-black text-white">01</p><p className="mt-1 text-[11px] text-[#E8DFF7]">Review evidence</p></div>
            <div><p className="text-lg font-black text-white">02</p><p className="mt-1 text-[11px] text-[#E8DFF7]">Clarify decisions</p></div>
            <div><p className="text-lg font-black text-white">03</p><p className="mt-1 text-[11px] text-[#E8DFF7]">Shape the brief</p></div>
          </div>
        </section>

        <section className="mt-12 sm:mt-16">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">What you can do</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">A clearer start to every project.</h2>
            <p className="mt-3 text-sm leading-6 text-[#777184]">Explore the tools available in the current BriefReady workspace.</p>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article key={feature.number} className="group rounded-2xl border border-[#E8E2F1] bg-white p-5 shadow-[0_6px_22px_rgba(45,35,70,.035)] transition hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(45,35,70,.08)]">
                <div className="flex items-center justify-between">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl font-black ${accentClasses[feature.accent]}`}>{feature.symbol}</span>
                  <span className="text-xs font-bold tracking-widest text-[#B1AABC]">{feature.number}</span>
                </div>
                <p className="mt-5 text-[9px] font-extrabold uppercase tracking-[.16em] text-[#8B8498]">{feature.eyebrow}</p>
                <h3 className="mt-2 text-base font-extrabold leading-6 text-[#241D31]">{feature.title}</h3>
                <p className="mt-2 text-xs leading-6 text-[#777184]">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-5 rounded-3xl border border-[#E8E2F1] bg-white p-6 sm:mt-16 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">A note on how it works</p>
            <h2 className="mt-2 text-xl font-black tracking-tight">Transparent by design.</h2>
            <p className="mt-2 text-sm leading-6 text-[#777184]">
              The current analyser uses rule-based pattern matching, not an AI language model. Results can miss context or unusual wording, so review findings and confirm important decisions directly with the client. Saved analyses stay in the same browser on the same device; they are not synced to an account or cloud.
            </p>
          </div>
          <Link href="/" className="inline-flex items-center justify-center rounded-xl border border-[#DED5FF] bg-[#F7F5FC] px-5 py-3 text-sm font-extrabold text-[#5D3ACB] transition hover:bg-[#EEE9FF]">
            Back to BriefReady <span aria-hidden="true" className="ml-2">→</span>
          </Link>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 py-8 text-xs text-[#8B8498]">
          <p>© {new Date().getFullYear()} BriefReady. Clarity before creation.</p>
          <Link href="/" className="font-semibold text-[#7654E8] hover:underline">Return to workspace</Link>
        </footer>
      </div>
    </main>
  );
}

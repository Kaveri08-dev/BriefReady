"use client";

import { useMemo, useState } from "react";
import jsPDF from "jspdf";

type Category = "Confirmed" | "Unclear" | "Missing";
type Finding = {
  id: string;
  category: Category;
  text: string;
  explanation: string;
  evidence: string;
};
type Question = {
  id: string;
  question: string;
  impact: "High" | "Medium";
  reason: string;
  answer: string;
};
type ChangeReport = {
  added: string[];
  removed: string[];
  unchanged: string[];
};

const sampleMessage =
  "Hi, I need a modern and professional website for my photography business. Please include an About page, a portfolio showcase, and a contact form. The design should be simple and user-friendly. I need it ASAP. My budget is affordable.";

const vagueTerms: Record<string, string> = {
  modern: "The client has not described the visual style. Ask for examples, preferred colours, or reference websites.",
  professional: "Professional can mean different things to different clients. Ask what style and impression they expect.",
  simple: "Simple could refer to the design, navigation, number of pages, or feature set. Ask which part should be simple.",
  "user-friendly": "Ask which tasks visitors should be able to complete easily and whether the client has examples.",
  attractive: "Ask for preferred colours, visual references, and the audience the design should appeal to.",
  affordable: "A specific budget or budget range is needed to estimate a realistic scope.",
  cheap: "Ask for a budget range and clarify which features are essential.",
  asap: "ASAP is not a date. Ask for the exact delivery date and any important milestones.",
  soon: "Ask for a specific delivery date rather than relying on 'soon'.",
  fast: "Ask which deliverables are urgent and what date is required.",
  "high quality": "Ask what quality standards, examples, or acceptance criteria the client expects.",
  quickly: "Ask for a specific target date and whether the scope can be prioritised.",
  easy: "Ask which user task should be easy and what the expected user journey is.",
  best: "Ask which measurable criteria define the best result for this project.",
};

function splitSentences(value: string): string[] {
  return value
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function buildAnalysis(source: string): { findings: Finding[]; questions: Question[]; deliverables: string[] } {
  const sentences = splitSentences(source);
  const findings: Finding[] = [];
  const questions: Question[] = [];
  const deliverables: string[] = [];
  const seen = new Set<string>();

  function addFinding(finding: Omit<Finding, "id">) {
    const key = finding.category + "|" + finding.text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({ ...finding, id: makeId() });
  }

  function addQuestion(question: string, impact: "High" | "Medium", reason: string) {
    if (questions.some((item) => item.question.toLowerCase() === question.toLowerCase())) return;
    questions.push({ id: makeId(), question, impact, reason, answer: "" });
  }

  // Explicit requests are treated as confirmed only when their exact sentence is retained as evidence.
  const requestPattern = /\b(i need|we need|i want|we want|would like|please include|please add|please create|please build|must have|should include|include|add|create|build|provide|develop|make a|make an|website|web site|app|application|page|section|form|booking|checkout|payment|portfolio|gallery|login|dashboard|search|filter|contact)\b/i;
  for (const sentence of sentences) {
    if (requestPattern.test(sentence) && !/\b(asap|as soon as possible|soon|quickly|affordable|cheap|modern|professional|simple|user-friendly)\b/i.test(sentence)) {
      addFinding({
        category: "Confirmed",
        text: sentence,
        explanation: "This sentence contains an explicit request. Check that the quote accurately represents the client's intended scope.",
        evidence: sentence,
      });
      deliverables.push("Plan and deliver: " + sentence);
    }
  }

  // Highlight vague wording while preserving the exact sentence as evidence.
  for (const sentence of sentences) {
    for (const term of Object.keys(vagueTerms)) {
      if (sentence.toLowerCase().includes(term)) {
        addFinding({
          category: "Unclear",
          text: term,
          explanation: vagueTerms[term],
          evidence: sentence,
        });
        const high = /asap|soon|quickly|affordable|cheap/.test(term);
        addQuestion(
          term === "asap" || term === "soon" || term === "quickly"
            ? "What exact delivery date and milestones do you expect?"
            : term === "affordable" || term === "cheap"
              ? "What is the expected budget or budget range?"
              : "What exactly do you mean by '" + term + "'? Can you share an example?",
          high ? "High" : "Medium",
          high ? "This decision affects the project plan, cost, or delivery schedule." : "Clarifying this wording reduces the risk of building the wrong result."
        );
      }
    }
  }

  const lower = source.toLowerCase();
  const missingChecks = [
    {
      key: "Deadline",
      present: /\b(by|before|on)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2}|\d{4}-\d{2}-\d{2})\b|\b(deadline|due date)\b/i.test(source),
      question: "What exact delivery date and milestones do you expect?",
      reason: "The timeline affects scope and delivery planning.",
    },
    {
      key: "Budget",
      present: /\b(budget|cost|price|fee|₹|rs\.?|inr|\$|€|£)\s*[:\-]?\s*(\d|[a-z])/i.test(source) && !/\b(affordable|cheap|not sure|undecided|not decided)\b/i.test(source),
      question: "What is the expected budget or budget range?",
      reason: "Budget helps determine a realistic scope and priorities.",
    },
    {
      key: "Target audience",
      present: /\b(for|targeting|target audience|customers|users|visitors|clients|students|parents|businesses|photographers|patients)\b/i.test(source),
      question: "Who is the main audience, and what should they be able to do?",
      reason: "Audience needs influence content, design, and functionality.",
    },
    {
      key: "Content and assets",
      present: /\b(we will provide|i will provide|client will provide|photos|images|copy|content|text|logo|brand guide|assets)\b/i.test(source),
      question: "Who will provide the text, images, logo, and other project assets?",
      reason: "Content ownership affects schedule and deliverables.",
    },
    {
      key: "Platform and devices",
      present: /\b(mobile|desktop|tablet|ios|android|browser|responsive|web app|website|web site)\b/i.test(source),
      question: "Which platforms and devices must the result support?",
      reason: "Platform requirements can change the implementation effort.",
    },
  ];

  for (const item of missingChecks) {
    if (!item.present) {
      addFinding({
        category: "Missing",
        text: item.key,
        explanation: "The client message does not provide this decision. Do not assume an answer.",
        evidence: "",
      });
      addQuestion(item.question, item.key === "Deadline" || item.key === "Budget" ? "High" : "Medium", item.reason);
    }
  }

  // Ordering, payments, booking, and authentication can substantially change scope.
  if (/\b(order|ordering|checkout|payment|pay online|book|booking|appointment|reservation)\b/i.test(source) &&
      !/\b(by phone|phone call|cash on delivery|online payment|card payment|payment gateway|order request form|request form)\b/i.test(source)) {
    addFinding({
      category: "Unclear",
      text: "Transaction or booking flow",
      explanation: "The request mentions an order, payment, or booking, but the exact customer journey is not specified.",
      evidence: sentences.find((s) => /\b(order|ordering|checkout|payment|pay online|book|booking|appointment|reservation)\b/i.test(s)) || "",
    });
    addQuestion("How should the order, payment, or booking process work from start to finish?", "High", "This answer can significantly change functionality, cost, and scope.");
  }

  const ranked = questions.sort((a, b) => {
    if (a.impact === b.impact) return 0;
    return a.impact === "High" ? -1 : 1;
  });

  return {
    findings,
    questions: ranked,
    deliverables: unique(deliverables),
  };
}

function compareMessages(oldText: string, newText: string): ChangeReport {
  const oldParts = unique(splitSentences(oldText).map((s) => s.toLowerCase()));
  const newParts = unique(splitSentences(newText).map((s) => s.toLowerCase()));
  const oldSet = new Set(oldParts);
  const newSet = new Set(newParts);
  return {
    added: splitSentences(newText).filter((s) => !oldSet.has(s.toLowerCase())),
    removed: splitSentences(oldText).filter((s) => !newSet.has(s.toLowerCase())),
    unchanged: splitSentences(newText).filter((s) => oldSet.has(s.toLowerCase())),
  };
}

export default function Home() {
  const [message, setMessage] = useState("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [summary, setSummary] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [clientReply, setClientReply] = useState("");
  const [replyLog, setReplyLog] = useState<string[]>([]);
  const [updateMessage, setUpdateMessage] = useState("");
  const [changeReport, setChangeReport] = useState<ChangeReport | null>(null);
  const [previousMessage, setPreviousMessage] = useState("");
  const [newDeliverable, setNewDeliverable] = useState("");
  const [notice, setNotice] = useState("");

  const sourceText = useMemo(
    () => [message, ...replyLog].filter(Boolean).join("\n\n"),
    [message, replyLog]
  );

  function analyze(text = sourceText) {
    if (!text.trim()) {
      setNotice("Paste a client message before analysing it.");
      return;
    }
    const result = buildAnalysis(text);
    setFindings(result.findings);
    setQuestions(result.questions);
    setDeliverables(result.deliverables);
    setCompleted([]);
    setSummary(
      "PROJECT SUMMARY\n\nClient request:\n" + message +
      "\n\nConfirmed points: " + result.findings.filter((f) => f.category === "Confirmed").length +
      "\nUnclear points: " + result.findings.filter((f) => f.category === "Unclear").length +
      "\nMissing decisions: " + result.findings.filter((f) => f.category === "Missing").length +
      "\n\nPlease review every finding and confirm decisions with the client."
    );
    setAnalyzed(true);
    setNotice("Analysis updated. Review every item before sharing the brief.");
  }

  function recordReply() {
    if (!clientReply.trim()) {
      setNotice("Enter the client's reply first.");
      return;
    }
    const next = replyLog.concat("Client reply: " + clientReply.trim());
    setReplyLog(next);
    setClientReply("");
    const result = buildAnalysis([message, ...next].filter(Boolean).join("\n\n"));
    setFindings(result.findings);
    setQuestions(result.questions);
    setDeliverables(result.deliverables);
    setCompleted([]);
    setAnalyzed(true);
    setNotice("Client reply recorded in this browser session and the analysis was refreshed.");
  }

  function compareUpdate() {
    if (!updateMessage.trim() || !message.trim()) {
      setNotice("Add the updated full client message and an existing message to compare.");
      return;
    }
    setChangeReport(compareMessages(message, updateMessage));
    setNotice("Comparison ready. Review changes before accepting the update.");
  }

  function acceptUpdate() {
    if (!updateMessage.trim()) return;
    setPreviousMessage(message);
    setMessage(updateMessage.trim());
    setUpdateMessage("");
    setChangeReport(null);
    setReplyLog([]);
    const result = buildAnalysis(updateMessage.trim());
    setFindings(result.findings);
    setQuestions(result.questions);
    setDeliverables(result.deliverables);
    setCompleted([]);
    setAnalyzed(true);
    setSummary("UPDATED PROJECT SUMMARY\n\n" + updateMessage.trim() + "\n\nReview the detected changes and confirm all decisions with the client.");
    setNotice("Updated client message accepted. The previous version is retained in the change history below.");
  }

  function updateFinding(id: string, patch: Partial<Finding>) {
    setFindings((current) => current.map((finding) => {
      if (finding.id !== id) return finding;
      const next = { ...finding, ...patch };
      if (next.category === "Confirmed" && (!next.evidence.trim() || !sourceText.includes(next.evidence.trim()))) {
        next.category = "Unclear";
        next.explanation = "This cannot be marked Confirmed until its evidence is an exact quote from the client message or recorded reply.";
      }
      return next;
    }));
  }

  function addFinding() {
    setFindings((current) => current.concat({
      id: makeId(),
      category: "Unclear",
      text: "New point to review",
      explanation: "Edit this item and add an exact client quote if one exists.",
      evidence: "",
    }));
  }

  function addDeliverable() {
    if (!newDeliverable.trim()) return;
    setDeliverables((current) => unique(current.concat(newDeliverable.trim())));
    setNewDeliverable("");
  }

  function toggleDeliverable(item: string) {
    setCompleted((current) => current.includes(item) ? current.filter((x) => x !== item) : current.concat(item));
  }

  function recordAnswer(id: string) {
    const question = questions.find((item) => item.id === id);
    if (!question || !question.answer.trim()) {
      setNotice("Enter the client's answer before recording it.");
      return;
    }
    setReplyLog((current) => current.concat("Client answer to '" + question.question + "': " + question.answer.trim()));
    setNotice("Client answer recorded in this browser session. Re-analyse to refresh evidence and findings.");
  }

  function exportText(): string {
    return [
      "BRIEFREADY PROJECT BRIEF",
      "========================",
      "",
      "PROJECT SUMMARY",
      summary,
      "",
      "CURRENT CLIENT MESSAGE",
      message,
      "",
      "CLIENT REPLIES AND ANSWERS",
      ...(replyLog.length ? replyLog : ["No replies recorded."]),
      "",
      "FINDINGS",
      ...findings.map((f) => "[" + f.category + "] " + f.text + "\n" + f.explanation + "\nEvidence: " + (f.evidence || "No supporting quote provided.") ),
      "",
      "QUESTIONS AND ANSWERS",
      ...questions.map((q) => "[" + q.impact + "] " + q.question + "\nReason: " + q.reason + "\nClient answer: " + (q.answer || "Not answered yet.")),
      "",
      "DELIVERABLES",
      ...deliverables.map((d) => (completed.includes(d) ? "[x] " : "[ ] ") + d),
      "",
      "CHANGE HISTORY",
      previousMessage ? "Previous version:\n" + previousMessage : "No accepted update yet.",
      "",
      "Note: The current analyser is rule-based. Verify every requirement with the client.",
    ].join("\n");
  }

  function downloadTxt() {
    const blob = new Blob([exportText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "BriefReady-Project-Brief.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadPdf() {
    const pdf = new jsPDF();
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const margin = 18;
    let y = 20;
    const addText = (text: string, bold = false) => {
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(bold ? 12 : 9);
      const lines = pdf.splitTextToSize(text, width - margin * 2);
      lines.forEach((line: string) => {
        if (y > height - 18) {
          pdf.addPage();
          y = 20;
        }
        pdf.text(line, margin, y);
        y += bold ? 7 : 5;
      });
      y += 2;
    };
    addText("BriefReady — Project Brief", true);
    addText("Original client message");
    addText(message);
    addText("Project summary", true);
    addText(summary);
    addText("Client replies and answers", true);
    replyLog.forEach((item) => addText(item));
    addText("Findings: Confirmed / Unclear / Missing", true);
    findings.forEach((f) => {
      addText("[" + f.category + "] " + f.text, true);
      addText(f.explanation);
      addText("Evidence: " + (f.evidence || "No supporting quote provided."));
    });
    addText("Questions and client answers", true);
    questions.forEach((q) => {
      addText("[" + q.impact + "] " + q.question, true);
      addText("Reason: " + q.reason);
      addText("Answer: " + (q.answer || "Not answered yet."));
    });
    addText("Deliverables checklist", true);
    deliverables.forEach((d) => addText((completed.includes(d) ? "[x] " : "[ ] ") + d));
    if (previousMessage) {
      addText("Previous message version", true);
      addText(previousMessage);
    }
    const total = pdf.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.text("BriefReady | Page " + i + " of " + total, width / 2, height - 8, { align: "center" });
    }
    pdf.save("BriefReady-Project-Brief.pdf");
  }

  const confirmedCount = findings.filter((f) => f.category === "Confirmed").length;
  const unclearCount = findings.filter((f) => f.category === "Unclear").length;
  const missingCount = findings.filter((f) => f.category === "Missing").length;
  const progress = deliverables.length ? Math.round((completed.length / deliverables.length) * 100) : 0;

  return (
    <main className="min-h-screen bg-[#F2F7F8] text-[#10213A]">
      <header className="border-b border-[#DCE9EC] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xl font-black tracking-tight text-[#10213A]">BriefReady<span className="text-[#19C6C2]">.</span></p>
            <p className="text-xs text-slate-500">Clear project briefs before work begins</p>
          </div>
          <a className="text-sm font-semibold text-[#087F83] underline" href="https://github.com/Kaveri08-dev/BriefReady">Source code</a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <section className="relative mb-8 overflow-hidden rounded-[2rem] bg-[#101C3A] px-6 py-9 text-white shadow-xl shadow-[#10213A]/10 sm:px-9 sm:py-12">
          <p className="text-xs font-bold uppercase tracking-[.24em] text-[#65E6DF]">CLIENT REQUEST WORKSPACE · PROJECT CLARITY</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-black tracking-tight sm:text-5xl">Turn vague requests into <span className="text-[#65E6DF]">clear projects.</span></h1>
          <p className="mt-4 max-w-3xl leading-7 text-[#D2DCEB]">Separate what the client actually said from unclear wording and missing decisions. Keep the evidence visible, record replies, compare updates, and prepare an editable brief.</p>
        </section>

        <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
          <label htmlFor="client-message" className="block text-lg font-bold">1. Original client message</label>
          <p className="mb-3 mt-1 text-sm text-slate-500">Paste the complete request. The original wording is kept visible for evidence checking.</p>
          <textarea id="client-message" value={message} onChange={(e) => { setMessage(e.target.value); setAnalyzed(false); }} rows={7} className="w-full rounded-xl border border-slate-300 p-4 leading-6 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" placeholder="Paste the client's full message here..." />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => { setMessage(sampleMessage); setAnalyzed(false); }} className="rounded-xl border border-[#BCEDEA] bg-[#E6FAF8] px-4 py-3 text-sm font-bold text-[#087F83] transition hover:bg-[#D3F5F2]">Try sample message</button>
            <button type="button" onClick={() => { setMessage(""); setReplyLog([]); setAnalyzed(false); setNotice(""); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold">Clear</button>
            <button type="button" onClick={() => analyze()} className="rounded-xl bg-[#19C6C2] px-6 py-3 text-sm font-extrabold text-[#10213A] shadow-lg shadow-[#19C6C2]/20 transition hover:bg-[#65E6DF]">Analyse request</button>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">This version uses transparent rule-based analysis, not an AI model. It may miss unusual wording. A quote is evidence of what was said, not proof that the meaning is fully understood.</p>
        </section>

        {notice && <p role="status" aria-live="polite" className="mt-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}

        {analyzed && (
          <div className="mt-8 space-y-8">
            <section className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-green-200 bg-green-50 p-5"><p className="text-sm font-semibold text-green-900">Confirmed</p><p className="mt-2 text-3xl font-black text-green-800">{confirmedCount}</p></div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-sm font-semibold text-amber-900">Unclear</p><p className="mt-2 text-3xl font-black text-amber-800">{unclearCount}</p></div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5"><p className="text-sm font-semibold text-rose-900">Missing</p><p className="mt-2 text-3xl font-black text-rose-800">{missingCount}</p></div>
            </section>

            <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#087F83]">Review and edit</p><h2 className="mt-1 text-2xl font-black">Evidence-checked findings</h2></div><button type="button" onClick={addFinding} className="rounded-lg border border-[#A9E4E1] bg-[#F0FBFA] px-4 py-2 text-sm font-bold text-[#087F83]">+ Add finding</button></div>
              <p className="mt-2 text-sm text-slate-500">Change a finding's category, wording, explanation, or evidence. A finding cannot remain Confirmed unless its evidence is an exact quote in the original message or recorded replies.</p>
              <div className="mt-5 space-y-4">
                {findings.map((f) => {
                  const evidenceValid = Boolean(f.evidence.trim() && sourceText.includes(f.evidence.trim()));
                  return (
                    <article key={f.id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
                        <label className="text-sm font-semibold">Category
                          <select aria-label="Finding category" value={f.category} onChange={(e) => updateFinding(f.id, { category: e.target.value as Category })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">
                            <option>Confirmed</option><option>Unclear</option><option>Missing</option>
                          </select>
                        </label>
                        <label className="text-sm font-semibold">Finding
                          <input value={f.text} onChange={(e) => updateFinding(f.id, { text: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 p-2" />
                        </label>
                      </div>
                      <label className="mt-3 block text-sm font-semibold">Explanation
                        <textarea value={f.explanation} onChange={(e) => updateFinding(f.id, { explanation: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal" />
                      </label>
                      <label className="mt-3 block text-sm font-semibold">Evidence quote (must match the client text exactly to confirm)
                        <textarea value={f.evidence} onChange={(e) => updateFinding(f.id, { evidence: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal" placeholder="Paste the exact client wording, or leave blank if missing." />
                      </label>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className={"text-xs " + (f.category === "Confirmed" && !evidenceValid ? "text-red-700" : "text-slate-500")}>{f.category === "Confirmed" ? (evidenceValid ? "Exact quote found in client text." : "Not confirmed: add an exact supporting quote.") : f.category === "Missing" ? "No supporting statement was found; ask the client." : "Review this point with the client."}</p>
                        <button type="button" onClick={() => setFindings((current) => current.filter((item) => item.id !== f.id))} className="text-xs font-semibold text-red-700 underline">Remove finding</button>
                      </div>
                    </article>
                  );
                })}
                {findings.length === 0 && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No findings were generated. You can add one manually.</p>}
              </div>
            </section>

            <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F83]">Client conversation</p><h2 className="mt-1 text-2xl font-black">Record client answers</h2>
              <p className="mt-2 text-sm text-slate-500">Enter a reply from the client. It is kept in this active browser session and included when the findings are refreshed.</p>
              <textarea value={clientReply} onChange={(e) => setClientReply(e.target.value)} rows={3} className="mt-4 w-full rounded-xl border border-slate-300 p-3" placeholder="Paste or type the client's answer..." />
              <button type="button" onClick={recordReply} className="mt-3 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white">Record client reply and re-analyse</button>
              {replyLog.length > 0 && <div className="mt-4 rounded-xl bg-slate-50 p-4"><h3 className="font-bold">Recorded conversation</h3>{replyLog.map((reply, i) => <p key={i} className="mt-2 text-sm leading-6 text-slate-700">{reply}</p>)}</div>}
            </section>

            <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F83]">Decision Change Detector</p><h2 className="mt-1 text-2xl font-black">Compare a later client message</h2>
              <p className="mt-2 text-sm text-slate-500">Paste the complete updated message. BriefReady compares its sentences with the current version and shows what was added, removed, or unchanged before you accept it.</p>
              <textarea value={updateMessage} onChange={(e) => { setUpdateMessage(e.target.value); setChangeReport(null); }} rows={5} className="mt-4 w-full rounded-xl border border-slate-300 p-3" placeholder="Paste the updated full client message here..." />
              <div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={compareUpdate} className="rounded-xl border border-[#A9E4E1] bg-[#F0FBFA] px-5 py-3 text-sm font-bold text-[#087F83] transition hover:bg-[#DDF7F5]">Compare changes</button>{changeReport && <button type="button" onClick={acceptUpdate} className="rounded-xl bg-[#19C6C2] px-5 py-3 text-sm font-extrabold text-[#10213A] shadow-sm transition hover:bg-[#65E6DF]">Accept update and refresh brief</button>}</div>
              {changeReport && <div className="mt-5 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl bg-green-50 p-4"><h3 className="font-bold text-green-900">Added ({changeReport.added.length})</h3>{changeReport.added.map((s, i) => <p key={i} className="mt-2 text-sm text-green-900">+ {s}</p>)}{!changeReport.added.length && <p className="mt-2 text-sm text-slate-500">None</p>}</div>
                <div className="rounded-xl bg-rose-50 p-4"><h3 className="font-bold text-rose-900">Removed ({changeReport.removed.length})</h3>{changeReport.removed.map((s, i) => <p key={i} className="mt-2 text-sm text-rose-900">− {s}</p>)}{!changeReport.removed.length && <p className="mt-2 text-sm text-slate-500">None</p>}</div>
                <div className="rounded-xl bg-blue-50 p-4"><h3 className="font-bold text-blue-900">Unchanged ({changeReport.unchanged.length})</h3>{changeReport.unchanged.map((s, i) => <p key={i} className="mt-2 text-sm text-blue-900">= {s}</p>)}{!changeReport.unchanged.length && <p className="mt-2 text-sm text-slate-500">None</p>}</div>
              </div>}
              {previousMessage && <details className="mt-4 rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer font-semibold">View previous accepted message</summary><p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{previousMessage}</p></details>}
            </section>

            <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F83]">Impact-based ranking</p><h2 className="mt-1 text-2xl font-black">Questions to ask the client</h2>
              <p className="mt-2 text-sm text-slate-500">High-impact questions appear first. Add the client's answer to keep a record.</p>
              <div className="mt-5 space-y-4">
                {questions.map((q) => <article key={q.id} className="rounded-xl border border-slate-200 p-4">
                  <span className={"rounded-full px-3 py-1 text-xs font-bold " + (q.impact === "High" ? "bg-amber-100 text-amber-900" : "bg-blue-100 text-blue-900")}>{q.impact} impact</span>
                  <h3 className="mt-3 font-bold">{q.question}</h3><p className="mt-1 text-sm text-slate-500">{q.reason}</p>
                  <label className="mt-3 block text-sm font-semibold">Client's answer
                    <textarea value={q.answer} onChange={(e) => setQuestions((current) => current.map((item) => item.id === q.id ? { ...item, answer: e.target.value } : item))} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal" placeholder="Enter the answer here..." />
                  </label>
                  <button type="button" onClick={() => recordAnswer(q.id)} className="mt-2 text-sm font-bold text-blue-800 underline">Record answer</button>
                </article>)}
              </div>
            </section>

            <section className="rounded-3xl border border-[#DCE9EC] bg-white p-5 shadow-[0_12px_35px_rgba(16,28,58,0.045)] sm:p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F83]">Editable project brief</p><h2 className="mt-1 text-2xl font-black">Project summary</h2>
              <textarea aria-label="Editable project summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={7} className="mt-4 w-full rounded-xl border border-slate-300 p-4 leading-6" />
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-black">Deliverables checklist</h3><span className="rounded-full bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800">{completed.length}/{deliverables.length} complete · {progress}%</span></div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-blue-700 transition-all" style={{ width: progress + "%" }} /></div>
              <div className="mt-4 space-y-2">{deliverables.map((item) => <label key={item} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3"><input type="checkbox" checked={completed.includes(item)} onChange={() => toggleDeliverable(item)} className="h-4 w-4" /><span className={completed.includes(item) ? "text-slate-400 line-through" : "text-slate-800"}>{item}</span></label>)}</div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={newDeliverable} onChange={(e) => setNewDeliverable(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 p-3" placeholder="Add a deliverable..." /><button type="button" onClick={addDeliverable} className="rounded-lg border border-[#A9E4E1] bg-[#F0FBFA] px-4 py-3 text-sm font-bold text-[#087F83]">Add deliverable</button></div>
              <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={downloadTxt} className="rounded-xl border border-[#A9E4E1] bg-[#F0FBFA] px-5 py-3 text-sm font-bold text-[#087F83] transition hover:bg-[#DDF7F5]">Download TXT</button><button type="button" onClick={downloadPdf} className="rounded-xl bg-[#19C6C2] px-5 py-3 text-sm font-extrabold text-[#10213A] shadow-sm transition hover:bg-[#65E6DF]">Export PDF</button></div>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
              <h2 className="font-bold">Important accuracy and privacy note</h2>
              <p className="mt-2">This release uses rule-based pattern matching, not an LLM. It cannot understand every possible message or guarantee that no requirement is missed. Confirmed items require an exact supporting quote, but a human must still verify meaning with the client. Replies and edits are held in the active page session and are not saved to an account or database.</p>
            </section>
          </div>
        )}
        <footer className="mt-12 border-t border-[#DCE9EC] pt-6 text-sm text-slate-500">BriefReady · Don&apos;t guess. Ask before you build.</footer>
      </div>
    </main>
  );
}

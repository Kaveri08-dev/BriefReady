"use client";

import { useEffect, useMemo, useState } from "react";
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
type SavedAnalysis = {
  id: string;
  title: string;
  createdAt: string;
  message: string;
  findings: Finding[];
  questions: Question[];
  deliverables: string[];
  completed: string[];
  summary: string;
  replyLog: string[];
  previousMessage: string;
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
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [savedNotice, setSavedNotice] = useState("");

  const sourceText = useMemo(
    () => [message, ...replyLog].filter(Boolean).join("\n\n"),
    [message, replyLog]
  );

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("briefready-saved-analyses-v1");
      if (stored) setSavedAnalyses(JSON.parse(stored) as SavedAnalysis[]);
    } catch {
      setSavedNotice("My projects could not be loaded from this browser.");
    }
  }, []);

  function persistSavedAnalyses(items: SavedAnalysis[]) {
    setSavedAnalyses(items);
    try {
      window.localStorage.setItem("briefready-saved-analyses-v1", JSON.stringify(items));
    } catch {
      setSavedNotice("Your browser could not save this analysis. Try exporting the brief instead.");
    }
  }

  function saveCurrentAnalysis() {
    if (!analyzed || !message.trim()) return;
    const item: SavedAnalysis = {
      id: makeId(),
      title: message.trim().replace(/\s+/g, " ").slice(0, 58) || "Untitled project",
      createdAt: new Date().toISOString(),
      message, findings, questions, deliverables, completed, summary, replyLog, previousMessage,
    };
    persistSavedAnalyses([item, ...savedAnalyses].slice(0, 30));
    setSavedNotice("Analysis saved on this device in this browser.");
  }

  function openSavedAnalysis(item: SavedAnalysis) {
    setMessage(item.message);
    setFindings(item.findings);
    setQuestions(item.questions);
    setDeliverables(item.deliverables);
    setCompleted(item.completed);
    setSummary(item.summary);
    setReplyLog(item.replyLog);
    setPreviousMessage(item.previousMessage);
    setAnalyzed(true);
    setNotice("Saved analysis opened. You can continue editing it.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteSavedAnalysis(id: string) {
    persistSavedAnalyses(savedAnalyses.filter((item) => item.id !== id));
    setSavedNotice("Saved analysis deleted from this browser.");
  }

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
    <main className="min-h-screen bg-[#F7F6FC] text-[#202842]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[248px] shrink-0 border-r border-[#E9E2E8] bg-gradient-to-b from-[#172554] via-[#20285A] to-[#173B59] px-5 py-7 text-white lg:flex lg:flex-col">
          <a href="#overview" className="text-2xl font-black tracking-tight">BriefReady<span className="text-[#19C6C2]">.</span></a>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[.18em] text-[#9AAAC3]">Your project clarity studio</p>
          <div className="mt-10">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#7F91AD]">Workspace</p>
            <nav className="space-y-1 text-sm">
              <a href="#overview" className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3 font-semibold text-white"><span className="text-[#8BF0E9]">⌂</span> Home</a>
              <a href="#client-request" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>✦</span> New analysis</a>
              <a href="#saved-analyses" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>▣</span> My projects</a>
              <a href="#spotlight" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>✳</span> Ambiguity spotlight</a>
              <a href="#questions" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>↗</span> Priority questions</a>
              <a href="#brief" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>▤</span> Project brief</a>
              <a href="#changes" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[#C7D2E2] transition hover:bg-white/10 hover:text-white"><span>⟳</span> Change history</a>
            </nav>
          </div>
          <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#7564B5] text-lg font-black text-[#25283B]">✦</div>
            <p className="text-sm font-bold">Clarity before creation.</p>
            <p className="mt-1 text-xs leading-5 text-[#AAB8CC]">Make decisions visible before the work begins.</p>
          </div>
          <a className="mt-5 text-xs font-semibold text-[#E9C1B8] hover:underline" href="https://github.com/Kaveri08-dev/BriefReady">View source code ↗</a>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[#E9E2E8] bg-white/90 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-7">
              <div className="lg:hidden">
                <p className="text-lg font-black tracking-tight">BriefReady<span className="text-[#19C6C2]">.</span></p>
                <p className="text-[10px] text-slate-500">Project command centre</p>
              </div>
              <div className="hidden lg:block">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#7564B5]">Your workspace</p>
                <p className="text-sm font-bold text-[#25283B]">Welcome to your workspace</p>
              </div>
              <a href="#client-request" className="rounded-xl bg-[#B8A6DB] px-4 py-2.5 text-xs font-extrabold text-[#25283B] shadow-sm transition hover:bg-[#62519F] sm:text-sm">+ New analysis</a>
            </div>
            <nav className="flex gap-2 overflow-x-auto border-t border-[#EEF2F3] px-4 py-2 lg:hidden">
              <a href="#overview" className="shrink-0 rounded-lg bg-[#F1EDFA] px-3 py-2 text-xs font-bold text-[#6F638F]">Home</a>
              <a href="#client-request" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">New analysis</a>
              <a href="#saved-analyses" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">My projects</a>
              <a href="#spotlight" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">Spotlight</a>
              <a href="#questions" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">Questions</a>
              <a href="#brief" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">Brief</a>
              <a href="#changes" className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600">Changes</a>
            </nav>
          </header>

          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-7 sm:py-9">
            <section id="overview" className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#252B62] via-[#403B78] to-[#147C86] p-6 text-white shadow-xl shadow-[#10213A]/10 sm:p-9">
              <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-[#65E6DF]/15" />
              <div className="pointer-events-none absolute -right-5 -top-10 h-52 w-52 rounded-full border border-[#65E6DF]/15" />
              <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)] lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#65E6DF]/25 bg-[#B8A6DB]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#8BF0E9]"><span className="h-1.5 w-1.5 rounded-full bg-[#B8A6DB]" /> Creative project command centre</div>
                  <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">Turn client requests into <span className="text-[#8BF0E9]">clear plans.</span></h1>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-[#D2DCEB] sm:text-base">Analyse the wording, uncover open decisions, and build an evidence-led brief before the work begins.</p>
                  <a href="#client-request" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B8A6DB] px-5 py-3 text-sm font-extrabold text-[#25283B] transition hover:bg-[#C9BCE5]">Create your first clear brief <span>→</span></a>
                </div>
                <div className="relative rounded-2xl border border-white/10 bg-white/[.07] p-5 backdrop-blur-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-[.16em] text-[#AAB8CC]">A clearer workflow</p>
                    <span className="rounded-full bg-[#B8A6DB]/15 px-2.5 py-1 text-[10px] font-bold text-[#8BF0E9]">3 simple steps</span>
                  </div>
                  <div className="mt-5 space-y-4">
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B8A6DB] text-xs font-black text-[#25283B]">01</span><div><p className="text-sm font-bold text-white">Bring the request</p><p className="mt-1 text-xs leading-5 text-[#AAB8CC]">Start with the client's original words.</p></div></div>
                    <div className="h-px bg-white/10" />
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-[#8BF0E9]">02</span><div><p className="text-sm font-bold text-white">Find the unknowns</p><p className="mt-1 text-xs leading-5 text-[#AAB8CC]">Separate evidence from open decisions.</p></div></div>
                    <div className="h-px bg-white/10" />
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-[#8BF0E9]">03</span><div><p className="text-sm font-bold text-white">Shape the brief</p><p className="mt-1 text-xs leading-5 text-[#AAB8CC]">Turn answers into a practical checklist.</p></div></div>
                  </div>
                </div>
              </div>
              <div className="relative mt-7 grid max-w-3xl grid-cols-3 gap-2 border-t border-white/10 pt-5 sm:gap-4">
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#AAB8CC]">Evidence</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Stay grounded</p></div>
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#AAB8CC]">Questions</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Prioritise impact</p></div>
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#AAB8CC]">Brief</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Make it usable</p></div>
              </div>
            </section>

            <section id="client-request" className="mt-6 rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">01 / Start here</p><h2 className="mt-1 text-xl font-black sm:text-2xl">Client request</h2><p className="mt-1 text-sm text-slate-500">Paste the original message. Keep the client's words intact.</p></div>
                <span className="rounded-full bg-[#F0EAF7] px-3 py-1.5 text-xs font-bold text-[#6F638F]">Original source</span>
              </div>
              <textarea id="client-message" aria-label="Original client message" value={message} onChange={(e) => { setMessage(e.target.value); setAnalyzed(false); }} rows={6} className="mt-5 w-full rounded-2xl border border-[#D8E2E8] bg-[#FCFAF8] p-4 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-[#19C6C2] focus:ring-4 focus:ring-[#19C6C2]/10" placeholder="Paste the client's full message here..." />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => { setMessage(sampleMessage); setAnalyzed(false); }} className="rounded-xl border border-[#E2DDF0] bg-[#F0EAF7] px-4 py-3 text-sm font-bold text-[#6F638F] transition hover:bg-[#D3F5F2]">Try sample message</button>
                <button type="button" onClick={() => { setMessage(""); setReplyLog([]); setAnalyzed(false); setNotice(""); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Clear</button>
                <button type="button" onClick={() => analyze()} className="rounded-xl bg-[#B8A6DB] px-6 py-3 text-sm font-extrabold text-[#25283B] shadow-lg shadow-[#19C6C2]/20 transition hover:bg-[#C9BCE5]">Analyse request →</button>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">Transparent rule-based analysis, not an AI model. It may miss unusual wording. A quote shows what was said; it does not guarantee the intended meaning.</p>
            </section>

            {notice && <p role="status" aria-live="polite" className="mt-4 rounded-xl border border-[#DED3EC] bg-[#F0EAF7] p-3 text-sm text-[#075E62]">{notice}</p>}

            <section id="saved-analyses" className="mt-7 rounded-3xl border border-[#E6E0F0] bg-white p-5 shadow-[0_12px_35px_rgba(45,52,90,0.06)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#7665A8]">Your workspace</p><h2 className="mt-1 text-xl font-black text-[#25283B]">Saved analyses</h2><p className="mt-1 text-sm text-slate-500">Your recent work, ready to pick up again.</p></div><span className="rounded-full bg-[#F1EDFA] px-3 py-1.5 text-xs font-bold text-[#7665A8]">{savedAnalyses.length} saved</span></div>
              {savedNotice && <p role="status" className="mt-3 text-xs font-semibold text-[#537B78]">{savedNotice}</p>}
              {savedAnalyses.length ? <div className="mt-4 grid gap-3 md:grid-cols-2">{savedAnalyses.map((item) => <article key={item.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-[#ECE8F3] bg-[#FCFBFE] p-4"><div><p className="text-sm font-bold text-[#25283B]">{item.title}{item.message.length > 58 ? "…" : ""}</p><p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()} · {item.findings.length} findings · {item.questions.length} questions</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => openSavedAnalysis(item)} className="rounded-xl bg-[#7564B5] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#62519F]">Open analysis</button><button type="button" onClick={() => deleteSavedAnalysis(item.id)} className="rounded-xl border border-[#E7DDE5] px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-[#FFF5F2]">Delete</button></div></article>)}</div> : <p className="mt-4 rounded-2xl border border-dashed border-[#DDD6EA] bg-[#FCFBFE] p-4 text-sm text-slate-500">No projects saved yet. Analyse a client request, then choose “Save analysis” to keep it here.</p>}
              <p className="mt-3 text-[11px] leading-5 text-slate-400">Saved only in this browser on this device. It is not synced to an account or cloud. Avoid saving sensitive client information on a shared device.</p>
            </section>

            {analyzed && (
              <div id="analysis-results" className="mt-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDEBE8] bg-[#F2FAF8] p-4"><div><p className="text-sm font-bold text-[#285E5B]">Your analysis is ready</p><p className="mt-1 text-xs text-[#5C7775]">Review the findings, then save a copy to revisit later.</p></div><button type="button" onClick={saveCurrentAnalysis} className="rounded-xl bg-[#7564B5] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#62519F]">＋ Save project</button></div>
                <section className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#DCE8DD] bg-[#EEF3EE] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#567B65]">Confirmed</p><span className="text-lg text-[#567B65]">✓</span></div><p className="mt-3 text-3xl font-black text-[#456650]">{confirmedCount}</p><p className="mt-1 text-xs text-[#6B8572]">Supported by a client quote</p></div>
                  <div className="rounded-2xl border border-[#EEDBD6] bg-[#F8ECE8] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#A46D67]">Needs clarity</p><span className="text-lg text-[#C18D83]">✳</span></div><p className="mt-3 text-3xl font-black text-[#A46D67]">{unclearCount}</p><p className="mt-1 text-xs text-[#986B59]">Wording to clarify with the client</p></div>
                  <div className="rounded-2xl border border-[#E2DDEC] bg-[#F0EEF7] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#70658B]">Missing</p><span className="text-lg text-[#8B7BAA]">＋</span></div><p className="mt-3 text-3xl font-black text-[#5D5478]">{missingCount}</p><p className="mt-1 text-xs text-[#617292]">Decisions not found in the request</p></div>
                </section>

                <section id="analysis" className="scroll-mt-24 rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">02 / Review the evidence</p><h2 className="mt-1 text-2xl font-black">Request analysis</h2><p className="mt-1 text-sm text-slate-500">Three lenses for understanding the request.</p></div><button type="button" onClick={addFinding} className="rounded-xl border border-[#DED3EC] bg-[#F8F6FC] px-4 py-2.5 text-sm font-bold text-[#6F638F]">+ Add finding</button></div>
                  <div className="mt-5 grid gap-4 xl:grid-cols-3">
                    {([
                      { category: "Confirmed" as Category, title: "Confirmed", sub: "What the client actually said", color: "border-[#DCE8DD] bg-[#F5FBF7]", badge: "bg-[#DDF1E5] text-[#567B65]" },
                      { category: "Unclear" as Category, title: "Needs clarity", sub: "What could mean several things", color: "border-[#EEDBD6] bg-[#FFFAF6]", badge: "bg-[#F3E2DE] text-[#A46D67]" },
                      { category: "Missing" as Category, title: "Missing decisions", sub: "What still needs an answer", color: "border-[#E2DDEC] bg-[#F8F6FA]", badge: "bg-[#EDE8F4] text-[#70658B]" },
                    ]).map((group) => (
                      <div key={group.category} className={"rounded-2xl border p-3 " + group.color}>
                        <div className="px-1 pb-3"><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + group.badge}>{findings.filter((f) => f.category === group.category).length} items</span><h3 className="mt-3 text-base font-black">{group.title}</h3><p className="mt-1 text-xs text-slate-500">{group.sub}</p></div>
                        <div className="space-y-3">
                          {findings.filter((f) => f.category === group.category).map((f) => {
                            const evidenceValid = Boolean(f.evidence.trim() && sourceText.includes(f.evidence.trim()));
                            return <article key={f.id} className="rounded-xl border border-white bg-white p-3 shadow-sm">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Finding title<input value={f.text} onChange={(e) => updateFinding(f.id, { text: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm font-semibold normal-case tracking-normal text-[#25283B]" /></label>
                              <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Category<select aria-label="Finding category" value={f.category} onChange={(e) => updateFinding(f.id, { category: e.target.value as Category })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm font-medium normal-case tracking-normal text-[#25283B]"><option>Confirmed</option><option>Unclear</option><option>Missing</option></select></label>
                              <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Why it matters<textarea value={f.explanation} onChange={(e) => updateFinding(f.id, { explanation: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs font-normal normal-case tracking-normal text-slate-700" /></label>
                              <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Evidence quote<textarea value={f.evidence} onChange={(e) => updateFinding(f.id, { evidence: e.target.value })} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs font-normal normal-case tracking-normal text-slate-700" placeholder="Exact client wording, if available" /></label>
                              <p className={"mt-2 text-[10px] font-semibold " + (f.category === "Confirmed" && !evidenceValid ? "text-red-700" : "text-slate-500")}>{f.category === "Confirmed" ? (evidenceValid ? "✓ Exact quote found" : "Not confirmed: add an exact quote") : f.category === "Missing" ? "No supporting statement found" : "Review this point with the client"}</p>
                              <button type="button" onClick={() => setFindings((current) => current.filter((item) => item.id !== f.id))} className="mt-2 text-[10px] font-bold text-rose-700 underline">Remove finding</button>
                            </article>;
                          })}
                          {!findings.some((f) => f.category === group.category) && <p className="rounded-xl border border-dashed border-slate-200 bg-white/70 p-4 text-xs text-slate-500">Nothing in this category yet.</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section id="spotlight" className="scroll-mt-24 rounded-3xl border border-[#EEDBD6] bg-[#FBF5F1] p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#A46D67]">03 / Look closer</p><h2 className="mt-1 text-2xl font-black">Ambiguity spotlight</h2><p className="mt-1 text-sm text-slate-600">Phrases that deserve a second look before anyone starts building.</p></div><span className="rounded-full bg-[#FFE7D8] px-3 py-1.5 text-xs font-bold text-[#A46D67]">{unclearCount} to clarify</span></div>
                  {findings.filter((f) => f.category === "Unclear").length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{findings.filter((f) => f.category === "Unclear").slice(0, 6).map((f) => <article key={f.id} className="rounded-2xl border border-[#EEDBD6] bg-white p-4"><span className="inline-flex rounded-lg bg-[#F8ECE8] px-2.5 py-1 text-xs font-black text-[#A46D67]">“{f.text}”</span><p className="mt-3 text-sm leading-6 text-slate-700">{f.explanation}</p>{f.evidence && <p className="mt-3 border-l-2 border-[#F0A17C] pl-3 text-xs italic leading-5 text-slate-500">{f.evidence}</p>}</article>)}</div> : <p className="mt-5 rounded-xl border border-dashed border-[#E9CDBD] bg-white/70 p-4 text-sm text-slate-600">No unclear phrases were flagged by the current rule-based checks.</p>}
                </section>

                <section id="questions" className="scroll-mt-24 rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">04 / Decide what to ask</p><h2 className="mt-1 text-2xl font-black">Question priority board</h2><p className="mt-1 text-sm text-slate-500">Start with decisions that can change cost, scope, or delivery.</p></div>
                  <div className="mt-5 grid gap-3 lg:grid-cols-2">
                    {questions.map((q, index) => <article key={q.id} className="rounded-2xl border border-[#E9E2E8] bg-[#FBFDFD] p-4">
                      <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Question {String(index + 1).padStart(2, "0")}</span><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + (q.impact === "High" ? "bg-[#F8ECE8] text-[#A46D67]" : "bg-[#F0EAF7] text-[#6F638F]")}>{q.impact} impact</span></div>
                      <h3 className="mt-3 font-bold leading-6">{q.question}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{q.reason}</p>
                      <label className="mt-4 block text-xs font-bold text-slate-600">Client's answer<textarea value={q.answer} onChange={(e) => setQuestions((current) => current.map((item) => item.id === q.id ? { ...item, answer: e.target.value } : item))} rows={2} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal" placeholder="Record the client's answer..." /></label>
                      <button type="button" onClick={() => recordAnswer(q.id)} className="mt-3 text-xs font-bold text-[#6F638F] underline">Save answer to conversation</button>
                    </article>)}
                    {!questions.length && <p className="rounded-xl bg-[#F4F8F9] p-4 text-sm text-slate-500">No questions were generated. Review the findings and add any questions you still need to ask.</p>}
                  </div>
                </section>

                <section className="rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">05 / Keep the conversation connected</p><h2 className="mt-1 text-2xl font-black">Client replies</h2><p className="mt-1 text-sm text-slate-500">Record what the client says, then refresh the analysis with that reply.</p></div>
                  <textarea value={clientReply} onChange={(e) => setClientReply(e.target.value)} rows={3} className="mt-4 w-full rounded-xl border border-slate-200 bg-[#FCFAF8] p-3 text-sm focus:border-[#19C6C2] focus:outline-none focus:ring-4 focus:ring-[#19C6C2]/10" placeholder="Paste or type the client's answer..." />
                  <button type="button" onClick={recordReply} className="mt-3 rounded-xl bg-[#B8A6DB] px-5 py-3 text-sm font-extrabold text-[#25283B] transition hover:bg-[#C9BCE5]">Record reply and re-analyse</button>
                  {replyLog.length > 0 && <div className="mt-4 space-y-2 rounded-xl bg-[#F4F8F9] p-4"><h3 className="text-sm font-bold">Conversation log</h3>{replyLog.map((reply, i) => <p key={i} className="text-sm leading-6 text-slate-700">{reply}</p>)}</div>}
                </section>

                <section id="brief" className="scroll-mt-24 rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">06 / Ready to shape</p><h2 className="mt-1 text-2xl font-black">Project brief workspace</h2><p className="mt-1 text-sm text-slate-500">Edit the summary and track deliverables before sharing.</p></div><span className="rounded-full bg-[#F0EAF7] px-3 py-1.5 text-xs font-bold text-[#6F638F]">{completed.length} / {deliverables.length} done</span></div>
                  <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-slate-500">Editable project summary<textarea aria-label="Editable project summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={7} className="mt-2 w-full rounded-2xl border border-slate-200 bg-[#FCFAF8] p-4 text-sm font-normal leading-6 normal-case tracking-normal text-[#25283B] focus:border-[#19C6C2] focus:outline-none focus:ring-4 focus:ring-[#19C6C2]/10" /></label>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-black">Deliverables checklist</h3><span className="rounded-full bg-[#F0EAF7] px-3 py-2 text-xs font-bold text-[#6F638F]">{progress}% complete</span></div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8EEF0]"><div className="h-full rounded-full bg-[#B8A6DB] transition-all" style={{ width: progress + "%" }} /></div>
                  <div className="mt-4 space-y-2">{deliverables.map((item) => <label key={item} className="flex items-start gap-3 rounded-xl border border-[#E8EEF0] p-3 transition hover:border-[#DED3EC]"><input type="checkbox" checked={completed.includes(item)} onChange={() => toggleDeliverable(item)} className="mt-1 h-4 w-4 accent-[#087F83]" /><span className={"text-sm leading-6 " + (completed.includes(item) ? "text-slate-400 line-through" : "text-slate-700")}>{item}</span></label>)}</div>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={newDeliverable} onChange={(e) => setNewDeliverable(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 p-3 text-sm focus:border-[#19C6C2] focus:outline-none" placeholder="Add a deliverable..." /><button type="button" onClick={addDeliverable} className="rounded-xl border border-[#DED3EC] bg-[#F7F2FA] px-4 py-3 text-sm font-bold text-[#6F638F]">+ Add deliverable</button></div>
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-[#EDF1F2] pt-5"><button type="button" onClick={downloadTxt} className="rounded-xl border border-[#DED3EC] bg-[#F7F2FA] px-5 py-3 text-sm font-bold text-[#6F638F] transition hover:bg-[#DDF7F5]">Download TXT</button><button type="button" onClick={downloadPdf} className="rounded-xl bg-[#B8A6DB] px-5 py-3 text-sm font-extrabold text-[#25283B] shadow-sm transition hover:bg-[#C9BCE5]">Export project brief PDF →</button></div>
                </section>

                <section id="changes" className="scroll-mt-24 rounded-3xl border border-[#E9E2E8] bg-white p-5 shadow-[0_10px_30px_rgba(55,45,70,0.055)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#6F638F]">07 / Keep decisions current</p><h2 className="mt-1 text-2xl font-black">Decision change detector</h2><p className="mt-1 text-sm text-slate-500">Compare the current request with a later full client message.</p></div>
                  <textarea value={updateMessage} onChange={(e) => { setUpdateMessage(e.target.value); setChangeReport(null); }} rows={4} className="mt-4 w-full rounded-xl border border-slate-200 bg-[#FCFAF8] p-3 text-sm focus:border-[#19C6C2] focus:outline-none" placeholder="Paste the updated full client message..." />
                  <div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={compareUpdate} className="rounded-xl border border-[#DED3EC] bg-[#F7F2FA] px-5 py-3 text-sm font-bold text-[#6F638F]">Compare changes</button>{changeReport && <button type="button" onClick={acceptUpdate} className="rounded-xl bg-[#B8A6DB] px-5 py-3 text-sm font-extrabold text-[#25283B]">Accept update and refresh brief</button>}</div>
                  {changeReport && <div className="mt-5 grid gap-3 md:grid-cols-3"><div className="rounded-xl bg-[#EEF3EE] p-4"><h3 className="text-sm font-bold text-[#567B65]">Added · {changeReport.added.length}</h3>{changeReport.added.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#567B65]">+ {s}</p>)}</div><div className="rounded-xl bg-[#FFF0E9] p-4"><h3 className="text-sm font-bold text-[#A46D67]">Removed · {changeReport.removed.length}</h3>{changeReport.removed.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#A46D67]">− {s}</p>)}</div><div className="rounded-xl bg-[#F0EEF7] p-4"><h3 className="text-sm font-bold text-[#70658B]">Unchanged · {changeReport.unchanged.length}</h3>{changeReport.unchanged.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#70658B]">= {s}</p>)}</div></div>}
                  {previousMessage && <details className="mt-4 rounded-xl bg-[#F4F8F9] p-4"><summary className="cursor-pointer text-sm font-bold">View previous accepted message</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{previousMessage}</p></details>}
                </section>
              </div>
            )}

            <section className="mt-6 rounded-2xl border border-[#F0D9C8] bg-[#FFF7F0] p-5 text-sm leading-6 text-[#74452F]">
              <h2 className="font-bold">Accuracy and privacy</h2>
              <p className="mt-2">This version uses rule-based pattern matching, not an LLM. It may miss unusual wording. Confirmed items require an exact supporting quote, but a person must still verify the meaning with the client. Replies and edits are held in the active page session and are not saved to an account or database.</p>
            </section>
            <footer className="mt-8 border-t border-[#E9E2E8] py-6 text-xs text-slate-500">BriefReady · Don&apos;t guess. Ask before you build.</footer>
          </div>
        </div>
      </div>
    </main>
  );
}

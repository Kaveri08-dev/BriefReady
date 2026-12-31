"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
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

  // Extract explicit deliverables even when the same sentence also contains vague wording.
  const requirementRules: Array<{ pattern: RegExp; label: string; explanation: string }> = [
    { pattern: /\b(?:website|web site)\b/i, label: "Website", explanation: "The client explicitly requests a website." },
    { pattern: /\b(?:online store|e-?commerce|sell products online|order products online|people should be able to order|customers can order|place orders online)\b/i, label: "Online ordering capability", explanation: "The client explicitly says visitors should be able to place orders online. The exact order and payment journey still needs clarification." },
    { pattern: /\b(?:about page|about us page)\b/i, label: "About page", explanation: "The client explicitly requests an About page." },
    { pattern: /\b(?:portfolio|portfolio showcase)\b/i, label: "Portfolio showcase", explanation: "The client explicitly requests a portfolio showcase." },
    { pattern: /\b(?:contact form)\b/i, label: "Contact form", explanation: "The client explicitly requests a contact form." },
    { pattern: /\b(?:gallery|photo gallery|image gallery)\b/i, label: "Gallery", explanation: "The client explicitly requests a gallery." },
    { pattern: /\b(?:booking form|appointment booking|booking system|reservation system)\b/i, label: "Booking feature", explanation: "The client explicitly requests a booking feature." },
    { pattern: /\b(?:login|sign in|user account|accounts)\b/i, label: "User authentication", explanation: "The client explicitly mentions user access or accounts." },
    { pattern: /\b(?:dashboard)\b/i, label: "Dashboard", explanation: "The client explicitly requests a dashboard." },
    { pattern: /\b(?:search|filter|sorting)\b/i, label: "Search or filtering", explanation: "The client explicitly mentions a discovery or filtering feature." },
    { pattern: /\b(?:mobile app|ios app|android app)\b/i, label: "Mobile application", explanation: "The client explicitly requests a mobile application." },
  ];

  for (const rule of requirementRules) {
    const evidence = sentences.find((sentence) => rule.pattern.test(sentence));
    if (evidence) {
      addFinding({ category: "Confirmed", text: rule.label, explanation: rule.explanation, evidence });
      deliverables.push(rule.label);
    }
  }

  // Preserve explicit actionable requests not covered by the named feature rules.
  const explicitAction = /\b(?:please include|please add|please create|please build|must have|should include|i need|we need|i want|we want|would like)\b/i;
  for (const sentence of sentences) {
    if (explicitAction.test(sentence) && !/\b(?:modern|professional|simple|user-friendly|attractive|affordable|cheap|asap|soon|quickly)\b/i.test(sentence)) {
      const meaningful = sentence.replace(/^(?:hi[,! ]*)/i, "").trim();
      if (meaningful.length > 12 && !requirementRules.some((rule) => rule.pattern.test(sentence))) {
        addFinding({
          category: "Confirmed",
          text: meaningful,
          explanation: "The client directly requested this item. Keep the original wording as evidence and confirm any details that remain unspecified.",
          evidence: sentence,
        });
        deliverables.push(meaningful);
      }
    }
  }

  // Whole-word matching avoids accidental matches inside unrelated words.
  for (const [term, explanation] of Object.entries(vagueTerms)) {
    const matcher = new RegExp("\\b" + term + "\\b", "i");
    const evidence = sentences.find((sentence) => matcher.test(sentence));
    if (!evidence) continue;
    addFinding({ category: "Unclear", text: term, explanation, evidence });

    const isDeadline = /^(asap|soon|quickly|fast)$/i.test(term);
    const isBudget = /^(affordable|cheap)$/i.test(term);
    addQuestion(
      isDeadline ? "What exact delivery date and milestones do you expect?"
        : isBudget ? "What is the expected budget or budget range?"
        : "What exactly do you mean by '" + term + "'? Can you share an example?",
      isDeadline || isBudget ? "High" : "Medium",
      isDeadline ? "A specific date is needed to plan delivery and decide what can fit in scope."
        : isBudget ? "A numeric budget or range is needed to prioritise a realistic scope."
        : "A concrete example or acceptance criterion will reduce interpretation risk."
    );
  }

  const missingChecks = [
    {
      key: "Deadline",
      present: /\b(?:by|before|on)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2}|\d{4}-\d{2}-\d{2})\b|\b(?:deadline|due date)\b/i.test(source),
      question: "What exact delivery date and milestones do you expect?",
      reason: "The timeline affects scope and delivery planning.",
    },
    {
      key: "Budget",
      present: /\b(?:₹|rs\.?|inr|\$|€|£)\s*\d|\b(?:budget|cost|price|fee)\s*(?:is|of|:|=)?\s*(?:₹|rs\.?|inr|\$|€|£)?\s*\d/i.test(source),
      question: "What is the expected budget or budget range?",
      reason: "Budget helps determine a realistic scope and priorities.",
    },
    {
      key: "Target audience",
      present: /\b(?:target audience|targeting|for customers|for users|for visitors|for students|for parents|for businesses|for photographers|for patients|audience is|users are|customers are)\b/i.test(source),
      question: "Who is the main audience, and what should they be able to do?",
      reason: "Audience needs influence content, design, and functionality.",
    },
    {
      key: "Content and assets",
      present: /\b(?:we will provide|i will provide|client will provide|provided by us|provided by client|photos|images|copy|content|text|logo|brand guide|assets)\b/i.test(source),
      question: "Who will provide the text, images, logo, and other project assets?",
      reason: "Content ownership affects schedule and deliverables.",
    },
    {
      key: "Platform and devices",
      present: /\b(?:mobile|desktop|tablet|ios|android|browser|responsive|web app|website|web site)\b/i.test(source),
      question: "Which platforms and devices must the result support?",
      reason: "Platform requirements can change the implementation effort.",
    },
  ];

  for (const item of missingChecks) {
    if (!item.present) {
      addFinding({
        category: "Missing",
        text: item.key,
        explanation: "This decision is not stated clearly in the client message. Do not assume an answer.",
        evidence: "",
      });
      addQuestion(item.question, item.key === "Deadline" || item.key === "Budget" ? "High" : "Medium", item.reason);
    }
  }

  // Ordering intent is confirmed separately; the exact checkout/payment journey remains unclear.
  if (/\b(?:order|ordering|checkout|payment|pay online|book|booking|appointment|reservation)\b/i.test(source) &&
      !/\b(?:by phone|phone call|cash on delivery|online payment|card payment|payment gateway|order request form|request form)\b/i.test(source)) {
    const evidence = sentences.find((sentence) => /\b(?:order|ordering|checkout|payment|pay online|book|booking|appointment|reservation)\b/i.test(sentence)) || "";
    addFinding({
      category: "Unclear",
      text: "Transaction or booking flow",
      explanation: "The client mentions ordering or booking, but has not specified the steps, payment method, fulfilment, or confirmation process.",
      evidence,
    });
    addQuestion("How should the order, payment, and fulfilment process work from start to finish?", "High", "The customer journey can substantially change functionality, cost, and scope.");
  }

  const ranked = questions.sort((a, b) => a.impact === b.impact ? 0 : a.impact === "High" ? -1 : 1);
  return { findings, questions: ranked, deliverables: unique(deliverables) };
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
  const router = useRouter();
  const pathname = usePathname();
  const routeWorkspace = pathname === "/analysis" ? "analysis" : pathname === "/clarification" ? "clarification" : pathname === "/brief" ? "brief" : pathname === "/changes" ? "changes" : "home";
  const [workspace, setWorkspaceState] = useState<"home" | "analysis" | "clarification" | "brief" | "changes">(routeWorkspace);
  function setWorkspace(next: "home" | "analysis" | "clarification" | "brief" | "changes") {
    setWorkspaceState(next);
    const path = next === "home" ? "/" : "/" + next;
    if (pathname !== path) router.push(path, { scroll: false });
  }
  useEffect(() => {
    setWorkspaceState(routeWorkspace);
  }, [routeWorkspace]);
  const [hydrated, setHydrated] = useState(false);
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
  const [savedSearch, setSavedSearch] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("briefready-active-project-v1");
      if (raw) {
        const data = JSON.parse(raw);
        if (typeof data.message === "string") setMessage(data.message);
        if (Array.isArray(data.findings)) setFindings(data.findings);
        if (Array.isArray(data.questions)) setQuestions(data.questions);
        if (Array.isArray(data.deliverables)) setDeliverables(data.deliverables);
        if (Array.isArray(data.completed)) setCompleted(data.completed);
        if (typeof data.summary === "string") setSummary(data.summary);
        if (typeof data.analyzed === "boolean") setAnalyzed(data.analyzed);
        if (typeof data.clientReply === "string") setClientReply(data.clientReply);
        if (Array.isArray(data.replyLog)) setReplyLog(data.replyLog);
        if (typeof data.updateMessage === "string") setUpdateMessage(data.updateMessage);
        if (data.changeReport) setChangeReport(data.changeReport);
        if (typeof data.previousMessage === "string") setPreviousMessage(data.previousMessage);
      }
    } catch {
      setNotice("The last workspace session could not be restored.");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem("briefready-active-project-v1", JSON.stringify({
        message, findings, questions, deliverables, completed, summary, analyzed,
        clientReply, replyLog, updateMessage, changeReport, previousMessage,
      }));
    } catch {
      setNotice("Your browser could not preserve this workspace between screens. Export your brief to keep a copy.");
    }
  }, [hydrated, message, findings, questions, deliverables, completed, summary, analyzed, clientReply, replyLog, updateMessage, changeReport, previousMessage]);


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
    setWorkspace("analysis");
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

  function openDemoProject() {
    const demoMessage = sampleMessage;
    const result = buildAnalysis(demoMessage);
    setMessage(demoMessage);
    setFindings(result.findings);
    setQuestions(result.questions);
    setDeliverables(result.deliverables);
    setCompleted([]);
    setSummary(
      "SAMPLE PROJECT BRIEF\\n\\nClient request:\\n" + demoMessage +
      "\\n\\nConfirmed points: " + result.findings.filter((item) => item.category === "Confirmed").length +
      "\\nUnclear points: " + result.findings.filter((item) => item.category === "Unclear").length +
      "\\nMissing decisions: " + result.findings.filter((item) => item.category === "Missing").length +
      "\\n\\nThis is an example analysis. Review every finding and confirm decisions with the client."
    );
    setReplyLog([]);
    setClientReply("");
    setUpdateMessage("");
    setChangeReport(null);
    setPreviousMessage("");
    setAnalyzed(true);
    setNotice("Sample project loaded. Explore the findings and questions, then try editing the brief.");
    setWorkspace("analysis");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    const answerLine = "Client answer to '" + question.question + "': " + question.answer.trim();
    setReplyLog((current) => current.includes(answerLine) ? current : current.concat(answerLine));
    setSummary((current) => {
      const heading = "\n\nCLIENT CONFIRMED DECISIONS\n";
      const base = current.split(heading)[0].trimEnd();
      const answered = questions
        .filter((item) => item.answer.trim())
        .map((item) => "- " + item.question + "\n  Client answer: " + item.answer.trim());
      return base + heading + (answered.length ? answered.join("\n") : "- " + question.question + "\n  Client answer: " + question.answer.trim());
    });
    setNotice("Client answer saved to the conversation and added to the project brief.");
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
  const workspaceInfo = {
    home: { step: "Workspace overview", title: "Your project library", description: "Every client request starts here. Open a saved project or create a fresh analysis.", number: "01" },
    analysis: { step: "Understand the request", title: "Analysis Studio", description: "Separate what the client actually said from assumptions, vague wording, and unanswered decisions.", number: "02" },
    clarification: { step: "Resolve open decisions", title: "Clarification Desk", description: "Turn uncertainty into focused questions, record the client's answers, and keep decisions visible.", number: "03" },
    brief: { step: "Prepare the handoff", title: "Project Brief", description: "Shape the agreed scope into an editable brief and a practical deliverables checklist.", number: "04" },
    changes: { step: "Track what changed", title: "Change History", description: "Compare updated requests with the previous version before accepting a scope change.", number: "05" },
  }[workspace];

  return (
    <main data-workspace={workspace} className="min-h-screen bg-[#FFF9F7] text-[#302A35]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[224px] shrink-0 border-r border-[#E8EDF2] bg-[#17243A] px-5 py-7 text-white lg:flex lg:flex-col">
          <button type="button" onClick={() => setWorkspace("home")} className="text-left text-2xl font-black tracking-tight">BriefReady<span className="text-[#F2C9C5]">.</span></button>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[.18em] text-[#607D9B]">BRIEFREADY STUDIO</p>
          <div className="mt-10">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#607D9B]">Workspace</p>
            <nav className="space-y-1 text-sm">
              {(["home", "analysis", "clarification", "brief", "changes"] as const).map((item) => {
                const labels = { home: "Project Library", analysis: "Analysis Studio", clarification: "Clarification Desk", brief: "Project Brief", changes: "Change History" };
                const icons = { home: "⌂", analysis: "✦", clarification: "✳", brief: "▤", changes: "⟳" };
                return <button key={item} type="button" aria-current={workspace === item ? "page" : undefined} onClick={() => setWorkspace(item)} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm transition ${workspace === item ? "border-white/15 bg-white/12 font-bold text-white shadow-inner" : "border-transparent font-medium text-[#D8D0E5] hover:bg-white/10 hover:text-white"}`}><span className="w-5 text-center">{icons[item]}</span>{labels[item]}</button>;
              })}
            </nav>
            <a href="/features" className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.06] px-3 py-3 text-sm font-semibold text-[#E8DFF7] transition hover:bg-white/10 hover:text-white"><span className="w-5 text-center">✧</span>Explore features <span className="ml-auto text-xs">↗</span></a>
          </div>
          <div className="mt-auto rounded-2xl border border-white/10 bg-white/[.06] p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#607D9B] text-lg font-black text-[#17243A]">✦</div>
            <p className="text-sm font-bold">Clarity before creation.</p>
            <p className="mt-1 text-xs leading-5 text-[#D5DEE7]">Make decisions visible before the work begins.</p>
          </div>
          <a className="mt-5 text-xs font-semibold text-[#F4E7E3] hover:underline" href="https://github.com/Kaveri08-dev/BriefReady">View source code ↗</a>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[#E8EDF2] bg-white/90 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-7">
              <div className="lg:hidden">
                <p className="text-lg font-black tracking-tight">BriefReady<span className="text-[#607D9B]">.</span></p>
                <p className="text-[10px] text-slate-500">Your project clarity workspace</p>
              </div>
              <div className="hidden lg:block">
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#607D9B]">Your workspace</p>
                <p className="text-sm font-bold text-[#493743]">{workspace === "home" ? "Your project library" : workspace === "analysis" ? "Analysis Studio" : workspace === "clarification" ? "Clarification Desk" : workspace === "brief" ? "Project Brief" : "Change History"}</p>
              </div>
              <button type="button" onClick={() => setWorkspace("analysis")} className="rounded-xl bg-[#A96F78] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#915B65] sm:text-sm">+ New analysis</button>
            </div>
            <nav aria-label="Workspace navigation" className="flex gap-2 overflow-x-auto border-t border-[#E8E2F1] px-4 py-2 lg:hidden">
              {(["home", "analysis", "clarification", "brief", "changes"] as const).map((item) => {
                const labels = { home: "Home", analysis: "Analysis", clarification: "Clarify", brief: "Brief", changes: "Changes" };
                return <button key={item} type="button" aria-current={workspace === item ? "page" : undefined} onClick={() => setWorkspace(item)} className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition ${workspace === item ? "border-[#D8CCFF] bg-[#EEE9FF] text-[#5D3ACB]" : "border-transparent text-[#777184] hover:bg-[#F7F5FC]"}`}>{labels[item]}</button>;
              })}
              <a href="/features" className="shrink-0 rounded-lg border border-[#E8E2F1] bg-white px-3 py-2 text-xs font-bold text-[#5D3ACB]">Features ↗</a>
            </nav>
          </header>

          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-7 sm:py-9">
            {workspace !== "home" && (
              <section className="workspace-heading mb-6 rounded-2xl border border-[#E8E2F1] bg-white/90 p-5 shadow-sm sm:flex sm:items-end sm:justify-between sm:gap-6 sm:p-7">
                <div className="max-w-2xl">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">{workspaceInfo.step}</p>
                  <h1 className="mt-2 text-2xl font-black tracking-tight text-[#241D31] sm:text-3xl">{workspaceInfo.title}</h1>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-[#777184]">{workspaceInfo.description}</p>
                </div>
                <div className="mt-5 flex shrink-0 items-center gap-3 sm:mt-0">
                  <span className="text-xs font-bold text-[#777184]">WORKFLOW</span>
                  <span className="rounded-xl bg-[#EEE9FF] px-3 py-2 text-sm font-black text-[#5D3ACB]">{workspaceInfo.number} / 05</span>
                </div>
              </section>
            )}
            <section id="overview" className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#17243A] via-[#607D9B] to-[#7890AA] p-6 text-white shadow-[0_14px_40px_rgba(91,76,134,0.16)] sm:p-9">
              
              
              <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)] lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#E8EDF2]"><span className="h-1.5 w-1.5 rounded-full bg-[#DCEBE7]" /> BRIEFREADY STUDIO</div>
                  <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">Turn client requests into <span className="text-[#DCEBE7]">clear plans.</span></h1>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-[#D5DEE7] sm:text-base">Analyse the wording, uncover open decisions, and build an evidence-led brief before the work begins.</p>
                  <button type="button" onClick={() => setWorkspace("analysis")} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FFF9F7] px-5 py-3 text-sm font-extrabold text-[#493743] transition hover:bg-[#F8E9E7]">Create your first clear brief <span>→</span></button>
                </div>
                <div className="relative rounded-2xl border border-white/10 bg-white/[.07] p-5 backdrop-blur-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-[.16em] text-[#D5DEE7]">A clearer workflow</p>
                    <span className="rounded-full bg-[#607D9B]/15 px-2.5 py-1 text-[10px] font-bold text-[#DCEBE7]">3 simple steps</span>
                  </div>
                  <div className="mt-5 space-y-4">
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#607D9B] text-xs font-black text-[#17243A]">01</span><div><p className="text-sm font-bold text-white">Bring the request</p><p className="mt-1 text-xs leading-5 text-[#D5DEE7]">Start with the client's original words.</p></div></div>
                    <div className="h-px bg-white/10" />
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-[#DCEBE7]">02</span><div><p className="text-sm font-bold text-white">Find the unknowns</p><p className="mt-1 text-xs leading-5 text-[#D5DEE7]">Separate evidence from open decisions.</p></div></div>
                    <div className="h-px bg-white/10" />
                    <div className="flex items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-[#DCEBE7]">03</span><div><p className="text-sm font-bold text-white">Shape the brief</p><p className="mt-1 text-xs leading-5 text-[#D5DEE7]">Turn answers into a practical checklist.</p></div></div>
                  </div>
                </div>
              </div>
              <div className="relative mt-7 grid max-w-3xl grid-cols-3 gap-2 border-t border-white/10 pt-5 sm:gap-4">
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#D5DEE7]">Evidence</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Stay grounded</p></div>
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#D5DEE7]">Questions</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Prioritise impact</p></div>
                <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[#D5DEE7]">Brief</p><p className="mt-1 text-xs font-bold text-white sm:text-sm">Make it usable</p></div>
              </div>
            </section>

            <section id="landing-story" className="mt-7 space-y-7">
              <div className="flex flex-wrap items-end justify-between gap-3 px-1">
                <div className="max-w-2xl">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">A calmer way to scope projects</p>
                  <h2 className="mt-2 text-2xl font-black tracking-tight text-[#241D31] sm:text-3xl">Clarity at every step.</h2>
                  <p className="mt-2 text-sm leading-6 text-[#777184]">BriefReady helps turn a client's first message into decisions your team can review before work begins.</p>
                </div>
                <button type="button" onClick={() => setWorkspace("analysis")} className="rounded-xl border border-[#ded5ff] bg-white px-4 py-2.5 text-xs font-extrabold text-[#5D3ACB] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f8f5ff]">Explore the workspace <span aria-hidden="true">→</span></button>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <article className="landing-feature-card rounded-2xl border border-[#E8E2F1] bg-white p-5">
                  <span className="landing-feature-icon landing-feature-icon--violet" aria-hidden="true">✦</span>
                  <p className="mt-4 text-sm font-extrabold text-[#241D31]">Separate facts from assumptions</p>
                  <p className="mt-2 text-xs leading-6 text-[#777184]">Keep explicit requirements visible while highlighting wording that needs a closer look.</p>
                </article>
                <article className="landing-feature-card rounded-2xl border border-[#E8E2F1] bg-white p-5">
                  <span className="landing-feature-icon landing-feature-icon--coral" aria-hidden="true">↗</span>
                  <p className="mt-4 text-sm font-extrabold text-[#241D31]">Ask better questions</p>
                  <p className="mt-2 text-xs leading-6 text-[#777184]">Organise missing decisions into prioritised clarification questions and record client replies.</p>
                </article>
                <article className="landing-feature-card rounded-2xl border border-[#E8E2F1] bg-white p-5">
                  <span className="landing-feature-icon landing-feature-icon--mint" aria-hidden="true">▤</span>
                  <p className="mt-4 text-sm font-extrabold text-[#241D31]">Create a usable project brief</p>
                  <p className="mt-2 text-xs leading-6 text-[#777184]">Bring agreed decisions and deliverables together in an editable brief you can export.</p>
                </article>
              </div>

              <div className="landing-process rounded-3xl border border-[#e5def3] p-5 sm:p-7">
                <div className="max-w-xl">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">The BriefReady flow</p>
                  <h2 className="mt-2 text-xl font-black tracking-tight text-[#241D31] sm:text-2xl">From first message to shared understanding.</h2>
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-3">
                  <div className="flex gap-3">
                    <span className="landing-step-number">01</span>
                    <div><p className="text-sm font-extrabold text-[#241D31]">Paste the request</p><p className="mt-1 text-xs leading-5 text-[#777184]">Start with the client's original message.</p></div>
                  </div>
                  <div className="flex gap-3">
                    <span className="landing-step-number">02</span>
                    <div><p className="text-sm font-extrabold text-[#241D31]">Review what is unclear</p><p className="mt-1 text-xs leading-5 text-[#777184]">Check evidence, unknowns and client questions.</p></div>
                  </div>
                  <div className="flex gap-3">
                    <span className="landing-step-number">03</span>
                    <div><p className="text-sm font-extrabold text-[#241D31]">Prepare the brief</p><p className="mt-1 text-xs leading-5 text-[#777184]">Record decisions and organise deliverables.</p></div>
                  </div>
                </div>
              </div>
              <div className="landing-note flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <p className="text-sm font-extrabold text-[#241D31]">Better questions make better project starts.</p>
                  <p className="mt-1 text-xs leading-5 text-[#777184]">Use BriefReady as a structured first review, then confirm every important decision with your client.</p>
                </div>
                <button type="button" onClick={() => setWorkspace("analysis")} className="shrink-0 rounded-xl bg-[#7654E8] px-5 py-3 text-xs font-extrabold text-white shadow-md shadow-[#7654E8]/20 transition hover:-translate-y-0.5 hover:bg-[#5D3ACB]">Start an analysis <span aria-hidden="true">→</span></button>
              </div>
            </section>

            <section id="sample-project" className="mt-7 overflow-hidden rounded-3xl border border-[#E8E2F1] bg-white shadow-[0_12px_35px_rgba(45,35,70,0.06)]">
              <div className="grid gap-0 lg:grid-cols-[1.05fr_.95fr]">
                <div className="p-6 sm:p-8">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#7654E8]">Explore a sample project</p>
                  <h2 className="mt-2 text-2xl font-black tracking-tight text-[#241D31] sm:text-3xl">See a client request become a clearer plan.</h2>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-[#777184]">Try a realistic photography website request and explore how BriefReady separates stated requirements, unclear wording and missing decisions. No sign-up or client data needed.</p>
                  <button type="button" onClick={openDemoProject} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#7654E8] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#7654E8]/20 transition hover:-translate-y-0.5 hover:bg-[#5D3ACB]">Explore the sample analysis <span aria-hidden="true">→</span></button>
                  <p className="mt-3 text-[11px] leading-5 text-[#8B8498]">This loads example content into the current workspace. Your previous unsaved active project may be replaced, so save it first if you need to keep it.</p>
                </div>
                <div className="bg-[#F7F5FC] p-6 sm:p-8">
                  <div className="rounded-2xl border border-[#E8E2F1] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#777184]">Example client message</span>
                      <span className="rounded-full bg-[#EEE9FF] px-2.5 py-1 text-[10px] font-bold text-[#5D3ACB]">Photography website</span>
                    </div>
                    <p className="mt-4 text-sm leading-6 text-[#493F57]">“Hi, I need a modern and professional website for my photography business. Please include an About page, a portfolio showcase, and a contact form. The design should be simple and user-friendly. I need it ASAP. My budget is affordable.”</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#E5F4ED] px-3 py-1.5 text-[10px] font-bold text-[#426D66]">Explicit requirements</span>
                      <span className="rounded-full bg-[#FFF0EC] px-3 py-1.5 text-[10px] font-bold text-[#A45F55]">Unclear wording</span>
                      <span className="rounded-full bg-[#EEE9FF] px-3 py-1.5 text-[10px] font-bold text-[#5D3ACB]">Open decisions</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="client-request" className="mt-6 rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">01 / Start here</p><h2 className="mt-1 text-xl font-black sm:text-2xl">Client request</h2><p className="mt-1 text-sm text-slate-500">Paste the original message. Keep the client's words intact.</p></div>
                <span className="rounded-full bg-[#E8EDF2] px-3 py-1.5 text-xs font-bold text-[#526B87]">Original source</span>
              </div>
              <textarea id="client-message" aria-label="Original client message" value={message} onChange={(e) => { setMessage(e.target.value); setAnalyzed(false); }} rows={6} className="mt-5 w-full rounded-2xl border border-[#D5DEE7] bg-[#FFFFFF] p-4 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-[#607D9B] focus:ring-4 focus:ring-[#607D9B]/20" placeholder="Paste the client's full message here..." />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => { setMessage(sampleMessage); setAnalyzed(false); }} className="rounded-xl border border-[#D5DEE7] bg-[#E8EDF2] px-4 py-3 text-sm font-bold text-[#526B87] transition hover:bg-[#DCEBE7]">Try sample message</button>
                <button type="button" onClick={() => { setMessage(""); setReplyLog([]); setAnalyzed(false); setNotice(""); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Clear</button>
                <button type="button" onClick={() => analyze()} className="rounded-xl bg-[#607D9B] px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-[#607D9B]/20 transition hover:bg-[#4D6682]">Analyse request →</button>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">Transparent rule-based analysis, not an AI model. It may miss unusual wording. A quote shows what was said; it does not guarantee the intended meaning.</p>
            </section>

            {notice && <p role="status" aria-live="polite" className="mt-4 rounded-xl border border-[#D5DEE7] bg-[#E8EDF2] p-3 text-sm text-[#426D66]">{notice}</p>}

            <section id="saved-analyses" className="mt-7 rounded-3xl border border-[#E8EDF2] bg-white p-5 shadow-[0_12px_35px_rgba(45,52,90,0.06)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#607D9B]">Your workspace</p><h2 className="mt-1 text-xl font-black text-[#17243A]">Your projects</h2><p className="mt-1 text-sm text-slate-500">Pick up where you left off, or start something new.</p></div><span className="rounded-full bg-[#F1F4F7] px-3 py-1.5 text-xs font-bold text-[#607D9B]">{savedAnalyses.length} saved</span></div>
              {savedNotice && <p role="status" className="mt-3 text-xs font-semibold text-[#426D66]">{savedNotice}</p>}
              {savedAnalyses.length > 0 && (
                <div className="mt-4">
                  <label htmlFor="saved-project-search" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Find a saved project</label>
                  <input id="saved-project-search" type="search" value={savedSearch} onChange={(event) => setSavedSearch(event.target.value)} placeholder="Search project title or client message..." className="w-full rounded-xl border border-[#E8E2F1] bg-[#FBFAFD] px-4 py-3 text-sm outline-none transition placeholder:text-[#A49CAF] focus:border-[#7654E8] focus:ring-4 focus:ring-[#7654E8]/10" />
                </div>
              )}
              {savedAnalyses.length ? (
                savedAnalyses.filter((item) => (item.title + " " + item.message).toLowerCase().includes(savedSearch.trim().toLowerCase())).length ? (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {savedAnalyses.filter((item) => (item.title + " " + item.message).toLowerCase().includes(savedSearch.trim().toLowerCase())).map((item) => (
                      <article key={item.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E8E2F1] bg-[#FBFAFD] p-4 transition hover:border-[#CFC2FF] hover:shadow-sm">
                        <div>
                          <p className="text-sm font-bold text-[#241D31]">{item.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#777184]">{item.message}</p>
                          <p className="mt-2 text-[11px] text-[#8B8498]">{new Date(item.createdAt).toLocaleString()} · {item.findings.length} findings · {item.questions.length} questions</p>
                          <div className="mt-4">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8498]">Deliverables progress</span>
                              <span className="text-[10px] font-extrabold tabular-nums text-[#5D3ACB]">{item.completed.length}/{item.deliverables.length}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[#EEE9FF]">
                              <div className="h-full rounded-full bg-[#7654E8] transition-all" style={{ width: (item.deliverables.length ? Math.min(100, Math.round(item.completed.length / item.deliverables.length * 100)) : 0) + "%" }} />
                            </div>
                            <p className="mt-2 text-[10px] font-semibold text-[#777184]">
                              {item.deliverables.length > 0 && item.completed.length >= item.deliverables.length ? "Checklist complete" : item.completed.length > 0 ? "In progress" : "Not started"}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => openSavedAnalysis(item)} className="rounded-xl bg-[#7654E8] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#5D3ACB]">Open project →</button>
                          <button type="button" onClick={() => deleteSavedAnalysis(item.id)} className="rounded-xl border border-[#E8E2F1] px-4 py-2.5 text-xs font-semibold text-[#777184] transition hover:bg-[#FFF0EC]">Delete</button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : <p className="mt-4 rounded-2xl border border-dashed border-[#E8E2F1] bg-[#FBFAFD] p-4 text-sm text-[#777184]">No saved projects match “{savedSearch}”. Try another word.</p>
              ) : <p className="mt-4 rounded-2xl border border-dashed border-[#E8E2F1] bg-[#FBFAFD] p-4 text-sm text-[#777184]">No projects saved yet. Analyse a client request, then choose “Save project” to keep it here.</p>}
              <p className="mt-3 text-[11px] leading-5 text-slate-400">Saved only in this browser on this device. It is not synced to an account or cloud. Avoid saving sensitive client information on a shared device.</p>
            </section>

            {analyzed && (
              <div id="analysis-results" className="mt-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCEBE7] bg-[#F2F7F5] p-4"><div><p className="text-sm font-bold text-[#426D66]">Your analysis is ready</p><p className="mt-1 text-xs text-[#607D79]">Review the findings, then save a copy to revisit later.</p></div><button type="button" onClick={saveCurrentAnalysis} className="rounded-xl bg-[#607D9B] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#4D6682]">＋ Save project</button></div>
                <section className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#DCEBE7] bg-[#EAF2EF] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#426D66]">Confirmed</p><span className="text-lg text-[#426D66]">✓</span></div><p className="mt-3 text-3xl font-black text-[#355A50]">{confirmedCount}</p><p className="mt-1 text-xs text-[#607D79]">Supported by a client quote</p></div>
                  <div className="rounded-2xl border border-[#F0E1DC] bg-[#F7EEEA] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#9A625A]">Needs clarity</p><span className="text-lg text-[#B47B70]">✳</span></div><p className="mt-3 text-3xl font-black text-[#9A625A]">{unclearCount}</p><p className="mt-1 text-xs text-[#8D6255]">Wording to clarify with the client</p></div>
                  <div className="rounded-2xl border border-[#E8EDF2] bg-[#E8EDF2] p-5"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-[#526B87]">Missing</p><span className="text-lg text-[#7890AA]">＋</span></div><p className="mt-3 text-3xl font-black text-[#40566F]">{missingCount}</p><p className="mt-1 text-xs text-[#607D9B]">Decisions not found in the request</p></div>
                </section>

                <section id="analysis" className="scroll-mt-24 rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">02 / Review the evidence</p><h2 className="mt-1 text-2xl font-black">Analysis Studio</h2><p className="mt-1 text-sm text-slate-500">Separate evidence, uncertainty and decisions in one place.</p></div><button type="button" onClick={addFinding} className="rounded-xl border border-[#D5DEE7] bg-[#F3F6F8] px-4 py-2.5 text-sm font-bold text-[#526B87]">+ Add finding</button></div>
                  <div className="mt-5 grid gap-4 xl:grid-cols-2">
                    {([
                      { category: "Confirmed" as Category, title: "Confirmed", sub: "What the client actually said", color: "border-[#DCEBE7] bg-[#F2F7F5]", badge: "bg-[#DCEBE7] text-[#426D66]" },
                      { category: "Unclear" as Category, title: "Needs clarity", sub: "What could mean several things", color: "border-[#F0E1DC] bg-[#F7F8FA]", badge: "bg-[#F7EEEA] text-[#9A625A]" },
                      { category: "Missing" as Category, title: "Missing decisions", sub: "What still needs an answer", color: "border-[#E8EDF2] bg-[#F3F6F8]", badge: "bg-[#E8EDF2] text-[#526B87]" },
                    ]).map((group) => (
                      <div key={group.category} className={"rounded-2xl border p-3 " + group.color}>
                        <div className="px-1 pb-3"><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + group.badge}>{findings.filter((f) => f.category === group.category).length} items</span><h3 className="mt-3 text-base font-black">{group.title}</h3><p className="mt-1 text-xs text-slate-500">{group.sub}</p></div>
                        <div className="space-y-3">
                          {findings.filter((f) => f.category === group.category).map((f) => {
                            const evidenceValid = Boolean(f.evidence.trim() && sourceText.includes(f.evidence.trim()));
                            return <article key={f.id} className="rounded-xl border border-white bg-white p-3 shadow-sm">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Finding title<input value={f.text} onChange={(e) => updateFinding(f.id, { text: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm font-semibold normal-case tracking-normal text-[#17243A]" /></label>
                              <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Category<select aria-label="Finding category" value={f.category} onChange={(e) => updateFinding(f.id, { category: e.target.value as Category })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm font-medium normal-case tracking-normal text-[#17243A]"><option>Confirmed</option><option>Unclear</option><option>Missing</option></select></label>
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

                <section id="spotlight" className="scroll-mt-24 rounded-3xl border border-[#F0E1DC] bg-[#F7F8FA] p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9A625A]">03 / Look closer</p><h2 className="mt-1 text-2xl font-black">Ambiguity spotlight</h2><p className="mt-1 text-sm text-slate-600">Phrases that deserve a second look before anyone starts building.</p></div><span className="rounded-full bg-[#F7EEEA] px-3 py-1.5 text-xs font-bold text-[#9A625A]">{unclearCount} to clarify</span></div>
                  {findings.filter((f) => f.category === "Unclear").length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-2">{findings.filter((f) => f.category === "Unclear").slice(0, 6).map((f) => <article key={f.id} className="rounded-2xl border border-[#F0E1DC] bg-white p-4"><span className="inline-flex rounded-lg bg-[#F7EEEA] px-2.5 py-1 text-xs font-black text-[#9A625A]">“{f.text}”</span><p className="mt-3 text-sm leading-6 text-slate-700">{f.explanation}</p>{f.evidence && <p className="mt-3 border-l-2 border-[#B47B70] pl-3 text-xs italic leading-5 text-slate-500">{f.evidence}</p>}</article>)}</div> : <p className="mt-5 rounded-xl border border-dashed border-[#E8D8D2] bg-white/70 p-4 text-sm text-slate-600">No unclear phrases were flagged by the current rule-based checks.</p>}
                </section>

                <section id="questions" className="scroll-mt-24 rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">04 / Decide what to ask</p><h2 className="mt-1 text-2xl font-black">Clarification desk · priority questions</h2><p className="mt-1 text-sm text-slate-500">Start with decisions that can change cost, scope, or delivery.</p></div>
                  <div className="mt-5 grid gap-3 lg:grid-cols-2">
                    {questions.map((q, index) => <article key={q.id} className="rounded-2xl border border-[#E8EDF2] bg-[#F7F9FB] p-4">
                      <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Question {String(index + 1).padStart(2, "0")}</span><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + (q.impact === "High" ? "bg-[#F7EEEA] text-[#9A625A]" : "bg-[#E8EDF2] text-[#526B87]")}>{q.impact} impact</span></div>
                      <h3 className="mt-3 font-bold leading-6">{q.question}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{q.reason}</p>
                      <label className="mt-4 block text-xs font-bold text-slate-600">Client's answer<textarea value={q.answer} onChange={(e) => setQuestions((current) => current.map((item) => item.id === q.id ? { ...item, answer: e.target.value } : item))} rows={2} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal" placeholder="Record the client's answer..." /></label>
                      <button type="button" onClick={() => recordAnswer(q.id)} className="mt-3 text-xs font-bold text-[#526B87] underline">Save answer to conversation</button>
                    </article>)}
                    {!questions.length && <p className="rounded-xl bg-[#F3F6F8] p-4 text-sm text-slate-500">No questions were generated. Review the findings and add any questions you still need to ask.</p>}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">05 / Keep the conversation connected</p><h2 className="mt-1 text-2xl font-black">Client replies</h2><p className="mt-1 text-sm text-slate-500">Record what the client says, then refresh the analysis with that reply.</p></div>
                  <textarea value={clientReply} onChange={(e) => setClientReply(e.target.value)} rows={3} className="mt-4 w-full rounded-xl border border-slate-200 bg-[#FFFFFF] p-3 text-sm focus:border-[#607D9B] focus:outline-none focus:ring-4 focus:ring-[#607D9B]/10" placeholder="Paste or type the client's answer..." />
                  <button type="button" onClick={recordReply} className="mt-3 rounded-xl bg-[#607D9B] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#4D6682]">Record reply and re-analyse</button>
                  {replyLog.length > 0 && <div className="mt-4 space-y-2 rounded-xl bg-[#F3F6F8] p-4"><h3 className="text-sm font-bold">Conversation log</h3>{replyLog.map((reply, i) => <p key={i} className="text-sm leading-6 text-slate-700">{reply}</p>)}</div>}
                </section>

                <section id="brief" className="scroll-mt-24 rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">06 / Ready to shape</p><h2 className="mt-1 text-2xl font-black">Your project brief</h2><p className="mt-1 text-sm text-slate-500">Edit the summary and track deliverables before sharing.</p></div><span className="rounded-full bg-[#E8EDF2] px-3 py-1.5 text-xs font-bold text-[#526B87]">{completed.length} / {deliverables.length} done</span></div>
                  <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-slate-500">Editable project summary<textarea aria-label="Editable project summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={7} className="mt-2 w-full rounded-2xl border border-slate-200 bg-[#FFFFFF] p-4 text-sm font-normal leading-6 normal-case tracking-normal text-[#17243A] focus:border-[#607D9B] focus:outline-none focus:ring-4 focus:ring-[#607D9B]/10" /></label>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-black">Deliverables checklist</h3><span className="rounded-full bg-[#E8EDF2] px-3 py-2 text-xs font-bold text-[#526B87]">{progress}% complete</span></div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8EDF2]"><div className="h-full rounded-full bg-[#607D9B] transition-all" style={{ width: progress + "%" }} /></div>
                  <div className="mt-4 space-y-2">{deliverables.map((item) => <label key={item} className="flex items-start gap-3 rounded-xl border border-[#E8EDF2] p-3 transition hover:border-[#D5DEE7]"><input type="checkbox" checked={completed.includes(item)} onChange={() => toggleDeliverable(item)} className="mt-1 h-4 w-4 accent-[#607D9B]" /><span className={"text-sm leading-6 " + (completed.includes(item) ? "text-slate-400 line-through" : "text-slate-700")}>{item}</span></label>)}</div>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={newDeliverable} onChange={(e) => setNewDeliverable(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 p-3 text-sm focus:border-[#607D9B] focus:outline-none" placeholder="Add a deliverable..." /><button type="button" onClick={addDeliverable} className="rounded-xl border border-[#D5DEE7] bg-[#F3F6F8] px-4 py-3 text-sm font-bold text-[#526B87]">+ Add deliverable</button></div>
                  <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E8EDF2] pt-5"><button type="button" onClick={downloadTxt} className="rounded-xl border border-[#D5DEE7] bg-[#F3F6F8] px-5 py-3 text-sm font-bold text-[#526B87] transition hover:bg-[#E8EDF2]">Download TXT</button><button type="button" onClick={downloadPdf} className="rounded-xl bg-[#607D9B] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#4D6682]">Export project brief PDF →</button></div>
                </section>

                <section id="changes" className="scroll-mt-24 rounded-2xl border border-[#E8EDF2] bg-white p-5 shadow-[0_4px_18px_rgba(55,45,70,0.045)] sm:p-7">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#526B87]">07 / Keep decisions current</p><h2 className="mt-1 text-2xl font-black">Change history</h2><p className="mt-1 text-sm text-slate-500">Compare the current request with a later full client message.</p></div>
                  <textarea value={updateMessage} onChange={(e) => { setUpdateMessage(e.target.value); setChangeReport(null); }} rows={4} className="mt-4 w-full rounded-xl border border-slate-200 bg-[#FFFFFF] p-3 text-sm focus:border-[#607D9B] focus:outline-none" placeholder="Paste the updated full client message..." />
                  <div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={compareUpdate} className="rounded-xl border border-[#D5DEE7] bg-[#F3F6F8] px-5 py-3 text-sm font-bold text-[#526B87]">Compare changes</button>{changeReport && <button type="button" onClick={acceptUpdate} className="rounded-xl bg-[#607D9B] px-5 py-3 text-sm font-extrabold text-white">Accept update and refresh brief</button>}</div>
                  {changeReport && <div className="mt-5 grid gap-3 md:grid-cols-3"><div className="rounded-xl bg-[#EAF2EF] p-4"><h3 className="text-sm font-bold text-[#426D66]">Added · {changeReport.added.length}</h3>{changeReport.added.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#426D66]">+ {s}</p>)}</div><div className="rounded-xl bg-[#F7EEEA] p-4"><h3 className="text-sm font-bold text-[#9A625A]">Removed · {changeReport.removed.length}</h3>{changeReport.removed.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#9A625A]">− {s}</p>)}</div><div className="rounded-xl bg-[#E8EDF2] p-4"><h3 className="text-sm font-bold text-[#526B87]">Unchanged · {changeReport.unchanged.length}</h3>{changeReport.unchanged.map((s, i) => <p key={i} className="mt-2 text-xs leading-5 text-[#526B87]">= {s}</p>)}</div></div>}
                  {previousMessage && <details className="mt-4 rounded-xl bg-[#F3F6F8] p-4"><summary className="cursor-pointer text-sm font-bold">View previous accepted message</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{previousMessage}</p></details>}
                </section>
              </div>
            )}


            {!analyzed && workspace !== "home" && workspace !== "analysis" && (
              <section className="rounded-3xl border border-[#F0E3E0] bg-white p-8 text-center shadow-sm sm:p-12">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8E9E7] text-2xl text-[#A96F78]">✦</div>
                <h2 className="mt-5 text-2xl font-black text-[#493743]">Your workspace is ready</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Start with a client request in Analysis Studio. Your clarification questions, project brief and change history will appear here once you analyse a message.</p>
                <button type="button" onClick={() => setWorkspace("analysis")} className="mt-6 rounded-xl bg-[#A96F78] px-5 py-3 text-sm font-bold text-white hover:bg-[#915B65]">Go to Analysis Studio →</button>
              </section>
            )}
            <section id="accuracy-note" className="mt-6 rounded-2xl border border-[#E8D8D2] bg-[#F7F8FA] p-5 text-sm leading-6 text-[#65534E]">
              <h2 className="font-bold">Accuracy and privacy</h2>
              <p className="mt-2">This version uses rule-based pattern matching, not an LLM. It may miss unusual wording. Confirmed items require an exact supporting quote, but a person must still verify the meaning with the client. Your active project, replies and edits are stored in this browser on this device so they remain available while you move between workspace screens. They are not sent to an account or cloud database.</p>
            </section>
            <section aria-labelledby="product-status" className="mt-8 rounded-2xl border border-[#D5DEE7] bg-white p-5 sm:p-6">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#607D9B]">Product transparency</p>
              <h2 id="product-status" className="mt-2 text-lg font-bold text-[#17243A]">What this version does — and what it does not do</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-[#426D66]">Available now</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600">
                    <li>Rule-based phrase checks for selected wording patterns.</li>
                    <li>Editable findings, clarification questions, replies and deliverables.</li>
                    <li>TXT and PDF brief export.</li>
                    <li>Saved analyses stored locally in this browser.</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#9A625A]">Not included yet</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600">
                    <li>No AI/LLM understanding: unusual wording may be missed.</li>
                    <li>No user accounts, cloud database, or cross-device sync.</li>
                    <li>The five workspaces have dedicated routes: Home, Analysis Studio, Clarification Desk, Project Brief, and Change History.</li>
                    <li>No client invitations, live collaboration, or external integrations.</li>
                  </ul>
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-[#F3F6F8] p-3 text-xs leading-5 text-[#526B87]">Privacy note: your active project and saved analyses are kept in this browser on this device. Clearing browser storage can erase them. They do not sync across devices. Do not use this version to store confidential client information.</p>
            </section>
            <footer className="mt-8 border-t border-[#E8EDF2] py-6 text-xs text-slate-500">BriefReady · Don&apos;t guess. Ask before you build.</footer>
          </div>
        </div>
      </div>
    </main>
  );
}

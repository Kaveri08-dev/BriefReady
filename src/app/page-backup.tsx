
"use client";

import { useState } from "react";
import jsPDF from "jspdf";

type Finding = {
  category: string;
  text: string;
  explanation: string;
  evidence: string;
};

type Question = {
  question: string;
  impact: "High" | "Medium";
  reason: string;
};

export default function Home() {
  const [message, setMessage] = useState("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [confirmedRequirements, setConfirmedRequirements] = useState<string[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [completedDeliverables, setCompletedDeliverables] = useState<string[]>([]);
  const [analyzed, setAnalyzed] = useState(false);
  const [editableSummary, setEditableSummary] = useState("");

  function analyzeMessage() {
    if (!message.trim()) {
      alert("Please paste a client message first.");
      return;
    }

    const results: Finding[] = [];
    const rankedQuestions: Question[] = [];
    const requirements: string[] = [];
    const checklist: string[] = [];
    const normalizedMessage = message.toLowerCase();

    function addRequirement(requirement: string, task: string) {
      if (!requirements.includes(requirement)) {
        requirements.push(requirement);
        checklist.push(task);
      }
    }

    // Website detection
    if (/\bwebsite\b|\bweb site\b/i.test(message)) {
      addRequirement("A website is requested.", "Build the website");
    }

    // Explicit page and section requests
    const pagePatterns = [
      {
        pattern: /\b(?:home\s?page|homepage)\b/i,
        label: "Homepage",
      },
      {
        pattern: /\babout(?:\s+us)?\s+(?:page|section)\b|\b(?:page|section)\s+(?:for\s+)?about(?:\s+us)?\b/i,
        label: "About page",
      },
      {
        pattern: /\bcontact(?:\s+us)?\s+(?:page|section)\b|\b(?:page|section)\s+(?:for\s+)?contact(?:\s+us)?\b/i,
        label: "Contact page",
      },
      {
        pattern: /\bservices\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?services\b/i,
        label: "Services page",
      },
      {
        pattern: /\bportfolio\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?portfolio\b/i,
        label: "Portfolio page",
      },
      {
        pattern: /\bpricing\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?pricing\b/i,
        label: "Pricing page",
      },
      {
        pattern: /\bblog\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?blog\b/i,
        label: "Blog page",
      },
      {
        pattern: /\b(?:faq|frequently asked questions)\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|containing)\s+(?:the\s+)?(?:faq|frequently asked questions)\b/i,
        label: "FAQ page",
      },
    ];

    for (const page of pagePatterns) {
      if (page.pattern.test(message)) {
        addRequirement(page.label, `Create the ${page.label}`);
      }
    }

    // Portfolio showcase detection
    const portfolioShowcasePattern =
      /\b(showcase|display|feature|include|show)\b.{0,40}\b(portfolio|work|photography|projects)\b|\b(portfolio|work)\b.{0,30}\b(gallery|showcase)\b/i;

    const portfolioPageRequested =
      /\bportfolio\s+(page|section)\b|\b(page|section)\s+(for|about)\s+(its\s+)?portfolio\b/i.test(message);

    if (
      portfolioShowcasePattern.test(message) &&
      !portfolioPageRequested
    ) {
      addRequirement(
        "A portfolio showcase is requested.",
        "Add a portfolio showcase"
      );
    }

    // Website contact functionality detection
    const websiteContactPattern =
      /\b(customers|clients|visitors|people)\b.{0,80}\b(contact|reach|get in touch)\b.{0,80}\b(website|online|site)\b|\b(website|site)\b.{0,80}\b(contact|reach|get in touch)\b/i;

    if (websiteContactPattern.test(message)) {
      addRequirement(
        "Website contact functionality is requested.",
        "Add website contact functionality"
      );
    }

    // Appointment booking detection
    const appointmentPattern =
      /\b(appointment booking|book appointments|booking appointments|schedule appointments|appointment scheduling|online booking system|booking system for appointments|customers can book appointments|customers should be able to book|allow customers to book)\b/i;

    if (appointmentPattern.test(message)) {
      addRequirement(
        "Appointment booking is requested.",
        "Add appointment booking functionality"
      );
    }

    // Contact form detection
    const contactFormPattern =
      /\b(contact form|form to contact|form for contacting|send (?:us |a )?message(?:s)? through (?:the )?form|visitors can send (?:us )?messages|visitors can contact us through a form)\b/i;

    if (contactFormPattern.test(message)) {
      addRequirement(
        "A contact form is requested.",
        "Create the contact form"
      );
    }

    // Customer reviews and testimonials detection
    const reviewsPattern =
      /\b(customer reviews|client reviews|customer testimonials|client testimonials|display reviews|show reviews|display testimonials|show testimonials|reviews section|testimonials section|section for reviews|section for testimonials)\b/i;

    if (reviewsPattern.test(message)) {
      addRequirement(
        "Customer reviews or testimonials are requested.",
        "Add customer reviews or testimonials"
      );
    }

    // Social media links detection
    const socialMediaPattern =
      /\b(social media links|social media icons|links to (?:our |my |the )?social media|link (?:the website )?to (?:our |my )?social media|instagram link|facebook link|youtube link|linkedin link|social media profiles)\b/i;

    if (socialMediaPattern.test(message)) {
      addRequirement(
        "Social media links are requested.",
        "Add social media links"
      );
    }

    // Vague words detection
    const vagueWords = [
      "as soon as possible",
      "user-friendly",
      "high quality",
      "professional",
      "attractive",
      "affordable",
      "modern",
      "simple",
      "asap",
      "soon",
      "fast",
    ];

    const clarificationQuestions: Record<string, string> = {
      modern: "What design style do you consider modern? Can you share an example?",
      simple: "Which features or sections should be kept simple?",
      professional: "What does a professional-looking website mean to you?",
      attractive: "Do you have any design examples, colours, or styles you prefer?",
      "user-friendly": "What should users be able to do easily on the website?",
      asap: "What is your exact expected completion date?",
      "as soon as possible": "What is your exact expected completion date?",
      soon: "What is your exact expected completion date?",
      fast: "Which tasks or features need to be completed first?",
      affordable: "What is your approximate budget range?",
      "high quality": "What quality standards or examples should the project follow?",
    };

    for (const word of vagueWords) {
      if (word === "soon" && normalizedMessage.includes("as soon as possible")) {
        continue;
      }

      if (normalizedMessage.includes(word)) {
        const sentence = message
          .split(/[.!?\n]+/)
          .find((part) => part.toLowerCase().includes(word));

        results.push({
          category: "Needs clarification",
          text: word,
          explanation: `The client used "${word}". Ask what they mean before treating it as a confirmed requirement.`,
          evidence: sentence?.trim() || message,
        });

        const wordsCoveredByHighImpactQuestions = [
          "asap",
          "as soon as possible",
          "soon",
          "affordable",
        ];

        if (!wordsCoveredByHighImpactQuestions.includes(word)) {
          rankedQuestions.push({
            question:
              clarificationQuestions[word] ||
              `What exactly do you mean by "${word}"?`,
            impact: "Medium",
            reason: `Clarifying "${word}" helps define the project requirements.`,
          });
        }
      }
    }

    // Deadline detection
    const hasDeadline =
      /\b(deadline|due date)\b/i.test(normalizedMessage) ||
      /\b(by|before|on)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2})\b/i.test(
        normalizedMessage
      );

    if (!hasDeadline) {
      results.push({
        category: "Missing decision",
        text: "Deadline",
        explanation:
          "The message does not clearly state a specific project completion date.",
        evidence: "No explicit deadline was found in the original message.",
      });

      rankedQuestions.push({
        question: "What is the exact project delivery date?",
        impact: "High",
        reason: "A clear deadline helps plan the work.",
      });
    }

    // Budget detection
    const mentionsBudget =
      /\b(budget|cost|price|payment)\b/i.test(normalizedMessage) ||
      /[$₹€£]\s*\d/i.test(normalizedMessage);

    const budgetIsUnclear =
      /\b(undecided|not decided|haven't decided|not sure|don't know|unknown|affordable|cheap|expensive|not finalized)\b/i.test(
        normalizedMessage
      );

    const hasBudget = mentionsBudget && !budgetIsUnclear;

    if (!hasBudget) {
      results.push({
        category: "Missing decision",
        text: "Budget",
        explanation:
          "The client has not provided a clear and specific budget amount.",
        evidence: "No confirmed budget amount was found in the original message.",
      });

      rankedQuestions.push({
        question: "What is the expected project budget?",
        impact: "High",
        reason: "Budget affects project scope and planning.",
      });
    }

    // Remove duplicate questions
    const uniqueQuestions = rankedQuestions.filter(
      (question, index, array) =>
        array.findIndex((item) => item.question === question.question) === index
    );

    // Sort high-impact questions first
    uniqueQuestions.sort((a, b) => {
      if (a.impact === "High" && b.impact === "Medium") return -1;
      if (a.impact === "Medium" && b.impact === "High") return 1;
      return 0;
    });

    setConfirmedRequirements(requirements);
    setDeliverables(checklist);
    setCompletedDeliverables([]);
    setFindings(results);
    setQuestions(uniqueQuestions);

    const summary = [
      "This project brief summarizes the client's request.",
      "",
      "Confirmed scope:",
      ...(requirements.length
        ? requirements.map((item) => `- ${item}`)
        : ["- No supported requirements were detected."]),
      "",
      `Unclear points identified: ${results.length}`,
      `Questions to clarify: ${uniqueQuestions.length}`,
    ].join("\n");

    setEditableSummary(summary);
    setAnalyzed(true);
  }

  function toggleDeliverable(item: string) {
    setCompletedDeliverables((previous) =>
      previous.includes(item)
        ? previous.filter((task) => task !== item)
        : [...previous, item]
    );
  }

  function getBriefContent() {
    const generatedDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    return [
      "BRIEFREADY - PROJECT BRIEF",
      "================================",
      `Generated Date: ${generatedDate}`,
      "",
      "PROJECT SUMMARY",
      "--------------------------------",
      editableSummary,
      "",
      "ORIGINAL CLIENT MESSAGE",
      "--------------------------------",
      message,
      "",
      "CONFIRMED REQUIREMENTS",
      "--------------------------------",
      ...(confirmedRequirements.length
        ? confirmedRequirements.map((item) => `- ${item}`)
        : ["No supported requirements were detected."]),
      "",
      "DELIVERABLES CHECKLIST",
      "--------------------------------",
      ...(deliverables.length
        ? deliverables.map((item) =>
            `${completedDeliverables.includes(item) ? "[Completed]" : "[ ]"} ${item}`
          )
        : ["No deliverables were detected."]),
      "",
      `Checklist progress: ${completedDeliverables.length} / ${deliverables.length} completed`,
      "",
      "ANALYSIS RESULTS",
      "--------------------------------",
      ...(findings.length
        ? findings.map(
            (finding) =>
              `${finding.category}: ${finding.text}\nExplanation: ${finding.explanation}\nOriginal wording: "${finding.evidence}"\n`
          )
        : ["No matching unclear points or missing decisions were detected."]),
      "",
      "QUESTIONS TO ASK THE CLIENT",
      "--------------------------------",
      ...(questions.length
        ? questions.map(
            (question, index) =>
              `${index + 1}. ${question.question}\nImpact: ${question.impact}\nReason: ${question.reason}\n`
          )
        : ["No additional questions were generated."]),
      "",
      "Note: This brief was generated using BriefReady's basic rule-based checker. Review it before sharing.",
    ].join("\n");
  }

  function downloadBrief() {
    const briefContent = getBriefContent();

    const file = new Blob([briefContent], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "BriefReady-Project-Brief.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function downloadPDF() {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const usableWidth = pageWidth - margin * 2;
    let y = 20;

    function addPageIfNeeded(height: number) {
      if (y + height > pageHeight - 20) {
        pdf.addPage();
        y = 20;
      }
    }

    function addHeading(heading: string) {
      addPageIfNeeded(16);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.setTextColor(8, 145, 178);
      pdf.text(heading, margin, y);
      y += 9;
      pdf.setDrawColor(180, 200, 210);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 8;
    }

    function addParagraph(text: string, size = 10) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(45, 55, 72);

      const lines = pdf.splitTextToSize(text, usableWidth);

      for (const line of lines) {
        addPageIfNeeded(6);
        pdf.text(line, margin, y);
        y += 5;
      }

      y += 3;
    }

    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, 48, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);
    pdf.setTextColor(34, 211, 238);
    pdf.text("BriefReady", margin, 21);

    pdf.setFontSize(16);
    pdf.setTextColor(255, 255, 255);
    pdf.text("PROJECT BRIEF", margin, 34);

    y = 60;

    const generatedDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    addParagraph(`Generated Date: ${generatedDate}`);

    addHeading("PROJECT SUMMARY");
    addParagraph(editableSummary);

    addHeading("ORIGINAL CLIENT MESSAGE");
    addParagraph(message);

    addHeading("CONFIRMED REQUIREMENTS");
    if (confirmedRequirements.length) {
      confirmedRequirements.forEach((item) => addParagraph(`• ${item}`));
    } else {
      addParagraph("No supported requirements were detected.");
    }

    addHeading("DELIVERABLES CHECKLIST");
    if (deliverables.length) {
      deliverables.forEach((item) => {
        const status = completedDeliverables.includes(item) ? "[Completed]" : "[ ]";
        addParagraph(`${status} ${item}`);
      });
    } else {
      addParagraph("No deliverables were detected.");
    }

    addParagraph(
      `Checklist progress: ${completedDeliverables.length} / ${deliverables.length} completed`
    );

    addHeading("ANALYSIS RESULTS");
    if (findings.length) {
      findings.forEach((finding) => {
        addParagraph(`${finding.category}: ${finding.text}`, 11);
        addParagraph(`Explanation: ${finding.explanation}`);
        addParagraph(`Original wording: "${finding.evidence}"`);
      });
    } else {
      addParagraph("No matching unclear points or missing decisions were detected.");
    }

    addHeading("QUESTIONS TO ASK THE CLIENT");
    if (questions.length) {
      questions.forEach((question, index) => {
        addParagraph(`${index + 1}. ${question.question}`, 11);
        addParagraph(`Impact: ${question.impact}`);
        addParagraph(`Reason: ${question.reason}`);
      });
    } else {
      addParagraph("No additional questions were generated.");
    }

    addParagraph(
      "Note: This brief was generated using BriefReady's basic rule-based checker. Review it before sharing.",
      9
    );

    const totalPages = pdf.getNumberOfPages();

    for (let page = 1; page <= totalPages; page++) {
      pdf.setPage(page);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(120, 130, 145);
      pdf.text(
        `BriefReady | Page ${page} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
    }

    pdf.save("BriefReady-Project-Brief.pdf");
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-16 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-cyan-400">BriefReady</h1>
          <span className="text-sm text-slate-400">Client brief analyzer</span>
        </header>

        <section className="mb-12 text-center">
          <h2 className="mb-5 text-4xl font-bold md:text-6xl">
            Don't guess what your client really means.
          </h2>
          <p className="text-lg text-slate-300">
            Find unclear requirements, missing decisions, and questions to ask
            before starting a project.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-700 bg-slate-900 p-6">
          <label className="mb-3 block text-lg font-semibold">
            Paste your client's project message
          </label>

          <textarea
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setAnalyzed(false);
            }}
            placeholder="Example: I need a modern website for my business. Make it simple and professional. I need it ASAP."
            className="min-h-48 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-cyan-400"
          />

          <button
            onClick={analyzeMessage}
            className="mt-5 w-full rounded-xl bg-cyan-400 px-6 py-4 font-bold text-slate-950 hover:bg-cyan-300"
          >
            Analyze project message
          </button>
        </section>

        {analyzed && (
          <>
            <section className="mt-8 rounded-2xl border border-cyan-900 bg-slate-900 p-6">
              <h2 className="mb-2 text-2xl font-bold text-cyan-400">
                Editable Project Summary
              </h2>
              <p className="mb-4 text-sm text-slate-400">
                Review and edit this summary before downloading your project brief.
                Your changes will appear in both the TXT and PDF downloads.
              </p>

              <label className="mb-2 block font-semibold text-slate-200">
                Project summary
              </label>

              <textarea
                value={editableSummary}
                onChange={(event) => setEditableSummary(event.target.value)}
                className="min-h-48 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-cyan-400"
                placeholder="Your project summary will appear here..."
              />
            </section>

            <section className="mt-8 space-y-3">
              <button
                onClick={downloadBrief}
                className="w-full rounded-xl border border-cyan-400 bg-cyan-400/10 px-6 py-4 font-bold text-cyan-300 hover:bg-cyan-400/20"
              >
                ↓ Download Project Brief (.txt)
              </button>

              <button
                onClick={downloadPDF}
                className="w-full rounded-xl bg-cyan-400 px-6 py-4 font-bold text-slate-950 hover:bg-cyan-300"
              >
                ↓ Download Project Brief (PDF)
              </button>

              <p className="text-center text-sm text-slate-400">
                Download your edited project brief to review or share.
              </p>
            </section>

            <section className="mt-10">
              <h2 className="mb-5 text-2xl font-bold">Confirmed Requirements</h2>

              {confirmedRequirements.length === 0 ? (
                <p className="rounded-xl bg-slate-900 p-5 text-slate-300">
                  No supported requirements were detected by this basic
                  checker. This does not mean the client has no requirements.
                </p>
              ) : (
                <div className="space-y-3">
                  {confirmedRequirements.map((requirement, index) => (
                    <article
                      key={`${requirement}-${index}`}
                      className="rounded-xl border border-emerald-900 bg-slate-900 p-5"
                    >
                      <p className="font-semibold text-emerald-400">
                        ✓ {requirement}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="mb-5 text-2xl font-bold">Deliverables Checklist</h2>

              {deliverables.length === 0 ? (
                <p className="rounded-xl bg-slate-900 p-5 text-slate-300">
                  No deliverables could be generated from the detected
                  requirements.
                </p>
              ) : (
                <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="font-semibold text-slate-200">Project tasks</p>
                    <p className="text-sm text-cyan-400">
                      {completedDeliverables.length} / {deliverables.length} completed
                    </p>
                  </div>

                  <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all"
                      style={{
                        width: `${
                          (completedDeliverables.length / deliverables.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <div className="divide-y divide-slate-700">
                    {deliverables.map((item, index) => (
                      <label
                        key={`${item}-${index}`}
                        className="flex cursor-pointer items-center gap-3 py-4 text-slate-200 first:pt-0 last:pb-0"
                      >
                        <input
                          type="checkbox"
                          checked={completedDeliverables.includes(item)}
                          onChange={() => toggleDeliverable(item)}
                          className="h-5 w-5 accent-cyan-400"
                        />
                        <span
                          className={
                            completedDeliverables.includes(item)
                              ? "text-slate-500 line-through"
                              : ""
                          }
                        >
                          {item}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="mb-5 text-2xl font-bold">Analysis results</h2>

              {findings.length === 0 ? (
                <p className="rounded-xl bg-slate-900 p-5 text-slate-300">
                  No matching vague words or missing deadline/budget details
                  were detected by this basic checker. This does not mean
                  every requirement is clear.
                </p>
              ) : (
                <div className="space-y-4">
                  {findings.map((finding, index) => (
                    <article
                      key={`${finding.category}-${finding.text}-${index}`}
                      className="rounded-xl border border-slate-700 bg-slate-900 p-5"
                    >
                      <p className="mb-2 text-sm font-semibold text-cyan-400">
                        {finding.category}
                      </p>
                      <h3 className="mb-2 text-xl font-bold">{finding.text}</h3>
                      <p className="text-slate-300">{finding.explanation}</p>
                      <div className="mt-4 rounded-lg border border-cyan-900 bg-slate-950 p-4">
                        <p className="mb-2 text-sm font-semibold text-cyan-400">
                          Original client wording
                        </p>
                        <p className="text-sm text-slate-300">
                          "{finding.evidence}"
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="mb-5 text-2xl font-bold">Questions to ask</h2>

              {questions.length === 0 ? (
                <p className="rounded-xl bg-slate-900 p-5 text-slate-300">
                  No additional questions were generated by this basic checker.
                </p>
              ) : (
                <div className="space-y-4">
                  {questions.map((question, index) => (
                    <article
                      key={`${question.question}-${index}`}
                      className="rounded-xl border border-slate-700 bg-slate-900 p-5"
                    >
                      <h3 className="mb-3 text-lg font-bold">
                        {question.question}
                      </h3>
                      <p
                        className={`mb-2 text-sm font-semibold ${
                          question.impact === "High"
                            ? "text-amber-400"
                            : "text-cyan-400"
                        }`}
                      >
                        {question.impact} impact
                      </p>
                      <p className="text-slate-300">{question.reason}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="mt-16 border-t border-slate-800 pt-6 text-center text-sm text-slate-500">
          BriefReady — Clearer projects start with clearer questions.
        </footer>
      </div>
    </main>
  );
}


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

const sampleMessage =
  "Hi, I need a modern and professional website for my photography business. Please include an About page, a portfolio showcase, and a contact form. The design should be simple and user-friendly. I need it ASAP. My budget is affordable, so please keep the cost reasonable.";

export default function Home() {
  const [message, setMessage] = useState("");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [confirmedRequirements, setConfirmedRequirements] =
    useState<string[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [completedDeliverables, setCompletedDeliverables] =
    useState<string[]>([]);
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
        pattern:
          /\babout(?:\s+us)?\s+(?:page|section)\b|\b(?:page|section)\s+(?:for\s+)?about(?:\s+us)?\b/i,
        label: "About page",
      },
      {
        pattern:
          /\bcontact(?:\s+us)?\s+(?:page|section)\b|\b(?:page|section)\s+(?:for\s+)?contact(?:\s+us)?\b/i,
        label: "Contact page",
      },
      {
        pattern:
          /\bservices\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?services\b/i,
        label: "Services page",
      },
      {
        pattern:
          /\bportfolio\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?portfolio\b/i,
        label: "Portfolio page",
      },
      {
        pattern:
          /\bpricing\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?pricing\b/i,
        label: "Pricing page",
      },
      {
        pattern:
          /\bblog\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|about)\s+(?:its\s+)?blog\b/i,
        label: "Blog page",
      },
      {
        pattern:
          /\b(?:faq|frequently asked questions)\s+(?:page|section)\b|\b(?:page|section)\s+(?:for|containing)\s+(?:the\s+)?(?:faq|frequently asked questions)\b/i,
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
      /\bportfolio\s+(page|section)\b|\b(page|section)\s+(for|about)\s+(its\s+)?portfolio\b/i.test(
        message
      );

    if (
      portfolioShowcasePattern.test(message) &&
      !portfolioPageRequested
    ) {
      addRequirement(
        "A portfolio showcase is requested.",
        "Add a portfolio showcase"
      );
    }

    // Website contact functionality
    const websiteContactPattern =
      /\b(customers|clients|visitors|people)\b.{0,80}\b(contact|reach|get in touch)\b.{0,80}\b(website|online|site)\b|\b(website|site)\b.{0,80}\b(contact|reach|get in touch)\b/i;

    if (websiteContactPattern.test(message)) {
      addRequirement(
        "Website contact functionality is requested.",
        "Add website contact functionality"
      );
    }

    // Appointment booking
    const appointmentPattern =
      /\b(appointment booking|book appointments|booking appointments|schedule appointments|appointment scheduling|online booking system|booking system for appointments|customers can book appointments|customers should be able to book|allow customers to book)\b/i;

    if (appointmentPattern.test(message)) {
      addRequirement(
        "Appointment booking is requested.",
        "Add appointment booking functionality"
      );
    }

    // Contact form
    const contactFormPattern =
      /\b(contact form|form to contact|form for contacting|send (?:us |a )?message(?:s)? through (?:the )?form|visitors can send (?:us )?messages|visitors can contact us through a form)\b/i;

    if (contactFormPattern.test(message)) {
      addRequirement(
        "A contact form is requested.",
        "Create the contact form"
      );
    }

    // Reviews and testimonials
    const reviewsPattern =
      /\b(customer reviews|client reviews|customer testimonials|client testimonials|display reviews|show reviews|display testimonials|show testimonials|reviews section|testimonials section|section for reviews|section for testimonials)\b/i;

    if (reviewsPattern.test(message)) {
      addRequirement(
        "Customer reviews or testimonials are requested.",
        "Add customer reviews or testimonials"
      );
    }

    // Social media
    const socialMediaPattern =
      /\b(social media links|social media icons|links to (?:our |my |the )?social media|link (?:the website )?to (?:our |my )?social media|instagram link|facebook link|youtube link|linkedin link|social media profiles)\b/i;

    if (socialMediaPattern.test(message)) {
      addRequirement(
        "Social media links are requested.",
        "Add social media links"
      );
    }

    // Vague words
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
      modern:
        "What design style do you consider modern? Can you share an example?",
      simple: "Which features or sections should be kept simple?",
      professional:
        "What does a professional-looking website mean to you?",
      attractive:
        "Do you have any design examples, colours, or styles you prefer?",
      "user-friendly":
        "What should users be able to do easily on the website?",
      asap: "What is your exact expected completion date?",
      "as soon as possible":
        "What is your exact expected completion date?",
      soon: "What is your exact expected completion date?",
      fast: "Which tasks or features need to be completed first?",
      affordable: "What is your approximate budget range?",
      "high quality":
        "What quality standards or examples should the project follow?",
    };

    for (const word of vagueWords) {
      if (
        word === "soon" &&
        normalizedMessage.includes("as soon as possible")
      ) {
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
        evidence:
          "No confirmed budget amount was found in the original message.",
      });

      rankedQuestions.push({
        question: "What is the expected project budget?",
        impact: "High",
        reason: "Budget affects project scope and planning.",
      });
    }

    // Remove duplicate questions and prioritize high-impact questions
    const uniqueQuestions = rankedQuestions.filter(
      (question, index, array) =>
        array.findIndex(
          (item) => item.question === question.question
        ) === index
    );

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

  function loadSample() {
    setMessage(sampleMessage);
    setAnalyzed(false);
  }

  function clearMessage() {
    setMessage("");
    setAnalyzed(false);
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
      pdf.setTextColor(37, 75, 190);
      pdf.text(heading, margin, y);
      y += 9;
      pdf.setDrawColor(210, 215, 225);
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

    pdf.setFillColor(23, 32, 54);
    pdf.rect(0, 0, pageWidth, 48, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);
    pdf.setTextColor(145, 177, 255);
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
      confirmedRequirements.forEach((item) =>
        addParagraph(`- ${item}`)
      );
    } else {
      addParagraph("No supported requirements were detected.");
    }

    addHeading("DELIVERABLES CHECKLIST");
    if (deliverables.length) {
      deliverables.forEach((item) => {
        const status = completedDeliverables.includes(item)
          ? "[Completed]"
          : "[ ]";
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
      addParagraph(
        "No matching unclear points or missing decisions were detected."
      );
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

  const progress =
    deliverables.length > 0
      ? (completedDeliverables.length / deliverables.length) * 100
      : 0;

  return (
    <main className="min-h-screen bg-[#F7F5EF] text-[#172036]">
      {/* Navigation */}
      <nav className="border-b border-[#E8E5DC] bg-[#F7F5EF]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#254BBE] text-lg font-black text-white shadow-lg shadow-blue-900/15">
              B
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight">
                BriefReady<span className="text-[#3159CF]">.</span>
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#858A96]">
                Project clarity studio
              </p>
            </div>
          </a>

          <div className="hidden items-center gap-3 sm:flex">
            <span className="rounded-full border border-[#E2DED4] bg-white px-4 py-2 text-xs font-semibold text-[#657087]">
              WORKSPACE / 01
            </span>
            <span className="h-2 w-2 rounded-full bg-[#77A68C]" />
            <span className="text-sm font-medium text-[#657087]">
              Ready to analyze
            </span>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-6 pb-20 pt-12 lg:px-10 lg:pt-16">
        {/* Hero */}
        <section className="relative mb-14 grid gap-10 lg:grid-cols-[1.5fr_0.8fr] lg:items-end">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D9DFEF] bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#3159CF]">
              <span className="h-2 w-2 rounded-full bg-[#3159CF]" />
              From client message to clear project scope
            </div>

            <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              Clear projects.
              <br />
              <span className="text-[#3159CF]">Better beginnings.</span>
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-8 text-[#697184] sm:text-lg">
              Turn confusing client requests into structured project briefs.
              Spot vague language, uncover missing decisions, and ask the
              right questions before work begins.
            </p>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-[#172036] p-7 text-white shadow-xl shadow-slate-900/10">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full border-[25px] border-white/5" />
            <p className="relative text-xs font-bold uppercase tracking-[0.2em] text-[#A9BDFB]">
              The BriefReady method
            </p>
            <div className="relative mt-6 space-y-5">
              {[
                ["01", "Read the request", "Start with the client's own words."],
                ["02", "Find the unknowns", "Separate clarity from ambiguity."],
                ["03", "Build the brief", "Turn decisions into actionable tasks."],
              ].map(([number, title, description]) => (
                <div key={number} className="flex gap-4">
                  <span className="text-sm font-bold text-[#A9BDFB]">
                    {number}
                  </span>
                  <div>
                    <p className="font-bold">{title}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Input workspace */}
        <section className="overflow-hidden rounded-[2rem] border border-[#E5E1D8] bg-white shadow-[0_18px_60px_rgba(23,32,54,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEECE6] px-7 py-6 sm:px-9">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3159CF]">
                Workspace / 01
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
                Client message
              </h2>
            </div>
            <span className="rounded-full bg-[#F1F3F9] px-4 py-2 text-xs font-bold text-[#697184]">
              STEP 1 — INPUT
            </span>
          </div>

          <div className="p-7 sm:p-9">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="client-message"
                className="text-sm font-bold text-[#29334A]"
              >
                Paste the original project request
              </label>
              <span className="text-xs text-[#9298A4]">
                {message.length} characters
              </span>
            </div>

            <textarea
              id="client-message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setAnalyzed(false);
              }}
              placeholder="Paste your client's message here. Include their requested features, preferences, deadlines, budget, and any other project details..."
              className="min-h-56 w-full resize-y rounded-2xl border border-[#E4E5E8] bg-[#FBFBFA] p-5 text-[15px] leading-7 text-[#29334A] outline-none transition placeholder:text-[#A5A9B2] focus:border-[#3159CF] focus:bg-white focus:ring-4 focus:ring-[#3159CF]/10"
            />

            <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={loadSample}
                  className="rounded-xl border border-[#DCE2F1] bg-[#F3F5FC] px-5 py-3 text-sm font-bold text-[#3159CF] transition hover:border-[#3159CF] hover:bg-[#EAF0FF]"
                >
                  ✳ Try sample message
                </button>
                <button
                  onClick={clearMessage}
                  className="rounded-xl px-4 py-3 text-sm font-semibold text-[#818795] transition hover:bg-[#F5F4F0] hover:text-[#29334A]"
                >
                  Clear text
                </button>
              </div>

              <button
                onClick={analyzeMessage}
                className="rounded-xl bg-[#254BBE] px-8 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-[#1E3FAD] hover:shadow-xl"
              >
                Analyze project message <span className="ml-2">→</span>
              </button>
            </div>

            <p className="mt-5 text-xs leading-6 text-[#969BA5]">
              Your message is analyzed by a basic rule-based checker in this
              version. Review all detected items before treating them as
              confirmed project decisions.
            </p>
          </div>
        </section>

        {/* Results */}
        {analyzed && (
          <section className="mt-14 space-y-10">
            {/* Results heading */}
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#3159CF]">
                  Workspace / 02
                </p>
                <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                  Your project overview<span className="text-[#3159CF]">.</span>
                </h2>
                <p className="mt-3 text-sm text-[#737B8B]">
                  Review the findings and refine your project brief.
                </p>
              </div>
              <span className="rounded-full border border-[#E4E1D9] bg-white px-4 py-2 text-xs font-bold text-[#697184]">
                ANALYSIS COMPLETE
              </span>
            </div>

            {/* Metric cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#858B98]">
                    Confirmed scope
                  </p>
                  <span className="text-lg text-[#659879]">✓</span>
                </div>
                <p className="mt-5 text-4xl font-black text-[#426F56]">
                  {confirmedRequirements.length}
                </p>
                <p className="mt-2 text-sm text-[#858B98]">
                  Detected requirements
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#858B98]">
                    Needs attention
                  </p>
                  <span className="text-lg text-[#C18B35]">!</span>
                </div>
                <p className="mt-5 text-4xl font-black text-[#B27A27]">
                  {findings.length}
                </p>
                <p className="mt-2 text-sm text-[#858B98]">
                  Unclear points detected
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#858B98]">
                    Questions
                  </p>
                  <span className="text-lg text-[#3159CF]">?</span>
                </div>
                <p className="mt-5 text-4xl font-black text-[#3159CF]">
                  {questions.length}
                </p>
                <p className="mt-2 text-sm text-[#858B98]">
                  Suggested client questions
                </p>
              </div>
            </div>

            {/* Summary editor */}
            <section className="overflow-hidden rounded-3xl border border-[#DDE3F2] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9ECF4] bg-[#F1F4FC] px-7 py-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3159CF]">
                    Your working document
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold">
                    Editable project summary
                  </h3>
                </div>
                <span className="rounded-full bg-white px-3 py-2 text-xs font-bold text-[#3159CF]">
                  EDITABLE
                </span>
              </div>

              <div className="p-7">
                <p className="mb-4 text-sm leading-6 text-[#788092]">
                  This summary is generated from detected requirements and
                  analysis counts. You can edit it before exporting your brief.
                </p>
                <textarea
                  value={editableSummary}
                  onChange={(event) =>
                    setEditableSummary(event.target.value)
                  }
                  className="min-h-48 w-full rounded-xl border border-[#E3E5EA] bg-[#FBFBFA] p-5 text-sm leading-7 text-[#29334A] outline-none focus:border-[#3159CF] focus:ring-4 focus:ring-[#3159CF]/10"
                  placeholder="Your project summary will appear here..."
                />

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={downloadBrief}
                    className="rounded-xl border border-[#DCE2F1] bg-[#F3F5FC] px-6 py-4 text-sm font-bold text-[#3159CF] transition hover:bg-[#E8EDFC]"
                  >
                    ↓ Download project brief (.txt)
                  </button>
                  <button
                    onClick={downloadPDF}
                    className="rounded-xl bg-[#254BBE] px-6 py-4 text-sm font-bold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#1E3FAD]"
                  >
                    ↓ Export professional PDF
                  </button>
                </div>
                <p className="mt-3 text-center text-xs text-[#9298A4]">
                  Both downloads include your edited summary and analysis.
                </p>
              </div>
            </section>

            {/* Confirmed requirements */}
            <section>
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#659879]">
                    01 / Confirmed scope
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight">
                    What the client requested
                  </h3>
                </div>
                <span className="text-sm font-bold text-[#659879]">
                  {confirmedRequirements.length} items
                </span>
              </div>

              {confirmedRequirements.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6 text-sm leading-7 text-[#788092]">
                  No supported requirements were detected by this basic
                  checker. This does not mean the client has no requirements.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {confirmedRequirements.map((requirement, index) => (
                    <article
                      key={`${requirement}-${index}`}
                      className="flex items-start gap-4 rounded-2xl border border-[#DCE9DF] bg-[#F0F6F0] p-5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DCEBDD] text-sm font-black text-[#426F56]">
                        ✓
                      </span>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#659879]">
                          CONFIRMED REQUIREMENT
                        </p>
                        <p className="mt-2 font-semibold leading-6 text-[#345642]">
                          {requirement}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Deliverables */}
            <section className="overflow-hidden rounded-3xl border border-[#E5E1D8] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEECE6] px-7 py-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3159CF]">
                    02 / Execution
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold">
                    Deliverables checklist
                  </h3>
                </div>
                <div className="rounded-xl bg-[#F1F4FC] px-4 py-3 text-sm font-bold text-[#3159CF]">
                  {completedDeliverables.length} / {deliverables.length} done
                </div>
              </div>

              <div className="p-7">
                {deliverables.length === 0 ? (
                  <p className="text-sm leading-7 text-[#788092]">
                    No deliverables could be generated from the detected
                    requirements.
                  </p>
                ) : (
                  <>
                    <div className="mb-3 flex items-center justify-between text-xs font-bold text-[#7B8393]">
                      <span>PROJECT PROGRESS</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="mb-6 h-2.5 overflow-hidden rounded-full bg-[#ECEEF3]">
                      <div
                        className="h-full rounded-full bg-[#3159CF] transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="divide-y divide-[#EEECE6]">
                      {deliverables.map((item, index) => (
                        <label
                          key={`${item}-${index}`}
                          className="flex cursor-pointer items-center gap-4 py-5 first:pt-0 last:pb-0"
                        >
                          <input
                            type="checkbox"
                            checked={completedDeliverables.includes(item)}
                            onChange={() => toggleDeliverable(item)}
                            className="h-5 w-5 shrink-0 accent-[#3159CF]"
                          />
                          <span
                            className={`text-sm font-medium ${
                              completedDeliverables.includes(item)
                                ? "text-[#9AA0AA] line-through"
                                : "text-[#354056]"
                            }`}
                          >
                            {item}
                          </span>
                          <span className="ml-auto text-xs font-semibold text-[#9AA0AA]">
                            {completedDeliverables.includes(item)
                              ? "Completed"
                              : "Pending"}
                          </span>
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Analysis findings */}
            <section>
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B27A27]">
                  03 / Ambiguity spotlight
                </p>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight">
                  What needs clarification
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#788092]">
                  These words and missing decisions should be checked with the
                  client before finalizing the project scope.
                </p>
              </div>

              {findings.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6 text-sm leading-7 text-[#788092]">
                  No matching vague words or missing deadline/budget details
                  were detected by this basic checker. This does not mean
                  every requirement is clear.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {findings.map((finding, index) => (
                    <article
                      key={`${finding.category}-${finding.text}-${index}`}
                      className="rounded-2xl border border-[#EDDFBF] bg-[#FFFAEF] p-6"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full bg-[#F6EACD] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#98691F]">
                          {finding.category}
                        </span>
                        <span className="text-xs font-bold text-[#B27A27]">
                          !
                        </span>
                      </div>

                      <h4 className="mt-5 text-xl font-extrabold capitalize text-[#493B27]">
                        {finding.text}
                      </h4>
                      <p className="mt-3 text-sm leading-7 text-[#786B55]">
                        {finding.explanation}
                      </p>

                      <div className="mt-5 rounded-xl border border-[#F0E4CB] bg-white/80 p-4">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#A77A32]">
                          Original client wording
                        </p>
                        <p className="mt-2 text-sm italic leading-6 text-[#62543F]">
                          "{finding.evidence}"
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Questions */}
            <section>
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3159CF]">
                  04 / Client conversation
                </p>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight">
                  Questions to ask
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#788092]">
                  Prioritized questions to help resolve the biggest project
                  uncertainties first.
                </p>
              </div>

              {questions.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6 text-sm leading-7 text-[#788092]">
                  No additional questions were generated by this basic checker.
                </div>
              ) : (
                <div className="space-y-3">
                  {questions.map((question, index) => (
                    <article
                      key={`${question.question}-${index}`}
                      className="flex flex-col gap-4 rounded-2xl border border-[#E5E1D8] bg-white p-6 sm:flex-row"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F2F9] font-black text-[#3159CF]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                              question.impact === "High"
                                ? "bg-[#FBEBD7] text-[#A45D1C]"
                                : "bg-[#EAF0FF] text-[#3159CF]"
                            }`}
                          >
                            {question.impact} impact
                          </span>
                        </div>
                        <h4 className="mt-3 text-base font-bold leading-7 text-[#29334A]">
                          {question.question}
                        </h4>
                        <p className="mt-2 text-sm leading-6 text-[#788092]">
                          {question.reason}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Review note */}
            <div className="rounded-2xl border border-[#E3E1D9] bg-[#F0EEE7] p-6">
              <div className="flex gap-4">
                <span className="text-xl">ⓘ</span>
                <div>
                  <p className="font-bold text-[#3E4657]">
                    A note about your analysis
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[#737B8B]">
                    BriefReady currently uses a basic rule-based checker.
                    It identifies selected phrases and patterns, not every
                    possible project requirement. A detected item is a
                    suggestion to review, not proof of the client's full
                    intention. Always verify the brief with the client.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-20 border-t border-[#E5E1D8] pt-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-lg font-black tracking-tight">
                BriefReady<span className="text-[#3159CF]">.</span>
              </p>
              <p className="mt-1 text-xs text-[#9298A4]">
                Clearer projects start with clearer questions.
              </p>
            </div>
            <p className="text-xs text-[#9298A4]">
              Project clarity studio · Built for better collaboration
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}

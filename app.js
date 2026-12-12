import {
  analyze,
  answerFromDocument,
  buildMarkdownReport,
  buildPlainSummary,
  checklistFrom,
  detectLanguage,
  evaluateModel,
  modelInfo,
} from "./model.js";

const $ = id => document.getElementById(id);

const SAMPLE_NOTICES = Object.freeze({
  en: Object.freeze({
    title: "Sample housing notice (fictional)",
    pages: Object.freeze([
      Object.freeze({
        page: 1,
        text: "SAMPLE ONLY — FICTIONAL HOUSING NOTICE. Rent is 850 dollars per month and the security deposit is 1200 dollars. The first rent payment is due on December 15, 2026. You must provide proof of residence and sign the inventory form before collecting the keys.",
      }),
      Object.freeze({
        page: 2,
        text: "If payment is late, a fee of 25 dollars per day may apply. The landlord may enter at any time without notice. Contact the housing office if you have questions. This sample is fictional and is not legal advice.",
      }),
    ]),
    questions: [
      "When is rent due?",
      "How much is the deposit?",
      "What color is the landlord's car?",
    ],
  }),
  ko: Object.freeze({
    title: "가상 주거 안내문 예시 (Synthetic Korean Sample)",
    pages: Object.freeze([
      Object.freeze({
        page: 1,
        text: "가상 예시 전용 — 지역 청년 주거 안내문입니다. 월 임대료는 85만 원이고 보증금은 120만 원입니다. 첫 월세 납부 기한은 2026년 12월 15일까지입니다. 입주 전 거주 증명서를 제출해야 합니다.",
      }),
      Object.freeze({
        page: 2,
        text: "기한을 넘긴 납부에는 하루 2만 원의 연체료가 부과될 수 있습니다. 별도 해지 통보가 없으면 계약이 자동 연장됩니다. 임대인은 사전 통지 없이 언제든 집에 들어올 수 있습니다. 궁금한 점은 담당 부서에 문의하십시오.",
      }),
    ]),
    questions: [
      "월 임대료는 얼마인가요?",
      "납부 기한은 언제인가요?",
      "임대인의 자동차 색깔은 무엇인가요?",
    ],
  }),
});

const LABEL = {
  deadline: "Date / deadline",
  amount: "Money",
  obligation: "What you must do",
  consequence: "What may happen",
  risk: "Review carefully",
  general: "Other",
};

const FILTER_OPTIONS = [
  ["all", "All key facts"],
  ["deadline", "Deadlines"],
  ["amount", "Money"],
  ["obligation", "Duties"],
  ["consequence", "Consequences"],
  ["risk", "Risks"],
  ["review", "Needs review"],
];

const loadedScripts = new Map();

let clauses = [];
let sourceText = "";
let documentName = "";
let extractionPages = [];
let activeFilter = "all";
let cachedEvaluation = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function say(message, kind = "info") {
  const el = $("status");
  el.className = `notice ${kind}`;
  el.textContent = message;
}

function addScript(url, isReady) {
  if (isReady && isReady()) return Promise.resolve();
  if (loadedScripts.has(url)) return loadedScripts.get(url);

  const promise = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find(s => s.src === url);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load the free document-reading library.")), { once: true });
      if (isReady && isReady()) resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = url;
    s.onload = () => resolve();
    s.onerror = () => {
      loadedScripts.delete(url);
      reject(new Error("Could not load the free document-reading library."));
    };
    document.head.append(s);
  });

  loadedScripts.set(url, promise);
  return promise;
}

async function readPdf(file) {
  await addScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", () => Boolean(window.pdfjsLib));
  if (!window.pdfjsLib) throw new Error("PDF reader did not load. You can paste the document text instead.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    pages.push({ page: n, text: content.items.map(x => x.str).join(" ") });
  }
  return pages;
}

async function readImage(file) {
  await addScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js", () => Boolean(window.Tesseract));
  if (!window.Tesseract) throw new Error("Photo reader did not load. You can paste the document text instead.");
  const worker = await window.Tesseract.createWorker("eng+kor", 1, {
    logger: m => {
      if (m.status === "recognizing text") say(`Reading photo… ${Math.round((m.progress || 0) * 100)}%`);
    },
  });
  try {
    const result = await worker.recognize(file);
    return [{ page: 1, text: result.data.text || "" }];
  } finally {
    await worker.terminate();
  }
}

async function loadFile(file) {
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) throw new Error("For privacy and speed, choose a file under 15 MB.");
  documentName = file.name;
  const ext = file.name.split(".").pop().toLowerCase();
  if (["txt", "md", "text"].includes(ext)) extractionPages = [{ page: 1, text: await file.text() }];
  else if (ext === "pdf") extractionPages = await readPdf(file);
  else if (file.type.startsWith("image/")) extractionPages = await readImage(file);
  else throw new Error("Choose a PDF, image, or text file.");
  sourceText = extractionPages.map(p => p.text).join("\n");
  $("docText").value = sourceText;
  say(`Loaded ${file.name} (${extractionPages.length} page(s)). The document was processed in this browser; it was not uploaded.`, "success");
}

function pageForQuote(q) {
  const found = extractionPages.find(p => p.text.includes(q));
  return found ? `Page ${found.page}` : "";
}

function currentChecklistState() {
  return [...document.querySelectorAll("#checklist input")].map((el, i) => ({
    text: $("checklist").children[i]?.dataset?.task || $("checklist").children[i]?.innerText || "",
    completed: el.checked,
  }));
}

function updateChecklistProgress() {
  const inputs = [...document.querySelectorAll("#checklist input")];
  const el = $("checklistProgress");
  if (!inputs.length) {
    el.textContent = "";
    return;
  }
  const done = inputs.filter(x => x.checked).length;
  el.textContent = `${done} of ${inputs.length} checked`;
}

function renderClauseCards() {
  const allFacts = clauses.filter(c => c.label !== "general" && c.confidence >= 0.19);
  const filtered = allFacts.filter(c => {
    if (activeFilter === "all") return true;
    if (activeFilter === "review") return c.needsReview;
    return c.label === activeFilter || c.secondaryLabel === activeFilter;
  });

  if (!filtered.length) {
    $("clauseList").innerHTML = allFacts.length
      ? `<p class="muted">No clauses match the current filter. Select <strong>All key facts</strong> to view all ${allFacts.length} item(s).</p>`
      : `<p class="muted">The model couldn't classify clear key facts. Review the document yourself.</p>`;
    return;
  }

  $("clauseList").innerHTML = filtered
    .map(c => {
      const pageLabel = pageForQuote(c.quote);
      const secondaryBadge = c.secondaryLabel ? `<span class="tag secondary">+ ${escapeHtml(LABEL[c.secondaryLabel] || c.secondaryLabel)}</span>` : "";
      const pageBadge = pageLabel ? `<span class="tag page">${escapeHtml(pageLabel)}</span>` : "";
      const spanBadges = [
        ...(c.spans?.dates || []).map(d => `<span class="tag span">Date: ${escapeHtml(d)}</span>`),
        ...(c.spans?.amounts || []).map(a => `<span class="tag span">Amount: ${escapeHtml(a)}</span>`),
      ].join("");
      const signals = c.reasons?.length
        ? `<div class="signals">Model signals: ${escapeHtml(c.reasons.join(", "))}</div>`
        : "";

      return `<article class="fact ${c.label === "risk" ? "risk" : ""}">
        <div class="row">
          <div class="tags">
            <span class="tag ${c.label === "risk" ? "risk-tag" : ""}">${escapeHtml(LABEL[c.label] || c.label)}</span>
            ${secondaryBadge}
            ${pageBadge}
          </div>
          <span class="confidence">model confidence ${Math.round(c.confidence * 100)}%${c.needsReview ? " · check this" : ""}</span>
        </div>
        ${spanBadges ? `<div class="tags" style="margin-top:8px">${spanBadges}</div>` : ""}
        <p>${escapeHtml(c.quote)}</p>
        <small>Source: ${escapeHtml(c.quote)}</small>
        ${signals}
      </article>`;
    })
    .join("");
}

function renderFilters() {
  const allFacts = clauses.filter(c => c.label !== "general" && c.confidence >= 0.19);
  $("categoryFilters").innerHTML = FILTER_OPTIONS.map(([key, label]) => {
    const count =
      key === "all"
        ? allFacts.length
        : key === "review"
          ? allFacts.filter(c => c.needsReview).length
          : allFacts.filter(c => c.label === key || c.secondaryLabel === key).length;
    return `<button type="button" class="btn chip ${activeFilter === key ? "active" : ""}" data-filter="${key}">${escapeHtml(label)} (${count})</button>`;
  }).join("");

  for (const btn of document.querySelectorAll("#categoryFilters button")) {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter || "all";
      renderFilters();
      renderClauseCards();
    });
  }
}

function renderQuickQuestions() {
  const lang = detectLanguage(sourceText);
  const suggestions = lang === "ko" ? SAMPLE_NOTICES.ko.questions : SAMPLE_NOTICES.en.questions;
  $("quickQuestions").innerHTML = suggestions
    .map(q => `<button type="button" class="btn chip" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
    .join("");
  for (const btn of document.querySelectorAll("#quickQuestions button")) {
    btn.addEventListener("click", () => {
      $("question").value = btn.dataset.q || "";
      $("questionForm").requestSubmit();
    });
  }
}

function renderAnalysis() {
  clauses = analyze(sourceText);
  if (!clauses.length) {
    say("No readable sentences found. Paste text or try a clearer scan.", "warn");
    return;
  }

  activeFilter = "all";
  const facts = clauses.filter(c => c.label !== "general" && c.confidence >= 0.19);
  const risks = clauses.filter(c => c.label === "risk" && c.confidence >= 0.22);
  const reviewCount = facts.filter(c => c.needsReview).length;
  const todo = checklistFrom(clauses);

  $("docTitle").textContent = documentName || "Pasted document";
  $("modelBadge").textContent = `${modelInfo.name} · ${modelInfo.trainingExamples} synthetic examples · ${modelInfo.vocabSize} features`;
  $("metricsBar").innerHTML = `
    <div class="metric"><strong>${clauses.length}</strong><span>Sentences</span></div>
    <div class="metric"><strong>${facts.length}</strong><span>Key facts</span></div>
    <div class="metric"><strong>${risks.length}</strong><span>Risk alerts</span></div>
    <div class="metric"><strong>${reviewCount}</strong><span>Check carefully</span></div>
  `;

  $("summaryText").textContent = buildPlainSummary(clauses, "auto", sourceText).text;
  renderFilters();
  renderClauseCards();

  $("riskList").innerHTML = risks.length
    ? risks
        .map(c => {
          const pageLabel = pageForQuote(c.quote);
          return `<article class="fact risk">
            <div class="row">
              <div class="tags">
                <span class="tag risk-tag">Review carefully</span>
                ${pageLabel ? `<span class="tag page">${escapeHtml(pageLabel)}</span>` : ""}
              </div>
              <span class="confidence">${Math.round(c.confidence * 100)}%</span>
            </div>
            <p>${escapeHtml(c.quote)}</p>
            <small>Flagged by local text classification${c.reasons?.length ? ` (${escapeHtml(c.reasons.join(", "))})` : ""}. This is not a legal conclusion.</small>
          </article>`;
        })
        .join("")
    : `<p class="muted">No risk-pattern clause was detected. This does not mean the document is safe.</p>`;

  $("checklist").innerHTML = todo.length
    ? todo
        .map(x => {
          const pageLabel = pageForQuote(x.sourceQuote);
          return `<label class="todo" data-task="${escapeHtml(x.task)}">
            <input type="checkbox">
            <span>${escapeHtml(x.task)}<small>Quoted from the document${pageLabel ? ` · ${escapeHtml(pageLabel)}` : ""}</small></span>
          </label>`;
        })
        .join("")
    : `<p class="muted">No action items were confidently identified. Read all pages.</p>`;

  for (const input of document.querySelectorAll("#checklist input")) {
    input.addEventListener("change", updateChecklistProgress);
  }
  updateChecklistProgress();
  renderQuickQuestions();

  $("results").hidden = false;
  $("emptyHint").hidden = true;
  $("questionAnswer").innerHTML = "";
  say(`Analyzed ${clauses.length} sentence(s) locally. ${facts.length} were classified as key facts; verify each quote against the source.`, "success");
}

async function translate(text, from, to) {
  if (from === to) return text;
  const params = new URLSearchParams({ q: text.slice(0, 450), langpair: `${from}|${to}` });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);
  if (!response.ok) throw new Error("Free translation service is unavailable.");
  const payload = await response.json();
  if (Number(payload.responseStatus) !== 200 || !payload.responseData?.translatedText) {
    throw new Error("The free translation service returned no translation.");
  }
  return payload.responseData.translatedText;
}

function loadBuiltInSample(key) {
  const sample = SAMPLE_NOTICES[key];
  if (!sample) return;
  documentName = sample.title;
  extractionPages = sample.pages.map(p => ({ page: p.page, text: p.text }));
  sourceText = extractionPages.map(p => p.text).join("\n");
  $("docText").value = sourceText;
  $("emptyHint").hidden = true;
  $("results").hidden = false;
  say(`Loaded ${sample.title}. No real personal document is needed for testing.`, "success");
  renderAnalysis();
}

function downloadBlob(filename, content, mimeType) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: mimeType }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

$("summaryButton").addEventListener("click", async () => {
  const base = buildPlainSummary(clauses, $("summaryLanguage").value, sourceText);
  const from = base.sourceLang;
  if (base.target !== from && !$("allowTranslation").checked) {
    $("summaryText").textContent = `${base.text}\n\nCross-language translation is off. To translate selected excerpts, opt in above; the text will be sent to the free MyMemory service.`;
    return;
  }
  try {
    const result = base.target === from ? base.text : await translate(base.text, from, base.target);
    $("summaryText").textContent = result;
  } catch (err) {
    $("summaryText").textContent = `${base.text}\n\nTranslation unavailable: ${err.message}`;
  }
});

$("copySummaryButton").addEventListener("click", async () => {
  const text = $("summaryText").textContent.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    say("Plain-language summary copied to clipboard.", "success");
  } catch {
    say("Clipboard access is restricted here; you can download the Markdown report instead.", "warn");
  }
});

$("fileInput").addEventListener("change", async e => {
  try {
    await loadFile(e.target.files?.[0]);
  } catch (err) {
    say(err.message, "warn");
  }
});

$("analyzeButton").addEventListener("click", () => {
  const typed = $("docText").value.trim();
  if (!typed) {
    say("Choose a file or paste document text first.", "warn");
    return;
  }
  if (typed !== sourceText) {
    // User edited or pasted text directly; clear stale page mappings from prior files.
    sourceText = typed;
    if (!documentName) documentName = "Pasted document";
    extractionPages = [{ page: 1, text: sourceText }];
  }
  renderAnalysis();
});

$("questionButton").addEventListener("click", async () => {
  let question = $("question").value;
  const sourceLang = detectLanguage(sourceText);
  const target = $("summaryLanguage").value === "auto" ? sourceLang : $("summaryLanguage").value;
  if (target !== sourceLang && $("allowTranslation").checked) {
    try {
      question = await translate(question, target, sourceLang);
    } catch (err) {
      $("questionAnswer").innerHTML = `<p>Could not translate the question. ${escapeHtml(err.message)}</p>`;
      return;
    }
  }
  const result = answerFromDocument(question, clauses);
  $("questionAnswer").innerHTML = result.found
    ? `<p>${escapeHtml(result.text)}</p>${result.matches
        .map(m => {
          const pageLabel = pageForQuote(m.quote) || "Page reference unavailable";
          const matchedInfo = m.matchedTerms?.length ? ` · Matched: ${m.matchedTerms.join(", ")}` : "";
          return `<blockquote>${escapeHtml(m.quote)}<small>${escapeHtml(pageLabel)}${escapeHtml(matchedInfo)}</small></blockquote>`;
        })
        .join("")}`
    : `<p>${escapeHtml(result.text)}</p>`;
});

$("sampleButton").addEventListener("click", () => loadBuiltInSample("en"));
$("sampleKoButton").addEventListener("click", () => loadBuiltInSample("ko"));

$("clearButton").addEventListener("click", () => {
  sourceText = "";
  documentName = "";
  extractionPages = [];
  clauses = [];
  activeFilter = "all";
  $("fileInput").value = "";
  $("docText").value = "";
  $("question").value = "";
  $("results").hidden = true;
  $("questionAnswer").innerHTML = "";
  $("emptyHint").hidden = false;
  $("summaryText").textContent = "";
  say("Document text cleared from this page.", "success");
});

$("downloadButton").addEventListener("click", () => {
  const summary = {
    file: documentName,
    model: modelInfo,
    clauses,
    checklist: currentChecklistState(),
    savedAt: new Date().toISOString(),
  };
  downloadBlob("plaindoc-local-summary.json", JSON.stringify(summary, null, 2), "application/json");
});

$("downloadMdButton").addEventListener("click", () => {
  const markdown = buildMarkdownReport({
    documentName: documentName || "Pasted document",
    clauses,
    checklist: currentChecklistState(),
    pages: extractionPages,
  });
  downloadBlob("plaindoc-local-summary.md", markdown, "text/markdown;charset=utf-8");
});

$("questionForm").addEventListener("submit", e => {
  e.preventDefault();
  $("questionButton").click();
});

$("modelEvalDetails").addEventListener("toggle", () => {
  if (!$("modelEvalDetails").open) return;
  if (!cachedEvaluation) cachedEvaluation = evaluateModel();
  const rows = Object.entries(cachedEvaluation.perCategory)
    .map(
      ([cat, m]) =>
        `<tr><td>${escapeHtml(cat)}</td><td>${m.support}</td><td>${Math.round(m.precision * 100)}%</td><td>${Math.round(m.recall * 100)}%</td><td>${Math.round(m.f1 * 100)}%</td></tr>`
    )
    .join("");
  $("modelEvalBody").innerHTML = `
    <p style="margin:6px 0"><strong>${escapeHtml(modelInfo.name)}</strong><br>
    Leave-one-out CV on ${cachedEvaluation.total} synthetic EN/KO examples: <strong>${cachedEvaluation.correct}/${cachedEvaluation.total} (${(cachedEvaluation.accuracy * 100).toFixed(1)}%)</strong>. Features: ${modelInfo.vocabSize}. Documents leave device: <strong>false</strong>.</p>
    <table class="eval-table">
      <thead><tr><th>Category</th><th>Examples</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
});

// Populate collapsible fictional sample preview without mutating live extractionPages.
$("sampleText").textContent = SAMPLE_NOTICES.en.pages.map(p => `Page ${p.page}: ${p.text}`).join(" ");

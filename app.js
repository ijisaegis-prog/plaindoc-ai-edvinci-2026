import { analyze, answerFromDocument, checklistFrom, modelInfo } from "./model.js";

const $ = id => document.getElementById(id);
let clauses = [];
let sourceText = "";
let documentName = "";
let extractionPages = [];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function say(message, kind = "info") { const el = $("status"); el.className = `notice ${kind}`; el.textContent = message; }
function addScript(url) {
  return new Promise((resolve, reject) => {
    const existing = [...document.scripts].find(s => s.src === url);
    if (existing) { existing.addEventListener("load", resolve, { once: true }); if (window.pdfjsLib || window.Tesseract) resolve(); return; }
    const s = document.createElement("script"); s.src = url; s.onload = resolve; s.onerror = () => reject(new Error("Could not load the free document-reading library.")); document.head.append(s);
  });
}

async function readPdf(file) {
  await addScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  if (!window.pdfjsLib) throw new Error("PDF reader did not load. You can paste the document text instead.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n); const content = await page.getTextContent();
    pages.push({ page: n, text: content.items.map(x => x.str).join(" ") });
  }
  return pages;
}

async function readImage(file) {
  await addScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
  if (!window.Tesseract) throw new Error("Photo reader did not load. You can paste the document text instead.");
  const worker = await window.Tesseract.createWorker("eng+kor", 1, { logger: m => { if (m.status === "recognizing text") say(`Reading photo… ${Math.round((m.progress || 0) * 100)}%`); } });
  try { const result = await worker.recognize(file); return [{ page: 1, text: result.data.text || "" }]; }
  finally { await worker.terminate(); }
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

const LABEL = { deadline: "Date / deadline", amount: "Money", obligation: "What you must do", consequence: "What may happen", risk: "Review carefully", general: "Other" };
function renderAnalysis() {
  clauses = analyze(sourceText);
  if (!clauses.length) { say("No readable sentences found. Paste text or try a clearer scan.", "warn"); return; }
  const facts = clauses.filter(c => c.label !== "general" && c.confidence >= 0.19);
  $("docTitle").textContent = documentName || "Pasted document";
  $("modelBadge").textContent = `${modelInfo.name} · ${modelInfo.trainingExamples} synthetic examples`;
  $("summaryText").textContent = baseSummary("auto").text;
  $("clauseList").innerHTML = facts.length ? facts.map(c => `<article class="fact ${c.label === "risk" ? "risk" : ""}"><div class="row"><span class="tag">${LABEL[c.label]}</span><span class="confidence">model confidence ${Math.round(c.confidence * 100)}%${c.needsReview ? " · check this" : ""}</span></div><p>${escapeHtml(c.quote)}</p><small>Source: ${escapeHtml(c.quote)}</small></article>`).join("") : `<p class="muted">The model couldn't classify clear key facts. Review the document yourself.</p>`;
  const risks = clauses.filter(c => c.label === "risk" && c.confidence >= 0.22);
  $("riskList").innerHTML = risks.length ? risks.map(c => `<article class="fact risk"><span class="tag">Review carefully</span><p>${escapeHtml(c.quote)}</p><small>Flagged by local text classification. This is not a legal conclusion.</small></article>`).join("") : `<p class="muted">No risk-pattern clause was detected. This does not mean the document is safe.</p>`;
  const todo = checklistFrom(clauses);
  $("checklist").innerHTML = todo.length ? todo.map(x => `<label class="todo"><input type="checkbox"><span>${escapeHtml(x.task)}<small>Quoted from the document</small></span></label>`).join("") : `<p class="muted">No action items were confidently identified. Read all pages.</p>`;
  $("results").hidden = false;
  $("emptyHint").hidden = true;
  $("questionAnswer").innerHTML = "";
  say(`Analyzed ${clauses.length} sentence(s) locally. ${facts.length} were classified as key facts; verify each quote against the source.`, "success");
}

function pageForQuote(q) {
  const found = extractionPages.find(p => p.text.includes(q));
  return found ? `Page ${found.page}` : "Page reference unavailable";
}

function sourceLanguage() {
  const hangul = (sourceText.match(/[\uac00-\ud7a3]/g) || []).length;
  const letters = (sourceText.match(/[\p{L}]/gu) || []).length;
  return letters && hangul / letters > 0.15 ? "ko" : "en";
}
function soften(text, lang) {
  const rules = lang === "ko"
    ? [[/제출해야 합니다/g, "제출해야 해요"], [/납부하십시오/g, "납부해 주세요"], [/될 수 있습니다/g, "될 수 있어요"], [/부과됩니다/g, "부과될 수 있어요"], [/제출하십시오/g, "제출해 주세요"]]
    : [[/\bmust provide\b/gi, "need to provide"], [/\bmust submit\b/gi, "need to send"], [/\bis due\b/gi, "needs to be paid by"], [/\bmay result in\b/gi, "could lead to"], [/\bwill not be considered\b/gi, "may be rejected"]];
  return rules.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
}
async function translate(text, from, to) {
  if (from === to) return text;
  const params = new URLSearchParams({ q: text.slice(0, 450), langpair: `${from}|${to}` });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);
  if (!response.ok) throw new Error("Free translation service is unavailable.");
  const payload = await response.json();
  if (Number(payload.responseStatus) !== 200 || !payload.responseData?.translatedText) throw new Error("The free translation service returned no translation.");
  return payload.responseData.translatedText;
}
function baseSummary(lang) {
  const target = lang === "auto" ? sourceLanguage() : lang;
  const facts = clauses.filter(c => ["deadline", "amount", "obligation", "consequence"].includes(c.label) && c.confidence >= 0.19);
  if (!facts.length) return { target, text: target === "ko" ? "문서에서 핵심 항목을 안정적으로 찾지 못했습니다. 원문을 확인해 주세요." : "I could not reliably identify key details. Please review the source document." };
  const labels = target === "ko"
    ? { deadline: "기한", amount: "금액", obligation: "해야 할 일", consequence: "놓치면 생길 수 있는 일" }
    : { deadline: "Date or deadline", amount: "Money", obligation: "What you need to do", consequence: "What could happen" };
  return { target, text: facts.map(c => `${labels[c.label]}: ${soften(c.quote, target)}`).join("\n") };
}

$("summaryButton").addEventListener("click", async () => {
  const base = baseSummary($("summaryLanguage").value);
  const from = sourceLanguage();
  if (base.target !== from && !$("allowTranslation").checked) {
    $("summaryText").textContent = `${base.text}\n\nCross-language translation is off. To translate selected excerpts, opt in below; the text will be sent to the free MyMemory service.`;
    return;
  }
  try {
    const result = base.target === from ? base.text : await translate(base.text, from, base.target);
    $("summaryText").textContent = result;
  } catch (err) { $("summaryText").textContent = `${base.text}\n\nTranslation unavailable: ${err.message}`; }
});

$("fileInput").addEventListener("change", async e => { try { await loadFile(e.target.files?.[0]); } catch (err) { say(err.message, "warn"); } });
$("analyzeButton").addEventListener("click", () => { sourceText = $("docText").value.trim(); if (!sourceText) { say("Choose a file or paste document text first.", "warn"); return; } renderAnalysis(); });
$("questionButton").addEventListener("click", async () => {
  let question = $("question").value;
  const target = $("summaryLanguage").value === "auto" ? sourceLanguage() : $("summaryLanguage").value;
  const sourceLang = sourceLanguage();
  if (target !== sourceLang && $("allowTranslation").checked) {
    try { question = await translate(question, target, sourceLang); }
    catch (err) { $("questionAnswer").innerHTML = `<p>Could not translate the question. ${escapeHtml(err.message)}</p>`; return; }
  }
  const result = answerFromDocument(question, clauses);
  $("questionAnswer").innerHTML = result.found ? `<p>${escapeHtml(result.text)}</p>${result.quotes.map(q => `<blockquote>${escapeHtml(q)}<small>${escapeHtml(pageForQuote(q))}</small></blockquote>`).join("")}` : `<p>${escapeHtml(result.text)}</p>`;
});
$("sampleButton").addEventListener("click", () => {
  documentName = "Sample housing notice (fictional)";
  sourceText = extractionPages.map(p => p.text).join("\n");
  $("docText").value = sourceText;
  $("emptyHint").hidden = true;
  $("results").hidden = false;
  say("Loaded the fictional sample. No real personal document is needed for the demo.", "success");
  renderAnalysis();
});
$("clearButton").addEventListener("click", () => {
  sourceText = ""; documentName = ""; extractionPages = []; clauses = [];
  $("fileInput").value = ""; $("docText").value = ""; $("question").value = ""; $("results").hidden = true; $("questionAnswer").innerHTML = "";
  $("emptyHint").hidden = false; $("summaryText").textContent = "";
  say("Document text cleared from this page.", "success");
});
$("downloadButton").addEventListener("click", () => {
  const summary = { file: documentName, model: modelInfo, clauses, checklist: [...document.querySelectorAll("#checklist input")].map((el, i) => ({ text: $("checklist").children[i]?.innerText, completed: el.checked })), savedAt: new Date().toISOString() };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(summary, null, 2)], { type: "application/json" })); a.download = "plaindoc-local-summary.json"; a.click(); URL.revokeObjectURL(a.href);
});
$("questionForm").addEventListener("submit", e => { e.preventDefault(); $("questionButton").click(); });

// The fictional sample has two pages and deliberately includes dates, money, actions and a one-sided clause.
extractionPages = [
  { page: 1, text: "SAMPLE ONLY — FICTIONAL HOUSING NOTICE. Rent is 850 dollars per month and the security deposit is 1200 dollars. The first rent payment is due on December 15, 2026. You must provide proof of residence and sign the inventory form before collecting the keys." },
  { page: 2, text: "If payment is late, a fee of 25 dollars per day may apply. The landlord may enter at any time without notice. Contact the housing office if you have questions. This sample is fictional and is not legal advice." },
];
$("sampleText").textContent = extractionPages.map(p => `Page ${p.page}: ${p.text}`).join(" ");


import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  answerFromDocument,
  buildMarkdownReport,
  buildPlainSummary,
  checklistFrom,
  classify,
  detectLanguage,
  evaluateModel,
  extractSpans,
  modelInfo,
  normalizeToken,
} from "../model.js";

test("local classifier identifies English and Korean clause types including inflections", () => {
  assert.equal(classify("The application deadline is December 15, 2026").label, "deadline");
  assert.equal(classify("월 임대료가 85만 원이고 보증금을 120만 원 납부합니다").label, "amount");
  assert.equal(classify("You must provide proof of residence before moving in").label, "obligation");
  assert.equal(classify("입주 전 거주 증명서와 여권 사본을 제출해야 합니다").label, "obligation");
  const compound = classify("If payment is late, a fee of 25 dollars per day may apply.");
  assert.ok(
    new Set([compound.label, compound.secondaryLabel]).has("consequence") ||
      new Set([compound.label, compound.secondaryLabel]).has("amount"),
    `Compound late-fee clause should flag amount/consequence, got ${compound.label} / ${compound.secondaryLabel}`
  );
  assert.equal(classify("Failure to pay may result in service suspension").label, "consequence");
  assert.equal(classify("The landlord may enter at any time without notice").label, "risk");
  assert.equal(classify("임대인은 사전 통지 없이 언제든 집에 들어올 수 있습니다").label, "risk");
  assert.equal(classify("The office is open Monday through Friday for general inquiries").label, "general");
});

test("Korean particle stripping and English suffix normalization align inflected words", () => {
  assert.equal(normalizeToken("임대료가"), normalizeToken("임대료는"));
  assert.equal(normalizeToken("보증금을"), normalizeToken("보증금은"));
  assert.equal(normalizeToken("deadlines"), normalizeToken("deadline"));
  assert.equal(detectLanguage("월 임대료는 85만 원입니다."), "ko");
  assert.equal(detectLanguage("Rent is 850 dollars per month."), "en");
});

test("classifications provide transparent model signals and verbatim date/amount spans", () => {
  const quote = "The first rent payment of $850 is due on December 15, 2026.";
  const res = classify(quote);
  assert.ok(res.reasons.length >= 1);
  assert.deepEqual(res.spans.dates, ["December 15, 2026"]);
  assert.deepEqual(res.spans.amounts, ["$850"]);
  for (const span of [...res.spans.dates, ...res.spans.amounts]) {
    assert.ok(quote.includes(span), `Span must be verbatim substring: ${span}`);
  }

  const koQuote = "첫 월세 85만 원 납부 기한은 2026년 12월 15일입니다.";
  const koSpans = extractSpans(koQuote);
  assert.ok(koSpans.dates.some(d => d.includes("2026년 12월 15일")));
  assert.ok(koSpans.amounts.some(a => a.includes("85만 원")));
  for (const span of [...koSpans.dates, ...koSpans.amounts]) {
    assert.ok(koQuote.includes(span), `Korean span must be verbatim substring: ${span}`);
  }
});

test("document answers quote their source in EN, KO, and cross-lingually while refusing absent facts", () => {
  const enRows = analyze(
    "Rent is 850 dollars per month and the security deposit is 1200 dollars. The first rent payment is due on December 15, 2026. The landlord may enter at any time without notice."
  );
  const enAns = answerFromDocument("What is the rent?", enRows);
  assert.equal(enAns.found, true);
  assert.ok(enAns.quotes.some(q => q.includes("850 dollars")));
  assert.ok(enAns.matches[0].matchedTerms.length >= 1);

  // Cross-lingual lookup without external translation APIs
  const koOnEn = answerFromDocument("보증금은 얼마인가요?", enRows);
  assert.equal(koOnEn.found, true);
  assert.ok(koOnEn.quotes.some(q => q.includes("1200 dollars")));

  // Refusals on unsupported facts (including single-word-overlap traps)
  assert.equal(answerFromDocument("What is the color of the roof?", enRows).found, false);
  assert.equal(answerFromDocument("What color is the landlord's car?", enRows).found, false);
  assert.equal(answerFromDocument("임대인의 자동차 색깔은 무엇인가요?", enRows).found, false);

  const koRows = analyze(
    "월 임대료는 85만 원이고 보증금은 120만 원입니다. 첫 월세 납부 기한은 2026년 12월 15일까지입니다."
  );
  const koAns = answerFromDocument("임대료가 얼마인가요?", koRows);
  assert.equal(koAns.found, true);
  assert.ok(koAns.quotes.some(q => q.includes("85만 원")));
  assert.equal(answerFromDocument("주차장 비밀번호가 무엇인가요?", koRows).found, false);
});

test("checklist is limited to dated or action-related clauses", () => {
  const rows = analyze(
    "The office is open Monday through Friday. You must submit proof of residence. Late applications will not be considered."
  );
  const todo = checklistFrom(rows);
  assert.ok(todo.length >= 2);
  assert.ok(todo.every(x => !x.checked && x.sourceQuote === x.task));
});

test("plain summary and Markdown report preserve verbatim quotes, page tags, and disclaimer", () => {
  const pages = [
    { page: 1, text: "Rent is 850 dollars per month. The first rent payment is due on December 15, 2026." },
    { page: 2, text: "The landlord may enter at any time without notice." },
  ];
  const rows = analyze(pages.map(p => p.text).join("\n"));
  const summary = buildPlainSummary(rows, "auto", pages.map(p => p.text).join("\n"));
  assert.equal(summary.sourceLang, "en");
  assert.match(summary.text, /850 dollars/);

  const md = buildMarkdownReport({
    documentName: "Synthetic test notice",
    clauses: rows,
    checklist: [{ text: "The first rent payment is due on December 15, 2026.", completed: true }],
    pages,
    savedAt: "2026-12-12T14:15:00Z",
  });
  assert.match(md, /PlainDoc Local Evidence Summary/);
  assert.match(md, /Page 1/);
  assert.match(md, /Page 2/);
  assert.match(md, /- \[x\] The first rent payment is due on December 15, 2026\./);
  assert.match(md, /not legal, financial, housing, or medical advice/i);
});

test("local leave-one-out cross-validation achieves strong accuracy on synthetic corpus", () => {
  const report = evaluateModel();
  assert.equal(report.total, modelInfo.trainingExamples);
  assert.ok(report.accuracy >= 0.85, `Expected LOOCV accuracy >= 0.85, got ${report.accuracy}`);
  for (const cat of modelInfo.categories) {
    assert.ok(report.perCategory[cat].support >= 15);
    assert.ok(report.perCategory[cat].f1 >= 0.75, `Expected F1 >= 0.75 for ${cat}, got ${report.perCategory[cat].f1}`);
  }
});

test("model disclosure confirms local model and synthetic training examples", () => {
  assert.match(modelInfo.name, /Naive Bayes/);
  assert.equal(modelInfo.documentsLeaveDevice, false);
  assert.equal(modelInfo.syntheticTrainingOnly, true);
  assert.ok(modelInfo.trainingExamples >= 100);
  assert.ok(modelInfo.vocabSize >= 100);
});

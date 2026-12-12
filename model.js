/* Local, browser-only bilingual clause triage & grounded QA model.
 * All training examples below are synthetic; no real user or financial records are included.
 */

const TRAINING = {
  deadline: [
    "Submit by December 15 at 11:59 pm",
    "The application deadline is Friday",
    "Payment is due within ten days",
    "Your lease ends on the last day of June",
    "Appointments must be booked before March 1",
    "Renewal must arrive no later than the due date",
    "The notice period starts on the date of delivery",
    "You have 30 days to appeal",
    "The bill is due on the fifth of each month",
    "The first rent payment is due on December 15, 2026",
    "Respond before the cutoff date listed above",
    "Documents must be received within 14 business days",
    "접수 마감은 12월 15일입니다",
    "신청서는 금요일까지 제출해야 합니다",
    "납부 기한은 10일 이내입니다",
    "계약 종료일은 6월 30일입니다",
    "이의 신청은 통지를 받은 날부터 30일 안에 해야 합니다",
    "매월 5일까지 요금을 납부하십시오",
    "첫 월세 납부일은 2026년 12월 15일입니다",
    "서류 제출 마감 기한은 다음 주 수요일 오후 6시까지입니다",
  ],
  amount: [
    "The monthly rent is 850 dollars",
    "A deposit of 1200 dollars is required",
    "The late fee is 25 dollars per day",
    "Your benefit amount is 400 dollars",
    "The utility charge is 75 dollars",
    "A refund of 300 dollars will be issued",
    "The annual fee is 100 dollars",
    "You owe a balance of 550 dollars",
    "The maximum award is 5000 dollars",
    "Monthly maintenance fee is $65 plus electricity",
    "Rent is 850 dollars per month and the security deposit is 1200 dollars",
    "Total tuition payment due is $1,450",
    "월 임대료는 85만 원입니다",
    "보증금은 120만 원입니다",
    "연체료는 하루 2만 원입니다",
    "지원금은 40만 원입니다",
    "전기 요금은 7만 5천 원입니다",
    "환급 금액은 30만 원입니다",
    "관리비는 매달 8만 원이며 수도 요금이 별도입니다",
    "총 납부 금액은 550,000원입니다",
  ],
  obligation: [
    "You must provide proof of residence",
    "Applicants are required to sign the consent form",
    "Please submit a copy of your passport",
    "Tenants must keep the common area clean",
    "You need to notify the office before moving",
    "Bring your identification to the appointment",
    "The recipient must report changes in income",
    "Return the completed form to the school",
    "You are responsible for arranging repairs",
    "Sign the inventory checklist before collecting the keys",
    "Register your local address at the district office",
    "Attach income verification and residency proof to your application",
    "거주 증명서를 제출해야 합니다",
    "신청자는 동의서에 서명해야 합니다",
    "여권 사본을 제출하십시오",
    "퇴거 전에 관리 사무소에 알려야 합니다",
    "소득이 바뀌면 신고해야 합니다",
    "작성한 서류를 학교에 제출하십시오",
    "열쇠를 받기 전에 시설 점검표에 서명해야 합니다",
    "전입 신고를 완료하고 확인서를 첨부하십시오",
  ],
  consequence: [
    "Late applications will not be considered",
    "Failure to pay may result in termination",
    "If you miss the appointment your benefit may stop",
    "Noncompliance can lead to a penalty",
    "Your deposit may be withheld if damage is found",
    "The service may be suspended for unpaid bills",
    "Incomplete forms will be rejected",
    "You may lose eligibility if you do not respond",
    "A late fee applies after the due date",
    "If payment is late, a penalty charge may apply",
    "Unpaid balances may be sent to collections",
    "Missing the verification step will cancel your housing grant",
    "기한을 넘긴 신청은 심사하지 않습니다",
    "납부하지 않으면 계약이 해지될 수 있습니다",
    "예약에 불참하면 지원이 중단될 수 있습니다",
    "규정을 지키지 않으면 벌금이 부과될 수 있습니다",
    "미납 요금이 있으면 서비스가 중단될 수 있습니다",
    "서류가 미비하면 신청이 거절됩니다",
    "납부가 지연되면 연체 가산금이 발생할 수 있습니다",
    "기한 내 미제출 시 지원 자격이 취소될 수 있습니다",
  ],
  risk: [
    "The landlord may enter at any time without notice",
    "You waive all rights to challenge any decision",
    "The deposit is nonrefundable in every circumstance",
    "The provider may change the price without notice",
    "You accept unlimited liability for all losses",
    "The policy excludes all appeals",
    "You must pay a large fee before receiving the promised benefit",
    "The contract renews automatically unless cancelled",
    "Your personal information may be shared with third parties",
    "All disputes are subject to mandatory binding arbitration with no court review",
    "Management reserves the right to evict without prior written warning",
    "Fees are forfeited immediately upon any cancellation request",
    "사전 통지 없이 언제든 집에 들어올 수 있습니다",
    "어떤 결정에도 이의를 제기할 권리를 포기합니다",
    "모든 경우에 보증금은 환불되지 않습니다",
    "사전 안내 없이 가격을 변경할 수 있습니다",
    "모든 손실에 대해 무제한 책임을 집니다",
    "개인정보를 제3자와 공유할 수 있습니다",
    "별도 해지 통보가 없으면 계약이 자동 연장됩니다",
    "임대인은 사전 예고 없이 임대 조건을 일방적으로 변경할 수 있습니다",
  ],
  general: [
    "This letter provides information about your application",
    "The office is open Monday through Friday",
    "Please read this notice carefully",
    "The building has a shared laundry room",
    "Contact the department if you need help",
    "This program serves residents in the local community",
    "A staff member will review your request",
    "The document explains the service process",
    "Keep a copy for your records",
    "This sample is fictional and is not legal advice",
    "Our customer desk is located on the second floor",
    "Thank you for participating in the neighborhood orientation",
    "이 안내문은 신청 정보를 제공합니다",
    "사무실은 평일에 운영합니다",
    "이 문서를 잘 읽어보십시오",
    "궁금한 점은 담당 부서에 문의하십시오",
    "담당자가 신청을 검토합니다",
    "기록을 위해 사본을 보관하십시오",
    "주민센터 2층 안내 창구에서 상담할 수 있습니다",
    "이 예시는 가상의 안내문이며 법률 자문이 아닙니다",
  ],
};

const STOP = new Set(
  "the a an and or if then of to in on at for is are be was were been being this that these those with from by as your you we our it its may can must will shall not before after within into their they them what which who whom whose where when why how does do did has have had would could should tell explain me about please any all per each"
    .split(" ")
    .concat(["그", "이", "저", "및", "또는", "대한", "관련", "경우", "무엇", "언제", "얼마", "어디", "어떻게", "알려줘", "알려주세요", "인가요", "입니까", "있나요", "해요", "합니다"])
);

const CATEGORIES = Object.keys(TRAINING);

const KO_SUFFIXES = [
  "에서는", "으로는", "까지는", "부터는", "에게는", "한테는", "이라고", "입니다", "합니다", "하십시오", "됩니다", "하세요", "해야",
  "에서", "으로", "까지", "부터", "에게", "한테", "처럼", "보다", "마다", "에는", "에도", "에만", "이나", "이며", "이면", "이고", "인지", "인가", "이야", "예요", "에요",
  "은", "는", "이", "가", "을", "를", "에", "의", "로", "도", "만", "와", "과",
];

const EN_SUFFIX_RULES = [
  [/ies$/, "y"],
  [/(?:ches|shes|xes|zes|sses)$/, m => m.slice(0, -2)],
  [/ment$/, ""],
  [/ing$/, ""],
  [/ed$/, ""],
  [/s$/, ""],
];

// Bidirectional concept glossary used ONLY for grounded cross-language sentence lookup.
const CONCEPT_GROUPS = [
  ["rent", "lease", "임대료", "월세", "임대차"],
  ["deposit", "security", "보증금"],
  ["deadline", "due", "date", "cutoff", "마감", "기한", "납부일", "종료일"],
  ["fee", "charge", "cost", "payment", "pay", "요금", "수수료", "납부", "금액", "관리비"],
  ["late", "penalty", "overdue", "연체", "연체료", "벌금", "가산금"],
  ["landlord", "owner", "management", "임대인", "집주인", "관리사무소"],
  ["enter", "entry", "access", "출입", "방문", "들어올"],
  ["notice", "warning", "통지", "안내", "예고", "통보"],
  ["proof", "residence", "residency", "address", "거주", "증명서", "전입"],
  ["passport", "identification", "id", "여권", "신분증"],
  ["sign", "signature", "consent", "서명", "동의서"],
  ["refund", "nonrefundable", "환불", "환급"],
  ["cancel", "cancellation", "termination", "해지", "취소", "종료"],
  ["appeal", "challenge", "dispute", "이의", "분쟁"],
  ["benefit", "grant", "award", "지원금", "보조금", "지원"],
  ["utility", "electricity", "water", "전기", "수도", "공과금"],
  ["key", "keys", "inventory", "열쇠", "점검표"],
];

const CONCEPT_MAP = new Map();
for (const group of CONCEPT_GROUPS) {
  const normalizedGroup = group.map(w => normalizeToken(w));
  for (const token of normalizedGroup) {
    if (!CONCEPT_MAP.has(token)) CONCEPT_MAP.set(token, new Set());
    for (const peer of normalizedGroup) CONCEPT_MAP.get(token).add(peer);
  }
}

export function normalizeToken(raw) {
  let token = String(raw).toLocaleLowerCase();
  if (/^[\uac00-\ud7a3]+$/.test(token)) {
    for (const suffix of KO_SUFFIXES) {
      if (token.length - suffix.length >= 2 && token.endsWith(suffix)) {
        token = token.slice(0, -suffix.length);
        break;
      }
    }
    return token;
  }
  if (/^[a-z]+$/.test(token) && token.length >= 5) {
    for (const [pattern, replacement] of EN_SUFFIX_RULES) {
      if (pattern.test(token)) {
        const stem = token.replace(pattern, replacement);
        if (stem.length >= 3) {
          token = stem;
          break;
        }
      }
    }
  }
  return token;
}

export function detectLanguage(text) {
  const source = String(text || "");
  const hangul = (source.match(/[\uac00-\ud7a3]/g) || []).length;
  const letters = (source.match(/[\p{L}]/gu) || []).length;
  return letters && hangul / letters > 0.15 ? "ko" : "en";
}

function rawTokens(text) {
  return String(text || "").toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
}

function tokens(text) {
  const out = [];
  for (const raw of rawTokens(text)) {
    if (STOP.has(raw)) continue;
    const norm = normalizeToken(raw);
    if (norm.length >= 2 && !STOP.has(norm)) out.push(norm);
  }
  return out;
}

const DATE_PATTERNS = [
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,\s*\d{4})?(?:\s+at\s+\d{1,2}:\d{2}\s*(?:am|pm)?)?/gi,
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b(?:within|before|after)\s+(?:\d+|ten|fifteen|thirty|fourteen)\s+(?:business\s+)?days?\b/gi,
  /\b\d+\s+(?:business\s+)?days?\b/gi,
  /\d{4}년\s*\d{1,2}월\s*\d{1,2}일/g,
  /\d{1,2}월\s*\d{1,2}일(?:\s*(?:오전|오후)?\s*\d{1,2}시)?/g,
  /매월\s*\d{1,2}일(?:까지)?/g,
  /\d+\s*일\s*(?:이내|안에)/g,
];

const AMOUNT_PATTERNS = [
  /\$\s?\d[\d,]*(?:\.\d{2})?(?:\s*(?:per|\/)\s*(?:day|month|year))?/gi,
  /\b\d[\d,]*(?:\.\d{2})?\s*(?:usd|dollars?|krw|won)(?:\s*(?:per|\/)\s*(?:day|month|year))?/gi,
  /₩\s?\d[\d,]*/g,
  /\d[\d,]*(?:만\s*\d*천?|천)?\s*원/g,
];

function uniqueMatches(text, patterns) {
  const found = [];
  for (const pattern of patterns) {
    const matches = String(text || "").match(pattern) || [];
    for (const m of matches) {
      const cleaned = m.trim();
      if (cleaned && !found.some(prev => prev.includes(cleaned) || cleaned.includes(prev))) {
        found.push(cleaned);
      } else if (cleaned) {
        // Keep the longer verbatim span if one subsumes another.
        const idx = found.findIndex(prev => cleaned.includes(prev) && cleaned.length > prev.length);
        if (idx >= 0) found[idx] = cleaned;
      }
    }
  }
  return found;
}

export function extractSpans(text) {
  return {
    dates: uniqueMatches(text, DATE_PATTERNS),
    amounts: uniqueMatches(text, AMOUNT_PATTERNS),
  };
}

function structuralCues(text) {
  const s = String(text || "");
  const cues = [];
  const spans = extractSpans(s);
  if (spans.dates.length) cues.push("cue:date");
  if (spans.amounts.length) cues.push("cue:money");
  if (/\b(due|deadline|by|no later than|cutoff|expires?|ends? on)\b|마감|기한|까지|종료일|납부일/i.test(s)) {
    cues.push("cue:deadline_word");
  }
  if (/\b(must|required to|need to|responsible for|submit|provide|bring|return|sign)\b|해야\s*합니다|하십시오|제출|서명|첨부/i.test(s)) {
    cues.push("cue:obligation_word");
  }
  if (/\b(late fee|penalty|reject(?:ed|ion)?|terminat(?:ed|ion)|suspend(?:ed)?|suspension|withheld|not be considered|lose eligibility|disqualified|collections|failure to|may result in)\b|불이익|벌금|거절|중단|해지|취소|연체|심사하지/i.test(s)) {
    cues.push("cue:consequence_word");
  }
  if (/\b(without notice|waive|nonrefundable|unlimited liability|automatically|third parties|arbitration|evict without|forfeited)\b|사전\s*통지\s*없이|사전\s*안내\s*없이|사전\s*예고\s*없이|포기|환불되지|무제한\s*책임|자동\s*연장|제3자|일방적/i.test(s)) {
    cues.push("cue:risk_word");
  }
  if (!cues.length) {
    cues.push("cue:informational_only");
  }
  return cues;
}

function extractFeatures(text) {
  const wordFeatures = [...new Set(tokens(text))];
  const cueFeatures = structuralCues(text);
  return [...wordFeatures, ...cueFeatures];
}

const CUE_LABELS = {
  "cue:date": "date/time phrase",
  "cue:money": "monetary amount",
  "cue:deadline_word": "deadline wording",
  "cue:obligation_word": "required action wording",
  "cue:consequence_word": "penalty/consequence wording",
  "cue:risk_word": "one-sided/risk wording",
  "cue:informational_only": "general informational wording",
};

function trainOn(dataset) {
  const totals = Object.fromEntries(CATEGORIES.map(c => [c, 0]));
  const tokenTotals = Object.fromEntries(CATEGORIES.map(c => [c, 0]));
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, new Map()]));
  const vocab = new Set();
  let examples = 0;

  for (const [category, rows] of Object.entries(dataset)) {
    for (const row of rows) {
      examples++;
      const features = extractFeatures(row);
      totals[category]++;
      for (const feat of features) {
        vocab.add(feat);
        counts[category].set(feat, (counts[category].get(feat) || 0) + 1);
        tokenTotals[category]++;
      }
    }
  }
  return { totals, tokenTotals, counts, vocab, examples };
}

function classifyWithModel(model, text) {
  const features = extractFeatures(text);
  const spans = extractSpans(text);
  if (!features.length) {
    return {
      label: "general",
      secondaryLabel: null,
      confidence: 0,
      scores: {},
      needsReview: true,
      reasons: [],
      spans,
    };
  }

  const logScores = {};
  const featureLogProbs = Object.fromEntries(CATEGORIES.map(c => [c, new Map()]));

  for (const category of CATEGORIES) {
    const prior = Math.log((model.totals[category] || 1) / model.examples);
    let score = prior;
    const denom = model.tokenTotals[category] + model.vocab.size;
    for (const feat of features) {
      const count = model.counts[category].get(feat) || 0;
      // Give explicit structural cues a modest weight (1.6x) while keeping Naive Bayes log-additive.
      const weight = feat.startsWith("cue:") ? 1.6 : 1.0;
      const lp = weight * Math.log((count + 1) / denom);
      featureLogProbs[category].set(feat, lp);
      score += lp;
    }
    logScores[category] = score;
  }

  const max = Math.max(...Object.values(logScores));
  const exp = Object.fromEntries(Object.entries(logScores).map(([k, v]) => [k, Math.exp(v - max)]));
  const denominator = Object.values(exp).reduce((a, b) => a + b, 0);
  const scores = Object.fromEntries(Object.entries(exp).map(([k, v]) => [k, v / denominator]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [label, confidence] = ranked[0];
  const [runnerUpLabel, runnerUpScore] = ranked[1] || [null, 0];

  const secondaryLabel =
    runnerUpLabel && runnerUpLabel !== "general" && label !== "general" && runnerUpScore >= 0.22
      ? runnerUpLabel
      : null;

  // Explain why the winning label beat the runner-up via exact Naive Bayes log-odds.
  const contributions = features
    .map(feat => {
      const winLp = featureLogProbs[label].get(feat) ?? 0;
      const altLp = runnerUpLabel ? (featureLogProbs[runnerUpLabel].get(feat) ?? 0) : 0;
      return { feat, delta: winLp - altLp };
    })
    .filter(item => item.delta > 0.05)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 4)
    .map(item => CUE_LABELS[item.feat] || item.feat);

  return {
    label,
    secondaryLabel,
    confidence,
    scores,
    needsReview: confidence < 0.45,
    reasons: contributions,
    spans,
  };
}

const MODEL = trainOn(TRAINING);

export function classify(text) {
  return classifyWithModel(MODEL, text);
}

export function analyze(text) {
  const lines = String(text || "")
    .replace(/\r/g, "")
    .split(/(?<=[.!?。！？])\s+|\n+/u)
    .map(s => s.trim())
    .filter(s => s.length >= 10);
  return lines.map((quote, index) => ({ id: `s${index + 1}`, quote, ...classify(quote) }));
}

function expandConceptTokens(tokenList) {
  const expanded = new Set(tokenList);
  for (const t of tokenList) {
    const peers = CONCEPT_MAP.get(t);
    if (peers) {
      for (const peer of peers) expanded.add(peer);
    }
  }
  return expanded;
}

export function answerFromDocument(question, clauses) {
  const qTokens = [...new Set(tokens(question))];
  if (!qTokens.length || !Array.isArray(clauses) || !clauses.length) {
    return {
      found: false,
      text: "The document does not say. 문서에서 답을 찾지 못했습니다.",
      quotes: [],
      matches: [],
    };
  }

  // Build IDF weights across the document's clauses so rare specific terms outweigh generic words.
  const docFreq = new Map();
  for (const c of clauses) {
    const cSet = new Set(tokens(c.quote));
    for (const t of cSet) docFreq.set(t, (docFreq.get(t) || 0) + 1);
  }
  const N = clauses.length;
  const idf = t => Math.log((N + 1) / ((docFreq.get(t) || 0) + 1)) + 1;

  const qLang = detectLanguage(question);

  const ranked = clauses
    .map(c => {
      const cTokens = [...new Set(tokens(c.quote))];
      const cSet = new Set(cTokens);
      const cLang = detectLanguage(c.quote);
      const useCrossLingual = qLang !== cLang;
      const cExpanded = useCrossLingual ? expandConceptTokens(cTokens) : cSet;

      const matchedQueryTokens = [];
      let weightedHit = 0;
      let weightedTotal = 0;

      for (const qt of qTokens) {
        const w = idf(qt);
        weightedTotal += w;
        if (cSet.has(qt)) {
          matchedQueryTokens.push(qt);
          weightedHit += w;
        } else if (useCrossLingual) {
          const peers = CONCEPT_MAP.get(qt);
          if (peers && [...peers].some(p => cExpanded.has(p))) {
            matchedQueryTokens.push(qt);
            weightedHit += w * 0.9;
          }
        }
      }

      const coverage = matchedQueryTokens.length / qTokens.length;
      const weightedCoverage = weightedTotal > 0 ? weightedHit / weightedTotal : 0;
      const score = weightedCoverage * 0.7 + coverage * 0.25 + Math.min(c.confidence || 0, 0.95) * 0.05;
      return { clause: c, score, overlap: matchedQueryTokens.length, matchedQueryTokens };
    })
    .filter(x => x.overlap > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length || ranked[0].score < 0.2) {
    return {
      found: false,
      text: "The document does not say. 문서에서 답을 찾지 못했습니다.",
      quotes: [],
      matches: [],
    };
  }

  const candidates = ranked.slice(0, 3);
  const supported = new Set(candidates.flatMap(item => item.matchedQueryTokens));

  // Avoid treating one shared word (for example, "landlord") as evidence for
  // an otherwise unsupported question (for example, a landlord's car color).
  const minCoverage = qTokens.length >= 2 ? 0.5 : 0.45;
  if (supported.size / qTokens.length < minCoverage) {
    return {
      found: false,
      text: "The document does not say. 문서에서 답을 찾지 못했습니다.",
      quotes: [],
      matches: [],
    };
  }

  return {
    found: true,
    text: "I found these relevant lines. 아래 문서 문구를 확인하세요.",
    quotes: candidates.map(x => x.clause.quote),
    matches: candidates.map(x => ({
      quote: x.clause.quote,
      label: x.clause.label,
      matchedTerms: x.matchedQueryTokens,
      score: Number(x.score.toFixed(2)),
    })),
  };
}

export function checklistFrom(clauses) {
  const todo = (clauses || []).filter(
    c =>
      (["deadline", "obligation", "consequence"].includes(c.label) && c.confidence >= 0.22) ||
      (["deadline", "obligation"].includes(c.secondaryLabel) && c.confidence >= 0.35)
  );
  return todo.map((c, i) => ({
    id: `todo-${i + 1}`,
    category: c.label,
    task: c.quote,
    sourceQuote: c.quote,
    checked: false,
  }));
}

export function soften(text, lang) {
  const rules =
    lang === "ko"
      ? [
          [/제출해야 합니다/g, "제출해야 해요"],
          [/납부하십시오/g, "납부해 주세요"],
          [/될 수 있습니다/g, "될 수 있어요"],
          [/부과됩니다/g, "부과될 수 있어요"],
          [/제출하십시오/g, "제출해 주세요"],
          [/알려야 합니다/g, "알려야 해요"],
          [/서명해야 합니다/g, "서명해야 해요"],
        ]
      : [
          [/\bmust provide\b/gi, "need to provide"],
          [/\bmust submit\b/gi, "need to send"],
          [/\bis due\b/gi, "needs to be paid by"],
          [/\bmay result in\b/gi, "could lead to"],
          [/\bwill not be considered\b/gi, "may be rejected"],
        ];
  return rules.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), String(text || ""));
}

export function buildPlainSummary(clauses, requestedLang = "auto", sourceText = "") {
  const detected = detectLanguage(sourceText || (clauses || []).map(c => c.quote).join(" "));
  const target = requestedLang === "auto" ? detected : requestedLang;
  const facts = (clauses || []).filter(
    c => ["deadline", "amount", "obligation", "consequence", "risk"].includes(c.label) && c.confidence >= 0.19
  );
  if (!facts.length) {
    return {
      sourceLang: detected,
      target,
      text:
        target === "ko"
          ? "문서에서 핵심 항목을 안정적으로 찾지 못했습니다. 원문을 확인해 주세요."
          : "I could not reliably identify key details. Please review the source document.",
    };
  }
  const labels =
    target === "ko"
      ? {
          deadline: "기한",
          amount: "금액",
          obligation: "해야 할 일",
          consequence: "놓치면 생길 수 있는 일",
          risk: "주의해서 볼 조항",
        }
      : {
          deadline: "Date or deadline",
          amount: "Money",
          obligation: "What you need to do",
          consequence: "What could happen",
          risk: "Review carefully",
        };
  return {
    sourceLang: detected,
    target,
    text: facts.map(c => `${labels[c.label]}: ${soften(c.quote, target)}`).join("\n"),
  };
}

export function buildMarkdownReport({
  documentName = "Pasted document",
  clauses = [],
  checklist = [],
  pages = [],
  savedAt = new Date().toISOString(),
} = {}) {
  const pageFor = quote => {
    const found = (pages || []).find(p => p.text && p.text.includes(quote));
    return found ? `Page ${found.page}` : "Unpaged";
  };

  const facts = clauses.filter(c => c.label !== "general" && c.confidence >= 0.19);
  const risks = clauses.filter(c => c.label === "risk" && c.confidence >= 0.22);

  const lines = [
    `# PlainDoc Local Evidence Summary`,
    ``,
    `- **Document:** ${documentName}`,
    `- **Generated (UTC):** ${savedAt}`,
    `- **Model:** ${modelInfo.name} (${modelInfo.trainingExamples} synthetic examples, ${modelInfo.vocabSize} features, local-only)`,
    `- **Sentences analyzed:** ${clauses.length} | **Key facts:** ${facts.length} | **Risk flags:** ${risks.length}`,
    ``,
    `> **Disclaimer:** PlainDoc is not legal, financial, housing, or medical advice. Verify every quote against the original document before acting.`,
    ``,
    `## Key Source-Backed Clauses`,
  ];

  if (!facts.length) {
    lines.push(`- No high-confidence key clauses were detected. Please review the full document.`);
  } else {
    for (const c of facts) {
      const pct = Math.round(c.confidence * 100);
      const sec = c.secondaryLabel ? ` + ${c.secondaryLabel}` : "";
      const review = c.needsReview ? " (check this)" : "";
      const signals = c.reasons?.length ? ` | Signals: ${c.reasons.join(", ")}` : "";
      lines.push(`- **[${c.label}${sec}]** (${pct}%${review}, ${pageFor(c.quote)}${signals})`);
      lines.push(`  > ${c.quote}`);
    }
  }

  lines.push(``, `## Potentially Risky Wording`);
  if (!risks.length) {
    lines.push(`- No risk-pattern clause was detected. This does not guarantee the document is safe.`);
  } else {
    for (const r of risks) {
      lines.push(`- (${pageFor(r.quote)}) > ${r.quote}`);
    }
  }

  lines.push(``, `## Action Checklist`);
  if (!checklist.length) {
    lines.push(`- No action items were confidently identified.`);
  } else {
    for (const item of checklist) {
      const box = item.completed || item.checked ? "x" : " ";
      const text = item.text || item.task || item.sourceQuote || "";
      lines.push(`- [${box}] ${text}`);
    }
  }

  return lines.join("\n") + "\n";
}

export function evaluateModel() {
  let correct = 0;
  let total = 0;
  const perCategory = Object.fromEntries(CATEGORIES.map(c => [c, { tp: 0, fp: 0, fn: 0, support: 0 }]));

  for (const [trueLabel, rows] of Object.entries(TRAINING)) {
    for (let i = 0; i < rows.length; i++) {
      const heldOut = rows[i];
      const subset = Object.fromEntries(
        Object.entries(TRAINING).map(([cat, list]) => [cat, cat === trueLabel ? list.filter((_, idx) => idx !== i) : list])
      );
      const cvModel = trainOn(subset);
      const pred = classifyWithModel(cvModel, heldOut).label;
      total++;
      perCategory[trueLabel].support++;
      if (pred === trueLabel) {
        correct++;
        perCategory[trueLabel].tp++;
      } else {
        perCategory[trueLabel].fn++;
        if (perCategory[pred]) perCategory[pred].fp++;
      }
    }
  }

  const metrics = Object.fromEntries(
    CATEGORIES.map(c => {
      const { tp, fp, fn, support } = perCategory[c];
      const precision = tp + fp ? tp / (tp + fp) : 0;
      const recall = tp + fn ? tp / (tp + fn) : 0;
      const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
      return [
        c,
        {
          support,
          precision: Number(precision.toFixed(3)),
          recall: Number(recall.toFixed(3)),
          f1: Number(f1.toFixed(3)),
        },
      ];
    })
  );

  return {
    method: "leave-one-out cross-validation (synthetic corpus)",
    total,
    correct,
    accuracy: Number((correct / total).toFixed(4)),
    perCategory: metrics,
  };
}

export const modelInfo = Object.freeze({
  name: "PlainDoc local Multinomial Naive Bayes (EN/KO + cues)",
  trainingExamples: MODEL.examples,
  vocabSize: MODEL.vocab.size,
  categories: CATEGORIES,
  documentsLeaveDevice: false,
  syntheticTrainingOnly: true,
});

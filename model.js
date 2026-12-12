/* Local, browser-only clause triage model. Training examples are synthetic. */
const TRAINING = {
  deadline: [
    "Submit by December 15 at 11:59 pm", "The application deadline is Friday", "Payment is due within ten days",
    "Your lease ends on the last day of June", "Appointments must be booked before March 1", "Renewal must arrive no later than the due date",
    "The notice period starts on the date of delivery", "You have 30 days to appeal", "The bill is due on the fifth of each month",
    "접수 마감은 12월 15일입니다", "신청서는 금요일까지 제출해야 합니다", "납부 기한은 10일 이내입니다",
    "계약 종료일은 6월 30일입니다", "이의 신청은 통지를 받은 날부터 30일 안에 해야 합니다", "매월 5일까지 요금을 납부하십시오",
  ],
  amount: [
    "The monthly rent is 850 dollars", "A deposit of 1200 dollars is required", "The late fee is 25 dollars per day",
    "Your benefit amount is 400 dollars", "The utility charge is 75 dollars", "A refund of 300 dollars will be issued",
    "The annual fee is 100 dollars", "You owe a balance of 550 dollars", "The maximum award is 5000 dollars",
    "월 임대료는 85만 원입니다", "보증금은 120만 원입니다", "연체료는 하루 2만 원입니다",
    "지원금은 40만 원입니다", "전기 요금은 7만 5천 원입니다", "환급 금액은 30만 원입니다",
  ],
  obligation: [
    "You must provide proof of residence", "Applicants are required to sign the consent form", "Please submit a copy of your passport",
    "Tenants must keep the common area clean", "You need to notify the office before moving", "Bring your identification to the appointment",
    "The recipient must report changes in income", "Return the completed form to the school", "You are responsible for arranging repairs",
    "거주 증명서를 제출해야 합니다", "신청자는 동의서에 서명해야 합니다", "여권 사본을 제출하십시오",
    "퇴거 전에 관리 사무소에 알려야 합니다", "소득이 바뀌면 신고해야 합니다", "작성한 서류를 학교에 제출하십시오",
  ],
  consequence: [
    "Late applications will not be considered", "Failure to pay may result in termination", "If you miss the appointment your benefit may stop",
    "Noncompliance can lead to a penalty", "Your deposit may be withheld if damage is found", "The service may be suspended for unpaid bills",
    "Incomplete forms will be rejected", "You may lose eligibility if you do not respond", "A late fee applies after the due date",
    "기한을 넘긴 신청은 심사하지 않습니다", "납부하지 않으면 계약이 해지될 수 있습니다", "예약에 불참하면 지원이 중단될 수 있습니다",
    "규정을 지키지 않으면 벌금이 부과될 수 있습니다", "미납 요금이 있으면 서비스가 중단될 수 있습니다", "서류가 미비하면 신청이 거절됩니다",
  ],
  risk: [
    "The landlord may enter at any time without notice", "You waive all rights to challenge any decision", "The deposit is nonrefundable in every circumstance",
    "The provider may change the price without notice", "You accept unlimited liability for all losses", "The policy excludes all appeals",
    "You must pay a large fee before receiving the promised benefit", "The contract renews automatically unless cancelled", "Your personal information may be shared with third parties",
    "사전 통지 없이 언제든 집에 들어올 수 있습니다", "어떤 결정에도 이의를 제기할 권리를 포기합니다", "모든 경우에 보증금은 환불되지 않습니다",
    "사전 안내 없이 가격을 변경할 수 있습니다", "모든 손실에 대해 무제한 책임을 집니다", "개인정보를 제3자와 공유할 수 있습니다",
  ],
  general: [
    "This letter provides information about your application", "The office is open Monday through Friday", "Please read this notice carefully",
    "The building has a shared laundry room", "Contact the department if you need help", "This program serves residents in the local community",
    "A staff member will review your request", "The document explains the service process", "Keep a copy for your records",
    "이 안내문은 신청 정보를 제공합니다", "사무실은 평일에 운영합니다", "이 문서를 잘 읽어보십시오",
    "궁금한 점은 담당 부서에 문의하십시오", "담당자가 신청을 검토합니다", "기록을 위해 사본을 보관하십시오",
  ],
};

const STOP = new Set("the a an and or if then of to in on at for is are be this that with from by as your you we our it may can must will shall not before after within into on their they them what which who whom whose where when why how does do did has have had would could should tell explain me about please".split(" "));
const CATEGORIES = Object.keys(TRAINING);

function tokens(text) {
  return (String(text).toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter(t => !STOP.has(t));
}

function train() {
  const totals = Object.fromEntries(CATEGORIES.map(c => [c, 0]));
  const tokenTotals = Object.fromEntries(CATEGORIES.map(c => [c, 0]));
  const counts = Object.fromEntries(CATEGORIES.map(c => [c, new Map()]));
  const vocab = new Set();
  let examples = 0;
  for (const [category, rows] of Object.entries(TRAINING)) for (const row of rows) {
    examples++;
    const words = tokens(row);
    totals[category]++;
    for (const token of words) { vocab.add(token); counts[category].set(token, (counts[category].get(token) || 0) + 1); tokenTotals[category]++; }
  }
  return { totals, tokenTotals, counts, vocab, examples };
}

const MODEL = train();

export function classify(text) {
  const words = [...new Set(tokens(text))];
  if (!words.length) return { label: "general", confidence: 0, scores: {}, needsReview: true };
  const logScores = {};
  for (const category of CATEGORIES) {
    const prior = Math.log(MODEL.totals[category] / MODEL.examples);
    let score = prior;
    for (const word of words) {
      const count = MODEL.counts[category].get(word) || 0;
      score += Math.log((count + 1) / (MODEL.tokenTotals[category] + MODEL.vocab.size));
    }
    logScores[category] = score;
  }
  const max = Math.max(...Object.values(logScores));
  const exp = Object.fromEntries(Object.entries(logScores).map(([k, v]) => [k, Math.exp(v - max)]));
  const denominator = Object.values(exp).reduce((a, b) => a + b, 0);
  const scores = Object.fromEntries(Object.entries(exp).map(([k, v]) => [k, v / denominator]));
  const [label, confidence] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return { label, confidence, scores, needsReview: confidence < 0.42 };
}

export function analyze(text) {
  const lines = String(text).replace(/\r/g, "").split(/(?<=[.!?。！？])\s+|\n+/u).map(s => s.trim()).filter(s => s.length >= 12);
  return lines.map((quote, index) => ({ id: `s${index + 1}`, quote, ...classify(quote) }));
}

export function answerFromDocument(question, clauses) {
  const q = new Set(tokens(question));
  if (!q.size) return { found: false, text: "The document does not say. 문서에서 답을 찾지 못했습니다.", quotes: [] };
  const ranked = clauses.map(c => {
    const words = tokens(c.quote);
    const unique = new Set(words);
    const overlap = [...q].filter(t => unique.has(t)).length;
    const coverage = overlap / q.size;
    return { clause: c, score: coverage + Math.min(c.confidence, 0.95) * 0.05, overlap };
  }).filter(x => x.overlap > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length || ranked[0].score < 0.08) return { found: false, text: "The document does not say. 문서에서 답을 찾지 못했습니다.", quotes: [] };
  const candidates = ranked.slice(0, 3);
  const supported = new Set(candidates.flatMap(({ clause }) => tokens(clause.quote).filter(t => q.has(t))));
  // Avoid treating one shared word (for example, "landlord") as evidence for
  // an otherwise unsupported question (for example, a landlord's car color).
  if (supported.size / q.size < 0.45) return { found: false, text: "The document does not say. 문서에서 답을 찾지 못했습니다.", quotes: [] };
  const best = candidates.map(x => x.clause);
  return { found: true, text: "I found these relevant lines. 아래 문서 문구를 확인하세요.", quotes: best.map(c => c.quote) };
}

export function checklistFrom(clauses) {
  const todo = clauses.filter(c => ["deadline", "obligation", "consequence"].includes(c.label) && c.confidence >= 0.22);
  return todo.map((c, i) => ({ id: `todo-${i + 1}`, task: c.quote, sourceQuote: c.quote, checked: false }));
}

export const modelInfo = Object.freeze({ name: "PlainDoc local Multinomial Naive Bayes", trainingExamples: MODEL.examples, categories: CATEGORIES, documentsLeaveDevice: false });


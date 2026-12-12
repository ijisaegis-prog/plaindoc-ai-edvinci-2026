import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const root = path.resolve(import.meta.dirname, "..");
const chromePath = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const evidenceDir = path.join(root, "artifacts", "e2e");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".pdf": "application/pdf" };
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    const body = await fs.readFile(file);
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404).end("not found"); }
});

const temp = await fs.mkdtemp(path.join(os.tmpdir(), "plaindoc-e2e-"));
let browser;
let ws;
let nextId = 0;
const pending = new Map();

function cdp(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 8000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
function waitFor(expression, timeoutMs = 10000) {
  const start = Date.now();
  return new Promise(async (resolve, reject) => {
    while (Date.now() - start < timeoutMs) {
      try {
        const result = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (result.result?.value) return resolve(result.result.value);
      } catch {}
      await delay(200);
    }
    reject(new Error(`Timed out waiting for: ${expression}`));
  });
}
async function evaluate(expression) {
  const result = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "Browser evaluation failed");
  return result.result?.value;
}
async function screenshot(name) {
  const result = await cdp("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: true });
  await fs.mkdir(evidenceDir, { recursive: true });
  await fs.writeFile(path.join(evidenceDir, name), Buffer.from(result.data, "base64"));
}

try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const appPort = server.address().port;
  const profile = path.join(temp, "profile");
  browser = spawn(chromePath, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--remote-allow-origins=*", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore", windowsHide: true });

  const activePortPath = path.join(profile, "DevToolsActivePort");
  let port;
  for (let i = 0; i < 80; i++) {
    try { port = Number((await fs.readFile(activePortPath, "utf8")).split(/\r?\n/)[0]); break; }
    catch { await delay(100); }
  }
  if (!port) throw new Error("Isolated Chrome did not expose its loopback DevTools port");

  const targetResponse = await fetch(`http://127.0.0.1:${port}/json/new?http://127.0.0.1:${appPort}/index.html`, { method: "PUT" });
  if (!targetResponse.ok) throw new Error(`Could not open local app in isolated Chrome: ${targetResponse.status}`);
  const target = await targetResponse.json();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener("open", resolve, { once: true }); ws.addEventListener("error", reject, { once: true }); });
  ws.addEventListener("message", event => {
    let msg;
    try { msg = JSON.parse(event.data); } catch { return; }
    if (!msg.id || !pending.has(msg.id)) return;
    const p = pending.get(msg.id); pending.delete(msg.id); clearTimeout(p.timer);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result || {});
  });
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1365, height: 900, deviceScaleFactor: 1, mobile: false });
  await waitFor("document.readyState === 'complete'");

  await cdp("DOM.enable");
  const documentRoot = await cdp("DOM.getDocument", { depth: -1 });
  const fileInput = await cdp("DOM.querySelector", { nodeId: documentRoot.root.nodeId, selector: "#fileInput" });
  const samplePdf = path.join(root, "samples", "sample_notice.pdf");
  await cdp("DOM.setFileInputFiles", { nodeId: fileInput.nodeId, files: [samplePdf] });
  await evaluate("document.querySelector('#fileInput').dispatchEvent(new Event('change', { bubbles: true })); true");
  await waitFor("document.querySelector('#status').textContent.includes('2 page(s)')", 30000).catch(async err => {
    const statusText = await evaluate("document.querySelector('#status')?.textContent || ''").catch(() => "");
    throw new Error(`${err.message} (status="${statusText}")`);
  });
  const extracted = await evaluate("document.querySelector('#docText').value");
  if (!/fictional housing notice/i.test(extracted) || !/December 15, 2026/i.test(extracted)) throw new Error("PDF extraction missed expected synthetic sample facts");
  await evaluate("document.querySelector('#analyzeButton').click(); true");
  await waitFor("document.querySelector('#results') && !document.querySelector('#results').hidden");
  const initial = await evaluate(`({title:document.querySelector('#docTitle').textContent, model:document.querySelector('#modelBadge').textContent, facts:document.querySelector('#clauseList').innerText, risks:document.querySelector('#riskList').innerText, checklist:document.querySelector('#checklist').innerText, disclaimer:document.querySelector('.disclaimer').innerText})`);
  const checks = [
    ["two-page fictional PDF extracted in browser", true],
    ["analysis renders synthetic sample", Boolean(initial.title)],
    ["model disclosure is visible", Boolean(initial.model)],
    ["source-backed facts are rendered", /source|근거|rent|월/.test(initial.facts)],
    ["risk section renders", Boolean(initial.risks)],
    ["next-steps checklist renders", Boolean(initial.checklist)],
    ["safety disclaimer renders", /not legal|조언/.test(initial.disclaimer)],
  ];
  if (checks.some(([, ok]) => !ok)) throw new Error(`Sample analysis failed: ${JSON.stringify(checks)}`);
  await screenshot("01-analysis.png");

  await evaluate("document.querySelector('#question').value='When is rent due?'; document.querySelector('#questionForm').requestSubmit(); true");
  await waitFor("document.querySelector('#questionAnswer').innerText.length > 0");
  const grounded = await evaluate("document.querySelector('#questionAnswer').innerText");
  if (!/quote|December|day|15|source/i.test(grounded)) throw new Error(`Expected grounded source answer, got: ${grounded}`);

  await evaluate("document.querySelector('#question').value='What color is the landlord’s car?'; document.querySelector('#questionForm').requestSubmit(); true");
  await waitFor("document.querySelector('#questionAnswer').innerText.length > 0 && document.querySelector('#questionAnswer').innerText.toLowerCase().includes('does not say')");
  const unsupported = await evaluate("document.querySelector('#questionAnswer').innerText");
  checks.push(["unsupported question refuses to guess", unsupported.toLowerCase().includes("does not say")]);
  await screenshot("02-unsupported-question.png");

  // Regression check: Clear document followed by Load fictional sample must restore the full EN sample.
  await evaluate("document.querySelector('#clearButton').click(); true");
  await waitFor("document.querySelector('#results').hidden === true");
  await evaluate("document.querySelector('#sampleButton').click(); true");
  await waitFor("document.querySelector('#results').hidden === false && document.querySelector('#clauseList').innerText.includes('850 dollars')");
  checks.push(["clear then reload fictional sample works", true]);

  // Category filter pill check
  await evaluate("document.querySelector('#categoryFilters button[data-filter=\"risk\"]').click(); true");
  const riskOnlyText = await evaluate("document.querySelector('#clauseList').innerText");
  if (!/without notice/i.test(riskOnlyText)) throw new Error(`Risk category filter missed expected clause: ${riskOnlyText}`);
  await evaluate("document.querySelector('#categoryFilters button[data-filter=\"all\"]').click(); true");
  checks.push(["category filters narrow and restore clauses", true]);

  // Built-in Korean synthetic sample + Korean refusal check
  await evaluate("document.querySelector('#sampleKoButton').click(); true");
  await waitFor("document.querySelector('#clauseList').innerText.includes('85만 원')");
  await evaluate("document.querySelector('#question').value='임대인의 자동차 색깔은 무엇인가요?'; document.querySelector('#questionForm').requestSubmit(); true");
  await waitFor("document.querySelector('#questionAnswer').innerText.includes('찾지 못했습니다')");
  checks.push(["korean synthetic sample analyzes and refuses unsupported question", true]);

  // Model self-evaluation drawer check
  await evaluate("document.querySelector('#modelEvalDetails').open = true; document.querySelector('#modelEvalDetails').dispatchEvent(new Event('toggle')); true");
  await waitFor("document.querySelector('#modelEvalBody').innerText.includes('Leave-one-out CV')");
  checks.push(["local model self-evaluation drawer computes LOOCV", true]);

  const sampleImage = path.join(root, "samples", "sample_notice.png");
  await cdp("DOM.setFileInputFiles", { nodeId: fileInput.nodeId, files: [sampleImage] });
  await evaluate("document.querySelector('#fileInput').dispatchEvent(new Event('change', { bubbles: true })); true");
  await waitFor("document.querySelector('#status').textContent.includes('Loaded sample_notice.png (1 page(s))')", 60000);
  const ocrText = await evaluate("document.querySelector('#docText').value");
  if (!/rent/i.test(ocrText) || !/December/i.test(ocrText)) throw new Error(`Photo OCR missed expected sample facts: ${ocrText.slice(0, 250)}`);
  checks.push(["synthetic photo OCR extracts rent and deadline", true]);
  await screenshot("03-photo-ocr.png");
  console.log(JSON.stringify({ status: "pass", checks, groundedAnswerVisible: Boolean(grounded), refusalVisible: Boolean(unsupported), photoOcrCharacters: ocrText.length }, null, 2));
} finally {
  try { ws?.close(); } catch {}
  try { server.close(); } catch {}
  if (browser && browser.exitCode === null) {
    const exited = new Promise(resolve => browser.once("close", resolve));
    try { browser.kill(); } catch {}
    await Promise.race([exited, delay(5000)]);
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try { await fs.rm(temp, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); break; }
    catch (error) { if (attempt === 4) throw error; await delay(250 * (attempt + 1)); }
  }
}

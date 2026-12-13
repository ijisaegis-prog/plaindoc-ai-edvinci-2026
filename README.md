# PlainDoc AI — Official Document Simplifier

**Edvinci AI Hackathon 2026 · PS-03: AI for local communities**

PlainDoc helps international students and local residents understand dense housing and public-service notices. It highlights deadlines, amounts, obligations, consequences, and potentially risky wording while keeping every finding connected to the exact sentence in the source document.

- **Live app:** https://ijisaegis-prog.github.io/plaindoc-ai-edvinci-2026/
- **Source:** https://github.com/ijisaegis-prog/plaindoc-ai-edvinci-2026

## How it uses AI

PlainDoc runs a transparent **Multinomial Naive Bayes clause classifier in the browser**, trained on 120 synthetic English and Korean examples. It classifies document clauses into deadlines, amounts, obligations, consequences, risks, or general information and exposes its signals. Source-grounded retrieval answers questions from the document and refuses to guess when the text does not contain an answer.

It is a lightweight local classifier, not an LLM or a legal adviser. It does not guarantee that every fact or risk will be detected; users should verify the original document.

**AI-use disclosure:** ChatGPT/Codex and Google Antigravity assisted with coding, debugging, tests, and documentation. No external LLM API is called by the app. All built-in examples are fictional and synthetic.

## Features

- Open a PDF or photograph, or try the built-in fictional English and Korean notices.
- Review source-linked clauses, exact date/amount spans, and risk wording.
- Ask follow-up questions; answers quote relevant source text and refuse unsupported questions.
- Use the next-steps checklist, clear the current document, and export a local evidence report.
- Run the synthetic-corpus leave-one-out evaluation from the browser.

Documents are processed in the current browser tab. PlainDoc has no upload endpoint and does not persist documents between sessions. PDF rendering and photo OCR use open-source libraries loaded from public CDNs; pasted text and built-in samples work without those optional libraries. Do not use real personal documents in a public demo.

## Run locally

Serve this directory with any static HTTP server and open `index.html`. No account, backend, paid API, or cloud plan is required.

```sh
npm test
node tools/e2e-smoke.mjs
```

The E2E smoke test launches a temporary isolated headless Chrome profile and uses only fictional samples.

## Limitations and safety

This is an experimental document-reading aid, not legal, financial, housing, or medical advice. OCR and classification may miss or mislabel information. Verify every item against the original document and contact an appropriate professional or official service before acting.

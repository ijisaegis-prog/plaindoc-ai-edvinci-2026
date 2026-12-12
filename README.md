# PlainDoc — Understand the document, keep the evidence

PlainDoc is a no-account web app for international students and local residents who need to understand housing and public-service notices. It identifies dates, money, duties, consequences and wording worth reviewing; each item keeps the exact source sentence beside it.

## Run

Open `index.html` in a current browser, or serve this folder from any static host. No build step, API key, account, database, paid plan or server is required. The optional PDF reader and photo OCR load the open-source PDF.js and Tesseract.js libraries from public CDNs. Paste text works without them.

Upload `samples/sample_notice.pdf` or select **Load fictional sample** to try the two-page synthetic housing notice. It contains a rent amount, a due date, a required action, a possible late fee and a one-sided entry clause. You can also paste the sample text shown in the app or use your own PDF/photo.

## What the AI does

The app trains a small Multinomial Naive Bayes clause classifier in the browser from synthetic English and Korean examples. It labels document sentences, ranks likely key facts, flags low-confidence results for review and builds a checklist from source-backed clauses. The question finder retrieves matching sentences from the uploaded text and quotes them. If there is no matching sentence, it says the document does not say. This is a transparent lightweight classifier, not an LLM, legal decision or translation model.

English/Korean summaries use a short plain-language phrase layer. Cross-language translation is optional and off by default. Only after the user checks the consent box does PlainDoc send the short summary or question to the free MyMemory translation endpoint; do not send confidential documents. Translation may be inaccurate.

## Privacy and safety

- Text, photos and PDFs remain in the current browser tab; PlainDoc has no document upload endpoint and stores no document between sessions.
- PDF.js and Tesseract.js are downloaded from their public CDNs when needed. The image OCR runs in the browser.
- Translation sends text to an external free service only after opt-in.
- Clear the page to remove the current document text from the app's memory.
- Key facts quote the original. OCR and classification can miss details; verify the document.
- This is not legal, financial, housing or medical advice. Ask a qualified person or official service before acting.

## Verify locally

```sh
npm test
```

The tests cover English/Korean clause classification, source-grounded answers, missing-answer refusal and checklist scope. No contest entry or external submission is performed by the app.

## AI-use disclosure

ChatGPT/Codex and Antigravity assisted with code and review. The app's classifier performs the document sentence labeling; code assistants do not inspect a user's document. The training examples and two-page sample notice are synthetic. Runtime inference occurs in the browser.

## Build window and status

This rebuild is being written during Edvinci AI Hackathon 2026's official coding window. The account's registration and final submission status must be checked on the official page. The current files are a working candidate; the repository, public live link, demo recording and official submission still need their own verification. No prize or income is guaranteed.


import test from "node:test";
import assert from "node:assert/strict";
import { analyze, answerFromDocument, classify, checklistFrom, modelInfo } from "../model.js";

test("local classifier identifies English and Korean clause types", () => {
  assert.equal(classify("The application deadline is December 15").label, "deadline");
  assert.equal(classify("월 임대료는 85만 원입니다").label, "amount");
  assert.equal(classify("You must provide proof of residence").label, "obligation");
  assert.equal(classify("The landlord may enter at any time without notice").label, "risk");
});

test("document answers quote its source and refuses absent facts", () => {
  const rows = analyze("Rent is 850 dollars per month. You must provide proof of residence before moving in.");
  const answer = answerFromDocument("What is the rent?", rows);
  assert.equal(answer.found, true);
  assert.ok(answer.quotes.some(q => q.includes("850 dollars")));
  assert.equal(answerFromDocument("What is the color of the roof?", rows).found, false);
  assert.equal(answerFromDocument("What color is the landlord's car?", analyze("The landlord may enter at any time without notice.")).found, false);
});

test("checklist is limited to dated or action-related clauses", () => {
  const rows = analyze("The office is open Monday through Friday. You must submit proof of residence. Late applications will not be considered.");
  const todo = checklistFrom(rows);
  assert.ok(todo.length >= 1);
  assert.ok(todo.every(x => !x.checked && x.sourceQuote === x.task));
});

test("model disclosure confirms local model and synthetic training examples", () => {
  assert.match(modelInfo.name, /Naive Bayes/);
  assert.equal(modelInfo.documentsLeaveDevice, false);
  assert.ok(modelInfo.trainingExamples >= 50);
});


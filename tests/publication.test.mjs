import test from "node:test";
import assert from "node:assert/strict";
import { publishedReportId } from "../src/lib/publication.ts";

test("only the publishing endpoint's creation receipt confirms a post", () => {
  assert.equal(publishedReportId(201, { reportId: "demo" }), "demo");
  for (const reply of [null, {}, { reportId: "" }, { reportId: " " }, { reportId: 7 }]) {
    assert.throws(() => publishedReportId(201, reply), /Check Community Reports/);
  }
  assert.throws(() => publishedReportId(200, { reportId: "demo" }), /Check Community Reports/);
});

test("older moderation-only replies keep the draft and never imply a post was saved", () => {
  for (const flagged of [true, false]) {
    assert.throws(() => publishedReportId(200, { flagged }), /didn’t save it/);
  }
});

test("resident-facing moderation and quota errors survive the handoff", () => {
  assert.throws(() => publishedReportId(422, { error: "Revise your text." }), /Revise your text/);
  assert.throws(() => publishedReportId(429, { error: "Daily limit reached." }), /Daily limit/);
  assert.throws(() => publishedReportId(503, null), /Check Community Reports/);
});

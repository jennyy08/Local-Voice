const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { reviewReport } = require("./lib/reports");
const originalFetch = global.fetch;
const originalKey = process.env.OPENAI_MOD_KEY;
const report = {
  title: "Crossing", description: "Faded lines", location: "School entrance",
  category: "Roads", lat: 45.4, lng: -75.7,
};
const approved = { flagged: false, category_scores: { violence: 0.001 } };
afterEach(() => {
  global.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.OPENAI_MOD_KEY;
  else process.env.OPENAI_MOD_KEY = originalKey;
});
function mockResult(result) {
  process.env.OPENAI_MOD_KEY = "test-only";
  global.fetch = async () => Response.json({ results: [result] });
}
test("missing credentials, timeouts, non-200s and malformed responses never approve", async () => {
  delete process.env.OPENAI_MOD_KEY;
  await assert.rejects(reviewReport(report), { status: 503 });
  for (const result of [null, {}, { flagged: false }, { ...approved, category_scores: { violence: null } }]) {
    mockResult(result);
    await assert.rejects(reviewReport(report), { status: 503 });
  }
  global.fetch = async () => new Response("", { status: 429 });
  await assert.rejects(reviewReport(report), { status: 503 });
  global.fetch = async () => { throw new Error("timeout"); };
  await assert.rejects(reviewReport(report), /timeout/);
});
test("both provider flags and local threshold block publication", async () => {
  for (const result of [{ ...approved, flagged: true }, { flagged: false, category_scores: { violence: 0.15 } }]) {
    mockResult(result);
    await assert.rejects(reviewReport(report), { status: 422 });
  }
});
test("invalid photo data, oversized files and missing pins are rejected", async () => {
  mockResult(approved);
  for (const imageBase64 of ["data:image/jpeg;base64,YWJj", "data:image/png;base64," + "A".repeat(7000000)]) {
    await assert.rejects(reviewReport({ ...report, imageBase64 }), { status: 400 });
  }
  await assert.rejects(reviewReport({ ...report, lat: null }), { status: 400 });
});
test("only reviewed fields survive, with no client-supplied author, status or image URL", async () => {
  mockResult(approved);
  const result = await reviewReport({ ...report, authorUid: "someone", status: "Resolved", photo: "external" });
  assert.deepEqual(result, { report, photo: null });
});
test("the approved image matches the reviewed JPEG and has no original metadata", async () => {
  const raw = await sharp({ create: { width: 12, height: 15, channels: 3, background: "white" } })
    .withMetadata().png().toBuffer();
  process.env.OPENAI_MOD_KEY = "test-only";
  let input;
  global.fetch = async (_, options) => {
    input = JSON.parse(options.body).input;
    return Response.json({ results: [approved] });
  };
  const result = await reviewReport({ ...report, imageBase64: "data:image/png;base64," + raw.toString("base64") });
  assert.equal(input[0].text, [report.title, report.description, report.location].join("\n\n"));
  assert.equal(input[1].image_url.url, "data:image/jpeg;base64," + result.photo.toString("base64"));
  const metadata = await sharp(result.photo).metadata();
  assert.equal(metadata.format, "jpeg");
  assert.equal(metadata.exif, undefined);
});

import test from "node:test";
import assert from "node:assert/strict";
import { findReports, nearbyReports, requestText } from "../src/lib/reportDiscovery.ts";

const pin = { lat: 45.42, lng: -75.69 };
const report = {
  ...pin, title: "Broken light", description: "Outside café", location: "Bank Street",
  category: "Safety", status: "Open", votes: 2, createdAt: { toDate: () => new Date(2000) },
};
const older = { ...report, title: "Ice", votes: 5, createdAt: { toDate: () => new Date(1000) } };

test("search combines street, title and description across accents and case", () => {
  assert.deepEqual(findReports([older, report], "  CAFE bank LIGHT ", "newest"), [report]);
  assert.deepEqual(findReports([older, report], "Bank park", "newest"), []);
});

test("feed and following can arrive in different orders without changing source arrays", () => {
  const source = Object.freeze([older, report]);
  assert.deepEqual(findReports(source, "", "newest"), [report, older]);
  assert.deepEqual(findReports([report, older], "", "support"), [older, report]);
  assert.deepEqual(findReports([report, older], "", "oldest"), [older, report]);
});

test("suggest up to three closest unresolved reports within 150 metres", () => {
  const reports = [0.002, 0.0013, 0.001, 0.0005, 0].map(offset => ({ ...report, lat: pin.lat + offset }));
  const resolved = { ...report, status: "Resolved" };
  assert.deepEqual(nearbyReports([resolved, ...reports], pin).map(hit => hit.report), reports.slice(2).reverse());
  assert.deepEqual(nearbyReports([resolved, reports[0], { ...report, lat: NaN }], pin), []);
  assert.equal(nearbyReports([reports[1]], pin).length, 1);
});

test("311 text includes only public details and supports a missing street label", () => {
  assert.equal(requestText({ ...report, authorUid: "private" }), "Broken light\n\nBank Street (45.42000, -75.69000)\n\nOutside café");
  assert.equal(requestText({ ...report, location: undefined }), "Broken light\n\n45.42000, -75.69000\n\nOutside café");
});

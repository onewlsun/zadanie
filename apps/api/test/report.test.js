import assert from "node:assert/strict";
import test from "node:test";
import { ReportService } from "../src/reports/report-service.js";

test("aggregated analytics excludes case content", async () => {
  const service = new ReportService({
    getStatusCounts: async () => [
      { status: "ACCEPTED", count: 4 },
      { status: "IN_EXPERTISE", count: 7 },
    ],
  });
  const report = await service.getAggregatedAnalytics("SYSTEM_ADMIN");
  assert.deepEqual(report, [
    { status: "ACCEPTED", count: 4 },
    { status: "IN_EXPERTISE", count: 7 },
  ]);
  assert.equal(JSON.stringify(report).includes("content"), false);
});

test("CSV export is forbidden for expert role", async () => {
  const service = new ReportService({});
  await assert.rejects(
    () => service.exportCsv("EXPERT", [{ id: "1" }]),
    (error) => error.statusCode === 403,
  );
});

test("CSV export escapes quotes", async () => {
  const service = new ReportService({});
  const csv = await service.exportCsv("AUDITOR", [{ name: 'Org "A"' }]);
  assert.match(csv, /"name"/);
  assert.match(csv, /"Org ""A"""/);
});

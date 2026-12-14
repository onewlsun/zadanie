import assert from "node:assert/strict";
import test from "node:test";
import { SearchService } from "../src/search/search-service.js";

test("search rejects short queries", async () => {
  const service = new SearchService({});
  await assert.rejects(
    () => service.search({ organizationId: "org-1", query: "a" }),
    (error) => error.statusCode === 400,
  );
});

test("search requires organization context", async () => {
  const service = new SearchService({});
  await assert.rejects(
    () => service.search({ query: "test" }),
    (error) => error.statusCode === 400,
  );
});

test("search passes organization, types and pagination to store", async () => {
  let received;
  const service = new SearchService({
    search: async (input) => {
      received = input;
      return { items: [], total: 0 };
    },
  });
  await service.search({
    organizationId: "org-1",
    query: "tower",
    types: ["PROJECT", "REMARK"],
    page: 2,
    pageSize: 10,
  });
  assert.equal(received.organizationId, "org-1");
  assert.deepEqual(received.types, ["PROJECT", "REMARK"]);
  assert.equal(received.offset, 10);
  assert.equal(received.limit, 10);
});

test("search rejects unsupported entity type", async () => {
  const service = new SearchService({});
  await assert.rejects(
    () => service.search({
      organizationId: "org-1",
      query: "tower",
      types: ["DOCUMENT_CONTENT"],
    }),
    (error) => error.statusCode === 400,
  );
});

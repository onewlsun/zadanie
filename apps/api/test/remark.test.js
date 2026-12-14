import assert from "node:assert/strict";
import test from "node:test";
import { RemarkStatus, transitionRemark } from "../src/remarks/remark-state-machine.js";
import { RemarkService } from "../src/remarks/remark-service.js";

test("remark allows DRAFTED to SENT", () => {
  assert.equal(
    transitionRemark({ status: RemarkStatus.DRAFTED }, RemarkStatus.SENT).status,
    RemarkStatus.SENT,
  );
});

test("remark rejects invalid transition with 409", () => {
  assert.throws(
    () => transitionRemark({ status: RemarkStatus.DRAFTED }, RemarkStatus.CLOSED),
    (error) => error.statusCode === 409,
  );
});

test("remark messages are append-only", async () => {
  const messages = [];
  const service = new RemarkService({
    appendMessage: async (message) => messages.push(message),
  });
  await service.addMessage({
    organizationId: "org-1", remarkId: "remark-1",
    authorId: "u-1", text: "First response",
  });
  await service.addMessage({
    organizationId: "org-1", remarkId: "remark-1",
    authorId: "u-1", text: "Follow-up",
  });
  assert.deepEqual(messages.map((message) => message.text), ["First response", "Follow-up"]);
});

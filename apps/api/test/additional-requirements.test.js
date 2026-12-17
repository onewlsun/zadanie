import assert from "node:assert/strict";
import test from "node:test";
import { PartyKind, PartyRegistryService } from "../src/organizations/party-registry-service.js";
import { EdsSubjectType } from "../src/auth/eds-auth.js";
import { transitionServiceWorkflow, ServiceWorkflowStatus } from "../src/workflows/service-workflow.js";
import { DocumentAutomationService } from "../src/documents/document-automation-service.js";

test("customer and executor use separate registry entries", async () => {
  const parties = [];
  const service = new PartyRegistryService({ upsert: async (party) => parties.push(party) });
  await service.upsert({
    organizationId: "org-1", kind: PartyKind.CUSTOMER,
    subjectType: EdsSubjectType.LEGAL_ENTITY, subjectId: "BIN-C",
    displayName: "Customer",
  });
  await service.upsert({
    organizationId: "org-1", kind: PartyKind.EXECUTOR,
    subjectType: EdsSubjectType.INDIVIDUAL_ENTREPRENEUR, subjectId: "BIN-E",
    displayName: "Executor",
  });
  assert.deepEqual(parties.map((party) => party.kind), ["CUSTOMER", "EXECUTOR"]);
});

test("workflow moves application through contract and act signing", () => {
  let workflow = { status: ServiceWorkflowStatus.APPLICATION };
  workflow = transitionServiceWorkflow(workflow, ServiceWorkflowStatus.CONTRACT_SIGNING);
  workflow = transitionServiceWorkflow(workflow, ServiceWorkflowStatus.IN_PROGRESS);
  workflow = transitionServiceWorkflow(workflow, ServiceWorkflowStatus.ACT_SIGNING);
  workflow = transitionServiceWorkflow(workflow, ServiceWorkflowStatus.COMPLETED);
  assert.equal(workflow.status, "COMPLETED");
});

test("workflow rejects completed to in-progress transition", () => {
  assert.throws(
    () => transitionServiceWorkflow({ status: "COMPLETED" }, "IN_PROGRESS"),
    (error) => error.statusCode === 409,
  );
});

test("document automation requires configured fields", async () => {
  const service = new DocumentAutomationService({
    findTemplate: async () => ({
      id: "template-contract",
      kind: "CONTRACT",
      requiredFields: ["customerName", "executorName", "price"],
    }),
    createDocument: async () => {},
  });
  await assert.rejects(() => service.generate({
    organizationId: "org-1",
    templateId: "template-contract",
    data: { customerName: "Customer" },
  }), (error) => error.statusCode === 400 && error.missing.length === 2);
});

test("contract automation renders Kazakh before Russian", async () => {
  const service = new DocumentAutomationService({
    findTemplate: async () => ({
      id: "template-contract",
      kind: "CONTRACT",
      requiredFields: ["customerName", "executorName", "price"],
    }),
    createDocument: async () => {},
  });
  const document = await service.generate({
    organizationId: "org-1",
    templateId: "template-contract",
    data: {
      contractNumber: "12/2026",
      customerName: "Customer",
      executorName: "Executor",
      subject: "Works",
      price: "100000",
    },
  });

  assert.deepEqual(document.languageOrder, ["KK", "RU"]);
  assert.match(document.bilingualContent.kk, /ҚАЗАҚША НҰСҚА/);
  assert.match(document.bilingualContent.ru, /РУССКАЯ ВЕРСИЯ/);
});

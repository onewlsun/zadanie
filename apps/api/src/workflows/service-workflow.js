export const ServiceWorkflowStatus = Object.freeze({
  APPLICATION: "APPLICATION",
  CONTRACT_SIGNING: "CONTRACT_SIGNING",
  IN_PROGRESS: "IN_PROGRESS",
  ACT_SIGNING: "ACT_SIGNING",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
});

const transitions = Object.freeze({
  APPLICATION: ["CONTRACT_SIGNING", "CANCELLED"],
  CONTRACT_SIGNING: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["ACT_SIGNING", "CANCELLED"],
  ACT_SIGNING: ["COMPLETED", "IN_PROGRESS", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
});

export function transitionServiceWorkflow(workflow, nextStatus) {
  if (!transitions[workflow.status]?.includes(nextStatus)) {
    throw Object.assign(new Error("Invalid service workflow transition"), { statusCode: 409 });
  }
  return { ...workflow, status: nextStatus, updatedAt: new Date().toISOString() };
}

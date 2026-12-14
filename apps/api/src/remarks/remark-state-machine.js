export const RemarkStatus = Object.freeze({
  DRAFTED: "DRAFTED",
  SENT: "SENT",
  ANSWERED: "ANSWERED",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  CLOSED: "CLOSED",
});

const AllowedTransitions = Object.freeze({
  DRAFTED: ["SENT"],
  SENT: ["ANSWERED", "REJECTED"],
  ANSWERED: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["CLOSED"],
  REJECTED: ["CLOSED"],
  CLOSED: [],
});

export function transitionRemark(remark, nextStatus) {
  if (!AllowedTransitions[remark.status]?.includes(nextStatus)) {
    throw Object.assign(new Error("Invalid remark status transition"), { statusCode: 409 });
  }
  return { ...remark, status: nextStatus };
}

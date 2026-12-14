export const Roles = Object.freeze({
  SYSTEM_ADMIN: "SYSTEM_ADMIN",
  ORG_ADMIN: "ORG_ADMIN",
  GROUP_LEAD: "GROUP_LEAD",
  EXPERT: "EXPERT",
  SIGNER: "SIGNER",
  APPLICANT: "APPLICANT",
  AUDITOR: "AUDITOR",
  SUPPORT: "SUPPORT",
});

export const RolePermissions = Object.freeze({
  [Roles.SYSTEM_ADMIN]: Object.freeze([
    "organization.read",
    "organization.settings.update",
    "organization.account.manage",
    "organization.availability.manage",
  ]),
  [Roles.ORG_ADMIN]: Object.freeze([
    "organization.read",
    "organization.requisites.update",
    "user.manage",
    "role.manage",
  ]),
  [Roles.GROUP_LEAD]: Object.freeze([
    "case.read.assigned",
    "case.assign.experts",
    "case.section.distribute",
    "case.deadline.manage",
  ]),
  [Roles.EXPERT]: Object.freeze([
    "case.read.assigned",
    "section.read.assigned",
    "remark.create",
    "remark.answer.review",
  ]),
  [Roles.SIGNER]: Object.freeze([
    "conclusion.read.assigned",
    "conclusion.verify",
    "conclusion.sign",
  ]),
  [Roles.APPLICANT]: Object.freeze([
    "project.read.own",
    "project.create",
    "project.submit",
    "document.upload",
    "remark.answer",
  ]),
  [Roles.AUDITOR]: Object.freeze([
    "audit.read.allowed",
  ]),
  [Roles.SUPPORT]: Object.freeze([
    "support.chat.read",
    "support.chat.answer",
    "support.technical.manage",
  ]),
});

export function hasPermission(role, permission) {
  return RolePermissions[role]?.includes(permission) ?? false;
}

export function requireRoleMembership(role, allowedRoles) {
  if (!allowedRoles.includes(role)) {
    const error = new Error("Forbidden");
    error.statusCode = 403;
    throw error;
  }
}

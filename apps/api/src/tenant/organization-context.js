export function getOrganizationContext(request) {
  const headerOrganizationId =
    request.headers?.["x-organization-id"] ??
    request.headers?.["X-Organization-ID"];

  const tokenOrganizationId = request.auth?.membershipOrganizationId;
  if (!headerOrganizationId && !tokenOrganizationId) {
    const error = new Error("Organization context is required");
    error.statusCode = 400;
    throw error;
  }

  const organizationId = headerOrganizationId ?? tokenOrganizationId;
  if (tokenOrganizationId && headerOrganizationId && tokenOrganizationId !== headerOrganizationId) {
    const error = new Error("Organization context does not match the membership");
    error.statusCode = 403;
    throw error;
  }

  return organizationId;
}

export async function setOrganizationContext(client, organizationId) {
  if (!organizationId || typeof organizationId !== "string") {
    const error = new Error("Organization context is required");
    error.statusCode = 400;
    throw error;
  }

  await client.query(
    "SELECT set_config('app.current_org', $1, true)",
    [organizationId],
  );
}

export class OrganizationScopedRepository {
  constructor(client) {
    this.client = client;
  }

  async findMany(table, organizationId, whereSql = "", parameters = []) {
    if (!organizationId) {
      throw new Error("Organization ID is required");
    }
    if (!/^[a-z_][a-z0-9_]*$/i.test(table)) {
      throw new Error("Invalid table name");
    }

    const suffix = whereSql ? ` AND ${whereSql}` : "";
    return this.client.query(
      `SELECT * FROM "${table}" WHERE "organization_id" = $1${suffix}`,
      [organizationId, ...parameters],
    );
  }
}

export class ReportService {
  constructor(store) {
    this.store = store;
  }

  async getAggregatedAnalytics(requestingRole) {
    if (requestingRole !== "AUDITOR" && requestingRole !== "SYSTEM_ADMIN") {
      throw Object.assign(new Error("Aggregated analytics is not permitted"), { statusCode: 403 });
    }
    const rows = await this.store.getStatusCounts();
    return rows.map((row) => ({
      status: row.status,
      count: row.count,
    }));
  }

  async exportCsv(role, rows) {
    if (!["SYSTEM_ADMIN", "ORG_ADMIN", "AUDITOR"].includes(role)) {
      throw Object.assign(new Error("Export is not permitted"), { statusCode: 403 });
    }
    if (!Array.isArray(rows) || rows.length === 0) {
      return "";
    }
    const columns = Object.keys(rows[0]);
    const escape = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`;
    return [
      columns.map(escape).join(","),
      ...rows.map((row) => columns.map((column) => escape(row[column])).join(",")),
    ].join("\n");
  }
}

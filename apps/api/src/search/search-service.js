const DEFAULT_TYPES = Object.freeze([
  "PROJECT",
  "EXPERT_CASE",
  "REMARK",
  "CONCLUSION",
  "CUSTOMER",
  "EXECUTOR",
]);

export class SearchService {
  constructor(store) {
    this.store = store;
  }

  async search(input) {
    const query = input.query?.trim();
    if (!query || query.length < 2) {
      throw Object.assign(new Error("Search query must contain at least 2 characters"), { statusCode: 400 });
    }
    if (!input.organizationId) {
      throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    }

    const page = Number.isInteger(input.page) && input.page > 0 ? input.page : 1;
    const pageSize =
      Number.isInteger(input.pageSize) && input.pageSize > 0
        ? Math.min(input.pageSize, 100)
        : 20;
    const types = input.types?.length
      ? input.types.filter((type) => DEFAULT_TYPES.includes(type))
      : [...DEFAULT_TYPES];

    if (input.types?.length && types.length === 0) {
      throw Object.assign(new Error("Unsupported search entity type"), { statusCode: 400 });
    }

    return this.store.search({
      organizationId: input.organizationId,
      query,
      types,
      offset: (page - 1) * pageSize,
      limit: pageSize,
    });
  }
}

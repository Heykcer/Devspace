// Standardized query-string parser & Sequelize pagination helper

/**
 * @param {URLSearchParams} searchParams
 * @param {{ defaultLimit?: number, maxLimit?: number, allowedSorts?: string[], defaultSort?: string }} options
 */
export function getPaginationParams(searchParams, options = {}) {
  const {
    defaultLimit = 20,
    maxLimit = 100,
    allowedSorts = ["createdAt", "updatedAt"],
    defaultSort = "createdAt",
  } = options;

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const rawLimit = parseInt(searchParams.get("limit") || String(defaultLimit), 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;

  const search = (searchParams.get("search") || "").trim().slice(0, 120);
  const rawSort = searchParams.get("sort") || defaultSort;
  const sort = allowedSorts.includes(rawSort) ? rawSort : defaultSort;
  const orderDir = (searchParams.get("order") || "DESC").toUpperCase() === "ASC" ? "ASC" : "DESC";

  return { page, limit, offset, search, sort, order: [[sort, orderDir]] };
}

export function paginatedResponse({ rows, count, page, limit }) {
  const totalPages = Math.max(1, Math.ceil(count / limit));
  return {
    data: rows,
    pagination: {
      total: count,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

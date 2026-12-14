/** Page count for a paginated list; an empty result still reports one page. */
export function totalPages(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || !Number.isFinite(pageSize) || pageSize <= 0 || total <= 0) {
    return 1;
  }
  return Math.ceil(total / pageSize);
}

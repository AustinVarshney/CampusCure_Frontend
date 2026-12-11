export const DEFAULT_PAGE_SIZE = 10;

export const getPageItems = <T,>(
  items: T[],
  page: number,
  pageSize = DEFAULT_PAGE_SIZE,
): { items: T[]; currentPage: number; total: number } => {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    currentPage,
    total: items.length,
  };
};

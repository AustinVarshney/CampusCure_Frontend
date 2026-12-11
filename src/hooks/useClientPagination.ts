import { useMemo, useState } from 'react';
import { getPageItems } from '@/lib/pagination';

export const useClientPagination = <T,>(items: T[], resetKey?: string) => {
  const [pageState, setPageState] = useState({ page: 1, resetKey });
  if (pageState.resetKey !== resetKey) {
    setPageState({ page: 1, resetKey });
  }
  const page = pageState.resetKey === resetKey ? pageState.page : 1;
  const setPage = (nextPage: number) => setPageState({ page: nextPage, resetKey });

  const result = useMemo(() => getPageItems(items, page), [items, page]);

  return {
    ...result,
    setPage,
  };
};

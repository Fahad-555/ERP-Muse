import { useCallback, useState } from 'react';

export interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  setPage: (page: number) => void;
  setTotal: (total: number) => void;
  reset: () => void;
}

export function usePagination(initialLimit = 10): PaginationState {
  const [page, setPageState] = useState(1);
  const [limit] = useState(initialLimit);
  const [total, setTotalState] = useState(0);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const setPage = useCallback(
    (next: number) => {
      setPageState(Math.min(Math.max(1, next), totalPages));
    },
    [totalPages],
  );

  const setTotal = useCallback((value: number) => setTotalState(value), []);

  const reset = useCallback(() => {
    setPageState(1);
    setTotalState(0);
  }, []);

  return { page, limit, total, totalPages, setPage, setTotal, reset };
}

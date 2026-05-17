import { useState, useEffect, useCallback } from 'react';

/**
 * Generic data-fetching hook with loading, error, and refetch support.
 *
 * @param {Function} fetchFn  – Async function that returns the API response.
 * @param {Array}    deps     – Dependency array (re-fetches when deps change).
 * @param {Object}   options  – { immediate: true } to skip auto-fetch.
 */
export default function useFetch(fetchFn, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFn();
      setData(result?.data ?? result);
      return result;
    } catch (err) {
      setError(err.message || 'Something went wrong');
      return null;
    } finally {
      setLoading(false);
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (immediate) execute();
  }, [execute, immediate]);

  return { data, loading, error, refetch: execute, setData };
}

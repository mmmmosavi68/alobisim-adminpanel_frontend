import { useCallback, useEffect, useRef, useState } from "react";

export interface RemoteDataState<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  failed: boolean;
  reload: () => void;
}

type FetchResult<T> = {
  token: string;
  data?: T;
  error?: unknown;
  hasError: boolean;
};

export function useRemoteData<T>(
  key: string | null,
  fetcher: (signal: AbortSignal) => Promise<T>,
): RemoteDataState<T> {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<FetchResult<T> | null>(null);

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const reload = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const requestToken = key === null ? null : `${key}::${version}`;

  useEffect(() => {
    if (requestToken === null) return;

    const controller = new AbortController();

    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult({ token: requestToken, data, hasError: false });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResult({ token: requestToken, error, hasError: true });
      });

    return () => controller.abort();
  }, [requestToken]);

  const loading = requestToken !== null && result?.token !== requestToken;
  const failed = requestToken !== null && !loading && Boolean(result?.hasError);

  return {
    data: result?.data,
    error: result?.error,
    loading,
    failed,
    reload,
  };
}

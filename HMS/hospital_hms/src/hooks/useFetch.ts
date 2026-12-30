import { useCallback, useEffect, useRef, useState } from "react";
import axiosInstance from "../utils/axiosInstance";

interface UseFetchOptions {
  enabled?: boolean;
  retries?: number;
}

const useFetch = <T,>(
  url: string,
  options: UseFetchOptions = {}
) => {
  const { enabled = true, retries = 1 } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const retryCount = useRef(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    retryCount.current = 0;

    const execute = async () => {
      try {console.log("USEFETCH URL:", url);
        const response = await axiosInstance.get<T>(url);
        setData(response.data);
      } catch (err: any) {
        if (retryCount.current < retries) {
          retryCount.current += 1;
          await execute();
        } else {
          setError(
            err?.response?.data?.message ||
            err.message ||
            "Something went wrong"
          );
        }
      } finally {
        setLoading(false);
      }
    };

    await execute();
  }, [url, retries]);

  useEffect(() => {
    if (enabled) {
      fetchData();
    }
  }, [fetchData, enabled]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
};

export default useFetch;

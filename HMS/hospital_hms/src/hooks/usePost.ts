import { useState } from "react";
import axiosInstance from "../utils/axiosInstance";
import { toast } from "react-hot-toast";

const usePost = <T, B = any>(url: string) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const postData = async (body: B) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.post<T>(url, body);
      setData(response.data);
      toast.success("Data Added Successfully");
      return response.data;
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Request failed"
      );
      toast.error("Failed to add data"); 
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { postData, data, loading, error };
};

export default usePost;

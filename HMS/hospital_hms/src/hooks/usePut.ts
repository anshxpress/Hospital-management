import { useState } from "react";
import axiosInstance from "../utils/axiosInstance";
// import { toast } from "react-toastify";

const usePut = <T, B = any>(url: string) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateData = async (body: B) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.put<T>(url, body);
      setData(response.data);
      // toast.success("Data Updated Successfully");
      return response.data;
    } catch (err: any) {
      // toast.error("Failed to update data");
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Update failed"
      );
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { updateData, data, loading, error };
};

export default usePut;

import { useState } from "react";
import axiosInstance from "../utils/axiosInstance";
// import { toast } from "react-toastify";


const useDelete = <T,>() => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteData = async (url: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.delete<T>(url);
      // toast.success("Data Deleted Successfully");
      return response.data;
    } catch (err: any) {
      // toast.error("Failed to delete data");
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Delete failed"
      );
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { deleteData, loading, error };
};

export default useDelete;

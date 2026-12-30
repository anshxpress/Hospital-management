import axios from "axios";

export const baseURL = import.meta.env.VITE_API_BASE_URL //|| "http://localhost:4000/";

const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  // timeout: 10000,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;    
    }
    return config;
  },
  (error) => {
    console.error("Request Error:", error);
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ERR_CANCELED") {
      console.log("Request canceled:", error.message);
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      console.warn("Unauthorized: clearing token...");
      localStorage.removeItem("token");
      localStorage.removeItem("userType");
      window.location.href = "/login";
    }

    console.error("Response Error:", error);
    return Promise.reject(error);
  }
);

export default axiosInstance;
import axios from '@/utils/axiosInstance'


export const otService = {
  getAllOTs: async () => {
    const response = await axios.get(`/ots`);
    return response.data;
  },
  getOTById: async (id: number | string) => {
    const response = await axios.get(`/ots/${id}`);
    return response.data;
  },
  createOT: async (otData: { ot_name: string; location?: string; status?: string }) => {
    const response = await axios.post(`/ots`, otData);
    return response.data;
  },
  updateOT: async (id: number | string, otData: any) => {
    const response = await axios.put(`/ots/${id}`, otData);
    return response.data;
  },
  deleteOT: async (id: number | string) => {
    const response = await axios.delete(`/ots/${id}`);
    return response.data;
  }
};

import axios from 'axios';

const API_URL = 'http://localhost:4000'; // Based on backend app.js port

export const otService = {
  getAllOTs: async () => {
    const response = await axios.get(`${API_URL}/ots`);
    return response.data;
  },
  getOTById: async (id: number | string) => {
    const response = await axios.get(`${API_URL}/ots/${id}`);
    return response.data;
  },
  createOT: async (otData: { ot_name: string; location?: string; status?: string }) => {
    const response = await axios.post(`${API_URL}/ots`, otData);
    return response.data;
  },
  updateOT: async (id: number | string, otData: any) => {
    const response = await axios.put(`${API_URL}/ots/${id}`, otData);
    return response.data;
  },
  deleteOT: async (id: number | string) => {
    const response = await axios.delete(`${API_URL}/ots/${id}`);
    return response.data;
  }
};

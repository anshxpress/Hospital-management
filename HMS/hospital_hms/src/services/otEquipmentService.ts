import axios from 'axios';

const API_URL = 'http://localhost:4000'; // Based on backend app.js port

export const otEquipmentService = {
  getAllEquipments: async () => {
    const response = await axios.get(`${API_URL}/ot-equipments`);
    return response.data;
  },
  getEquipmentById: async (id: number | string) => {
    const response = await axios.get(`${API_URL}/ot-equipments/${id}`);
    return response.data;
  },
  createEquipment: async (eqData: { equipment_name: string; ot_id?: number | null; ot_condition?: string; status?: string }) => {
    const response = await axios.post(`${API_URL}/ot-equipments`, eqData);
    return response.data;
  },
  updateEquipment: async (id: number | string, eqData: any) => {
    const response = await axios.put(`${API_URL}/ot-equipments/${id}`, eqData);
    return response.data;
  },
  deleteEquipment: async (id: number | string) => {
    const response = await axios.delete(`${API_URL}/ot-equipments/${id}`);
    return response.data;
  }
};

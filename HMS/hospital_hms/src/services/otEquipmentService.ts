import axios from '@/utils/axiosInstance'


export const otEquipmentService = {
  getAllEquipments: async () => {
    const response = await axios.get(`/ot-equipments`);
    return response.data;
  },
  getEquipmentById: async (id: number | string) => {
    const response = await axios.get(`/ot-equipments/${id}`);
    return response.data;
  },
  createEquipment: async (eqData: { equipment_name: string; ot_id?: number | null; ot_condition?: string; status?: string }) => {
    const response = await axios.post(`/ot-equipments`, eqData);
    return response.data;
  },
  updateEquipment: async (id: number | string, eqData: any) => {
    const response = await axios.put(`/ot-equipments/${id}`, eqData);
    return response.data;
  },
  deleteEquipment: async (id: number | string) => {
    const response = await axios.delete(`/ot-equipments/${id}`);
    return response.data;
  }
};

import axios from 'axios';
import { Doctor } from '../types';

const API_URL = 'http://localhost:4000/api/admindoctors';

export const doctorService = {
  getDoctors: async (): Promise<Doctor[]> => {
    const response = await axios.get(`${API_URL}`);
    return response.data.data || [];
  },

  getDoctorById: async (id: string): Promise<Doctor | undefined> => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data.data;
  },

  createDoctor: async (doctorData: Omit<Doctor, 'id'>): Promise<Doctor> => {
    const response = await axios.post(`${API_URL}`, doctorData);
    return response.data.data;
  },

  updateDoctor: async (id: string, updates: Partial<Doctor>): Promise<Doctor | undefined> => {
    const response = await axios.put(`${API_URL}/${id}`, updates);
    return response.data.data;
  },

  deleteDoctor: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/${id}`);
  }
};

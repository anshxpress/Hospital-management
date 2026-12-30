import axios from 'axios';
import { Appointment } from '../types';

const API_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:4000/api';

export interface CreateAppointmentDto {
  patient_id?: string;
  patientId?: string;
  doctor_id?: string;
  doctorId?: string;
  date: string;
  time: string;
  type?: Appointment['type'];
  notes?: string;
}

export const appointmentService = {
  getAllAppointments: async (): Promise<{ data: Appointment[] }> => {
    const response = await axios.get(`${API_URL}/appointments`);
    return response.data;
  },

  getDashboardStats: async () => {
    const response = await axios.get(`${API_URL}/appointments/stats`);
    return response.data;
  },

  getAppointmentById: async (id: string): Promise<{ data: Appointment }> => {
    const response = await axios.get(`${API_URL}/appointments/${id}`);
    return response.data;
  },

  createAppointment: async (appointmentData: any): Promise<{ data: Appointment }> => {
    const response = await axios.post(`${API_URL}/appointments`, appointmentData);
    return response.data;
  },

  updateAppointment: async (id: string, appointmentData: any): Promise<{ data: Appointment }> => {
    const response = await axios.put(`${API_URL}/appointments/${id}`, appointmentData);
    return response.data;
  },

  updateStatus: async (id: string, status: string): Promise<{ data: Appointment }> => {
    const response = await axios.patch(`${API_URL}/appointments/${id}/status`, { status });
    return response.data;
  },

  deleteAppointment: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/appointments/${id}`);
  }
};


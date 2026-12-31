import axios from '@/utils/axiosInstance'
import { Appointment } from '../types';

const API_URL = '/api'

export interface CreateAppointmentDto {
  patient_id: string;
  doctor_id: string;
  date: string;
  time: string;
  type?: Appointment['type'];
  notes?: string;
}

export const appointmentService = {
  getAllAppointments: async (range = "upcoming"): Promise<{ data: Appointment[] }> => {
    const response = await axios.get(`${API_URL}/appointments`, { params: { range } });
    return response.data;
  },

  getSlots: async (doctor_id: string, date: string, exclude?: string, patient_id?: string): Promise<string[]> => {
    const res = await axios.get('/api/appointments/slots', { params: { doctor_id, date, exclude, patient_id:patient_id || undefined } })
    return res.data.data
  },

  getDashboardStats: async () => {
    const response = await axios.get(`${API_URL}/appointments/stats`);
    return response.data;
  },

  getAppointmentById: async (id: string): Promise<{ data: Appointment }> => {
    const response = await axios.get(`${API_URL}/appointments/${id}`);
    return response.data;
  },

  createAppointment: async (appointmentData: CreateAppointmentDto): Promise<{ data: Pick<Appointment,'id' | 'token'> }> => {
    const response = await axios.post(`${API_URL}/appointments`, appointmentData);
    return response.data;
  },

  updateAppointment: async (id: string, appointmentData: CreateAppointmentDto): Promise<{ data: Pick<Appointment,'id' | 'token'> }> => {
    const response = await axios.put(`${API_URL}/appointments/${id}`, appointmentData);
    return response.data;
  },

  updateStatus: async (id: string, status: Appointment['status']): Promise<{ success: true, message: string }> => {
    const response = await axios.patch(`${API_URL}/appointments/${id}/status`, { status });
    return response.data;
  },

  deleteAppointment: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/appointments/${id}`);
  }
};


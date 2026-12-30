import { Invoice } from '../types';
import axiosInstance from '../utils/axiosInstance';

const API_BASE_URL = '/api/billing';

export const billingService = {
  getInvoices: async () => {
    const response = await axiosInstance.get(API_BASE_URL);
    return response.data;
  },
  
  getInvoiceById: async (id: string | number) => {
    const response = await axiosInstance.get(`${API_BASE_URL}/${id}`);
    return response.data;
  },
  
  createInvoice: async (invoiceData: Partial<Invoice>) => {
    const response = await axiosInstance.post(API_BASE_URL, invoiceData);
    return response.data;
  },
  
  updateInvoice: async (id: string | number, data: Partial<Invoice>) => {
    const response = await axiosInstance.put(`${API_BASE_URL}/${id}`, data);
    return response.data;
  },
  
  deleteInvoice: async (id: string | number) => {
    const response = await axiosInstance.delete(`${API_BASE_URL}/${id}`);
    return response.data;
  }
};

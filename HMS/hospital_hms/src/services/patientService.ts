import axios from '@/utils/axiosInstance'

const API_URL = '/patients';

export const patientService = {
  getAllPatients: async () => {
    const response = await axios.get(`${API_URL}/allpatients`);
    // Map patient_id to id and full_name to name for frontend compatibility
    const mappedData = (response.data || []).map((p: any) => ({
      ...p,
      id: p.patient_id,
      name: p.full_name,
      phone: p.mobile
    }));
    return { data: mappedData };
  },

  getPatientById: async (id: string) => {
    const response = await axios.get(`${API_URL}/viewpatient/${id}`);
    const p = response.data;
    return { 
      data: { 
        ...p, 
        id: p.patient_id, 
        name: p.full_name,
        phone: p.mobile
      } 
    };
  },

  createPatient: async (patientData: any) => {
    // Map frontend fields to backend expected fields
    const payload = {
      full_name: patientData.name,
      mobile: patientData.phone,
      email: patientData.email,
      gender: patientData.gender || 'Unknown',
      date_of_birth: patientData.date_of_birth || null
    };
    const response = await axios.post(`${API_URL}/add_patients`, payload);
    return response.data;
  },

  updatePatient: async (id: string, patientData: any) => {
    const response = await axios.put(`${API_URL}/updatepatient/${id}`, patientData);
    return response.data;
  },

  deletePatient: async (id: string) => {
    const response = await axios.delete(`${API_URL}/removepatient/${id}`);
    return response.data;
  }
};

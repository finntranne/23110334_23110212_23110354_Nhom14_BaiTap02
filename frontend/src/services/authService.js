import axios from 'axios';

// Thay đổi URL port 8080 (hoặc port bạn đang chạy backend)
const API_URL = 'http://localhost:3000/api'; 

export const loginApi = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/login`, { email, password });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error('Network Error');
  }
};
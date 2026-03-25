import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60s — AI generation can take time
});

export async function uploadCSV(file) {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post('/api/upload-csv', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function generateMessages(customers, businessName = 'Our Business') {
  const { data } = await api.post('/api/generate-messages', {
    customers,
    businessName,
  });
  return data.messages; // string[]
}

export async function sendSMS(recipients, message) {
  const { data } = await api.post('/api/send-sms', { recipients, message });
  return data;
}

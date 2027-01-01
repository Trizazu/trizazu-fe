import axios, { AxiosError } from 'axios';
import { API_ENDPOINTS } from './endpoints';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string | string[];
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export const httpClient = axios.create({
  baseURL: '/api/bff',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string | string[] }>) => {
    const status = error.response?.status ?? 500;
    const url = error.config?.url ?? '';
    const isAuthRoute =
      url.includes(API_ENDPOINTS.auth.login) || url.includes(API_ENDPOINTS.auth.refresh);

    if (status === 401 && !isAuthRoute && typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/pay/') && !path.startsWith('/receipt/')) {
        window.location.replace('/login');
      }
    }

    const rawMsg = error.response?.data?.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : typeof rawMsg === 'string'
        ? rawMsg
        : error.message || 'Unexpected error';

    return Promise.reject(new ApiClientError(message, status));
  },
);

export async function unwrap<T>(promise: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const res = await promise;
  return res.data.data;
}

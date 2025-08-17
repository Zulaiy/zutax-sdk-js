import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { config } from '../config/index.js';

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  statusCode?: number;
}

export class APIError extends Error {
  statusCode?: number;
  response?: any;

  constructor(message: string, statusCode?: number, response?: any) {
    super(message);
    this.name = 'APIError';
    if (statusCode) {
      this.statusCode = statusCode;
    }
    this.response = response;
  }
}

export class FIRSAPIClient {
  private static instance: FIRSAPIClient;
  private axiosInstance: AxiosInstance;
  private retryCount: Map<string, number> = new Map();

  private constructor() {
    const firsConfig = config.getConfig();
    
    this.axiosInstance = axios.create({
      baseURL: firsConfig.baseUrl,
      timeout: firsConfig.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-api-key': firsConfig.apiKey,
        'x-api-secret': firsConfig.apiSecret
      }
    });

    this.setupInterceptors();
  }

  static getInstance(): FIRSAPIClient {
    if (!FIRSAPIClient.instance) {
      FIRSAPIClient.instance = new FIRSAPIClient();
    }
    return FIRSAPIClient.instance;
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config) => {
        console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('[API Request Error]', error.message);
        return Promise.reject(error);
      }
    );

    // Response interceptor with retry logic
    this.axiosInstance.interceptors.response.use(
      (response) => {
        console.log(`[API Response] ${response.status} ${response.config.url}`);
        this.retryCount.delete(response.config.url || '');
        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
        const url = originalRequest?.url || '';
        const firsConfig = config.getConfig();

        // Get current retry count
        const currentRetryCount = this.retryCount.get(url) || 0;

        // Check if we should retry
        if (
          error.response?.status === 503 || 
          error.response?.status === 429 ||
          error.code === 'ECONNABORTED' ||
          error.code === 'ETIMEDOUT'
        ) {
          if (currentRetryCount < firsConfig.maxRetries && !originalRequest._retry) {
            originalRequest._retry = true;
            this.retryCount.set(url, currentRetryCount + 1);

            // Exponential backoff
            const delay = firsConfig.retryDelay * Math.pow(2, currentRetryCount);
            console.log(`[API Retry] Attempt ${currentRetryCount + 1} after ${delay}ms`);
            
            await new Promise(resolve => setTimeout(resolve, delay));
            return this.axiosInstance(originalRequest);
          }
        }

        this.retryCount.delete(url);
        console.error(`[API Error] ${error.response?.status} ${url}`, error.message);
        return Promise.reject(error);
      }
    );
  }

  async get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<APIResponse<T>> {
    try {
      const response = await this.axiosInstance.get<T>(endpoint, config);
      return {
        success: true,
        data: response.data,
        statusCode: response.status
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async post<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<APIResponse<T>> {
    try {
      const response = await this.axiosInstance.post<T>(endpoint, data, config);
      return {
        success: true,
        data: response.data,
        statusCode: response.status
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async put<T = any>(endpoint: string, data?: any, config?: AxiosRequestConfig): Promise<APIResponse<T>> {
    try {
      const response = await this.axiosInstance.put<T>(endpoint, data, config);
      return {
        success: true,
        data: response.data,
        statusCode: response.status
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  async delete<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<APIResponse<T>> {
    try {
      const response = await this.axiosInstance.delete<T>(endpoint, config);
      return {
        success: true,
        data: response.data,
        statusCode: response.status
      };
    } catch (error) {
      return this.handleError(error);
    }
  }

  private handleError(error: any): APIResponse {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const response: APIResponse = {
        success: false,
        error: axiosError.message,
        message: (axiosError.response?.data as any)?.message || 'An error occurred',
      };
      if (axiosError.response?.status) {
        response.statusCode = axiosError.response.status;
      }
      return response;
    }

    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      message: 'An unexpected error occurred'
    };
  }

  updateHeaders(headers: Record<string, string>): void {
    Object.assign(this.axiosInstance.defaults.headers.common, headers);
  }

  setAuthCredentials(apiKey: string, apiSecret: string): void {
    this.updateHeaders({
      'x-api-key': apiKey,
      'x-api-secret': apiSecret
    });
  }
}

export const apiClient = FIRSAPIClient.getInstance();
export default apiClient;
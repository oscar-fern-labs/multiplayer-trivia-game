import axios from 'axios';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  CreateLobbyRequest,
  JoinLobbyRequest,
  Lobby,
  PromptValidationRequest,
  PromptValidationResponse,
  PromptSuggestionsRequest,
  PromptSuggestionsResponse,
} from '../types';

const BASE_URL = 'https://trivia-backend-morphvm-oe7bhhch.http.cloud.morph.so';

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post('/api/auth/register', data);
    return response.data;
  },
};

// Lobby endpoints
export const lobbyAPI = {
  create: async (data: CreateLobbyRequest): Promise<Lobby> => {
    const response = await api.post('/api/lobbies/create', data);
    return response.data;
  },

  join: async (data: JoinLobbyRequest): Promise<Lobby> => {
    const response = await api.post('/api/lobbies/join', data);
    return response.data;
  },

  get: async (id: string): Promise<Lobby> => {
    const response = await api.get(`/api/lobbies/${id}`);
    return response.data;
  },
};

// Prompt endpoints
export const promptAPI = {
  validate: async (data: PromptValidationRequest): Promise<PromptValidationResponse> => {
    const response = await api.post('/api/prompts/validate', data);
    return response.data;
  },

  getSuggestions: async (data: PromptSuggestionsRequest): Promise<PromptSuggestionsResponse> => {
    const response = await api.post('/api/prompts/suggestions', data);
    return response.data;
  },
};

// Health check
export const healthCheck = async (): Promise<{ status: string }> => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
export { BASE_URL };

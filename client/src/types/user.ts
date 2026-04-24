export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  rating: number;
  role: 'user' | 'admin';
  contestsCreated?: string[];
  contestsParticipated?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
  };
}
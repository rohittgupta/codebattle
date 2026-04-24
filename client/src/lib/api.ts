import { CreateContestData } from "@/types/contest";
import { CreateProblemData, Problem } from "@/types/problem";
import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Send cookies with every request
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15 second timeout
});

// ===== REQUEST INTERCEPTOR =====

api.interceptors.request.use(
  // (response) => {
  //   return response.data; // Return only the data, not the full axios response
  // },
  (config) => {
    // CSRF token — read from cookie and send in header
    const csrfToken = getCookie("x-csrf-token");
    if (csrfToken && config.method !== "get") {
      config.headers["x-csrf-token"] = csrfToken;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// ===== RESPONSE INTERCEPTOR =====
api.interceptors.response.use(
  (response) => {
    return response.data; // Return only the data, not the full axios response
  },
  (error) => {
    const message =
      error.response?.data?.message || error.message || "Something went wrong";

    // If 401, clear auth state (handled by store)
    if (error.response?.status === 401) {
      // Will be handled by the auth store
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      }
    }

    return Promise.reject({
      message,
      statusCode: error.response?.status || 500,
      errors: error.response?.data?.errors || [],
    });
  },
);

// Helper to read cookies
function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

// ===== AUTH API =====
export const authAPI = {
  register: (data: {
    username: string;
    email: string;
    password: string;
    displayName: string;
  }) => api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  getMe: () => api.get("/auth/me"),
  getCsrfToken: () => api.get("/auth/csrf-token"),
};

// ===== CONTEST API =====
export const contestAPI = {
  getAll: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get("/contests", { params }),
  getById: (identifier: string) => api.get(`/contests/${identifier}`),
  create: (data: CreateContestData) => api.post("/contests", data),
  update: (id: string, data: Partial<CreateContestData>) =>
    api.put(`/contests/${id}`, data),
  delete: (id: string) => api.delete(`/contests/${id}`),
  register: (id: string) => api.post(`/contests/${id}/register`),
  joinPrivate: (inviteCode: string) =>
    api.post("/contests/join-private", { inviteCode }),
  getParticipants: (id: string) => api.get(`/contests/${id}/participants`),
  getMyContests: () => api.get("/contests/my/all"),
};

// ===== PROBLEM API =====
export const problemAPI = {
  getAll: (contestId: string) => api.get(`/problems/${contestId}`),
  getById: (contestId: string, problemId: string) =>
    api.get(`/problems/${contestId}/${problemId}`),
  create: (contestId: string, data: CreateProblemData) =>
    api.post(`/problems/${contestId}`, data),
  update: (
    contestId: string,
    problemId: string,
    data: Partial<CreateProblemData>,
  ) => api.put(`/problems/${contestId}/${problemId}`, data),
  delete: (contestId: string, problemId: string) =>
    api.delete(`/problems/${contestId}/${problemId}`),
};

// ===== SUBMISSION API =====
export const submissionAPI = {
  submit: (data: {
    contestId: string;
    problemId: string;
    code: string;
    language: string;
  }) => api.post("/submissions", data),
  getMy: (contestId: string) => api.get(`/submissions/my/${contestId}`),
  getById: (id: string) => api.get(`/submissions/${id}`),
};

// ===== LEADERBOARD API =====
export const leaderboardAPI = {
  get: (contestId: string) => api.get(`/leaderboard/${contestId}`),
  getMyRank: (contestId: string) =>
    api.get(`/leaderboard/${contestId}/my-rank`),
};

// ===== ADMIN API =====
export const adminAPI = {
  getStats: (contestId: string) => api.get(`/admin/${contestId}/stats`),
  getActivity: (contestId: string, params?: { type?: string; page?: number }) =>
    api.get(`/admin/${contestId}/activity`, { params }),
  getUsers: (contestId: string) => api.get(`/admin/${contestId}/users`),
  getUserActivity: (contestId: string, userId: string) =>
    api.get(`/admin/${contestId}/users/${userId}`),
  flagUser: (contestId: string, userId: string, reason: string) =>
    api.post(`/admin/${contestId}/flag/${userId}`, { reason }),
};

// ===== PROCTORING API =====
export const proctoringAPI = {
  logWarning: (data: { contestId: string; violationType: string }) =>
    api.post("/proctoring/warning", data),
  logViolation: (data: { contestId: string; violationType: string }) =>
    api.post("/proctoring/violation", data),
};

export default api;

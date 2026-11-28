export const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || (import.meta.env.PROD
  ? ""
  : "http://127.0.0.1:8000");

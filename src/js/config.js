// URL base del backend. En producción se toma de VITE_API_URL y en local usa localhost.
const DEFAULT_API_URL = "http://localhost:3000";

export const API_URL = (
  import.meta.env?.VITE_API_URL?.trim() || DEFAULT_API_URL
).replace(/\/+$/, "");

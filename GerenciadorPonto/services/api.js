// services/api.js
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

/* ============================================================
   🔗 URLs e Chaves
============================================================ */
const BACKEND_URL = "https://pi-contrucaocivil.onrender.com";
const SUPABASE_URL = "https://ssfurhkqaoyuaqwzsvnx.supabase.co";
const SUPABASE_API_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzZnVyaGtxYW95dWFxd3pzdm54Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3MDI2NDksImV4cCI6MjA3MTI3ODY0OX0.eOXP7Q1O_ygnz-Y5kisThikbC74nYR4Svt3waHi--vQ";

/* ============================================================
   ⚙️ Axios Instance (Backend)
============================================================ */
const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 10000,
});

// Interceptador de requisições → injeta token automaticamente
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ============================================================
   🔐 AUTH (SUPABASE)
============================================================ */
export const login = async (email, password) => {
  const url = `${SUPABASE_URL}/auth/v1/token?grant_type=password`;

  try {
    const res = await axios.post(
      url,
      { email, password },
      {
        headers: {
          apikey: SUPABASE_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    const { access_token } = res.data;
    if (access_token) {
      await AsyncStorage.setItem("auth_token", access_token);
    }

    return res.data;
  } catch (err) {
    console.error("❌ Erro Supabase Login:", err.response?.data || err.message);
    throw err;
  }
};

export const getUserData = async (token) => {
  try {
    const res = await axios.get(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: SUPABASE_API_KEY,
      },
    });

    // res.data já é o user
    return res.data;
  } catch (err) {
    console.error("❌ Erro getUserData:", err.response?.data || err.message);
    throw err;
  }
};

export const supabaseSignUp = async (email, password, userData = {}) => {
  const url = `${SUPABASE_URL}/auth/v1/signup`;
  try {
    const res = await axios.post(
      url,
      { email, password, data: userData },
      {
        headers: {
          apikey: SUPABASE_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );
    return res.data;
  } catch (err) {
    console.error(
      "❌ Erro Supabase Signup:",
      err.response?.data || err.message
    );
    throw err;
  }
};

/* ============================================================
   ⏱️ CLOCKING / PONTO
============================================================ */
export const punchStartWork = (time) =>
  api.post("/common/clocking/punch/start-work", { time });

export const punchEndWork = (time) =>
  api.post("/common/clocking/punch/end-work", { time });

export default api;

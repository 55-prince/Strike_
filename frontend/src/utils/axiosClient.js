import axios from 'axios';

const TOKEN_STORAGE_KEY = 'strike_auth_token';

const resolveApiBaseUrl = () => {
    const rawUrl = import.meta.env.VITE_API_URL || '';
    if (!rawUrl || typeof window === 'undefined') {
        return rawUrl;
    }

    try {
        const parsed = new URL(rawUrl);
        const pageHost = window.location.hostname;
        const isLoopback = (h) => h === 'localhost' || h === '127.0.0.1';
        // Align loopback hostnames so SameSite=Lax cookies always match the page origin.
        if (isLoopback(parsed.hostname) && isLoopback(pageHost) && parsed.hostname !== pageHost) {
            parsed.hostname = pageHost;
            return parsed.toString().replace(/\/$/, '');
        }
    } catch {
        return rawUrl;
    }

    return rawUrl;
};

export const getStoredToken = () => {
    try {
        return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
        return '';
    }
};

export const setStoredToken = (token) => {
    try {
        if (token) {
            window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
        }
    } catch {
        // Ignore storage errors in restricted contexts
    }
};

export const clearStoredToken = () => {
    try {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
        // Ignore storage errors
    }
};

const axiosClient = axios.create({
    baseURL: resolveApiBaseUrl(),
    withCredentials: true
});

axiosClient.interceptors.request.use((config) => {
    const token = getStoredToken();
    if (token && !config.headers?.Authorization) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default axiosClient;

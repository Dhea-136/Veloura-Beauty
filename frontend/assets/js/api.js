/* ==========================================================================
   VELOURA - API CLIENT (Modul 6: base URL terpusat, fetch, JWT, error handling)
   ========================================================================== */

// Base URL Laravel API. Frontend (mis. http://localhost:5501) dan API (http://localhost:8000) berbeda origin -> butuh CORS
// (diatur di backend/config/cors.php). Saat deploy, set window.VELOURA_API_ORIGIN sebelum script ini atau ganti URL di bawah.
const API_ORIGIN = window.VELOURA_API_ORIGIN ||
    (['localhost', '127.0.0.1', ''].includes(location.hostname) ? 'http://localhost:8000' : 'https://GANTI-DENGAN-BACKEND-ANDA.up.railway.app');
const API_URL = API_ORIGIN + '/api';
const TOKEN_KEY = 'veloura-token';
const USER_KEY = 'veloura-user-session';
const SITE_ROOT = window.VELOURA_ROOT || ''; // '../' di halaman admin

// Sesi login disimpan di sessionStorage: hilang saat tab/browser ditutup, jadi membuka website
// tidak langsung masuk ke akun. Kunci lama di localStorage dibersihkan agar sesi lama tidak ikut masuk.
try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch (e) { /* abaikan */ }

const getToken = () => sessionStorage.getItem(TOKEN_KEY);
const getSessionUser = () => { try { return JSON.parse(sessionStorage.getItem(USER_KEY)); } catch (e) { return null; } };

function saveSession(token, user) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
}

/** Cegah XSS: selalu escape teks buatan pengguna sebelum masuk innerHTML. */
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Pembungkus fetch. Mengembalikan body JSON bila sukses; melempar ApiError berisi status & error per field (422).
 * Body berupa FormData dikirim tanpa Content-Type manual (browser mengisi boundary).
 */
class ApiError extends Error {
    constructor(message, status = 0, errors = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

async function apiFetch(path, { method = 'GET', body = null, auth = true } = {}) {
    const headers = { Accept: 'application/json' };
    const token = getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let payload = body;
    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(API_URL + path, { method, headers, body: payload });
    } catch (e) {
        throw new ApiError(`API tidak dapat dihubungi di ${API_URL}. Pastikan Laravel berjalan (php artisan serve) dan origin ${location.origin} terdaftar di CORS_ALLOWED_ORIGINS.`);
    }

    const result = await response.json().catch(() => ({}));
    if (response.status === 401 && auth && token) {
        clearSession();
        if (!location.pathname.endsWith('login.html')) location.href = SITE_ROOT + 'login.html';
    }
    if (!response.ok) throw new ApiError(result.message || `Error ${response.status}`, response.status, result.errors || {});
    return result;
}
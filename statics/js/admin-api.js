/* Admin-only API facade. All network requests still pass through api.js. */
import { apiRequest } from "./api.js";

function readCookie(name) {
    const prefix = `${name}=`;
    const item = document.cookie.split("; ").find(part => part.startsWith(prefix));
    return item ? decodeURIComponent(item.slice(prefix.length)) : "";
}

export function adminRequest(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const headers = { ...(options.headers || {}) };

    if (method !== "GET" && path !== "auth/login") {
        const csrfToken = readCookie("webdf_admin_csrf");
        if (!csrfToken) {
            throw new Error("نشست امنیتی منقضی شده است؛ دوباره وارد شوید.");
        }
        headers["X-CSRF-Token"] = csrfToken;
    }

    const requestOptions = {
        method,
        params: options.params || {},
        headers
    };

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
        requestOptions.body = JSON.stringify(options.body);
    }

    return apiRequest(`admin/${path.replace(/^\/+/, "")}`, requestOptions);
}

export const adminGet = (path, params = {}) =>
    adminRequest(path, { method: "GET", params });

export const adminPost = (path, body = {}) =>
    adminRequest(path, { method: "POST", body });

export const adminPatch = (path, body = {}) =>
    adminRequest(path, { method: "PATCH", body });

export const adminDelete = path =>
    adminRequest(path, { method: "DELETE" });

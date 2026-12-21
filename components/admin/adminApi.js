// Thin fetch wrapper for the admin dashboard's client components. Auth rides
// along automatically via the httpOnly session cookie (same-origin, no
// manual Authorization header needed) - see proxy.js / lib/requireAdmin.js.
async function apiFetch(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw Object.assign(new Error(data?.error || "Request failed"), { data, status: res.status });
  }
  return data;
}

function withQuery(path, params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  });
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

// ---- Auth ----
export const login = (email, password) =>
  apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
export const logout = () => apiFetch("/auth/logout", { method: "POST" });
export const getMe = () => apiFetch("/auth/me");
export const forgotPassword = (email) =>
  apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
export const resetPassword = (password) =>
  apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify({ password }) });

// ---- Admin: Products ----
export const adminGetProducts = (params = {}) => apiFetch(withQuery("/admin/products", params));
export const adminGetProduct = (id) => apiFetch(`/admin/products/${id}`);
export const adminCreateProduct = (payload) =>
  apiFetch("/admin/products", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateProduct = (id, payload) =>
  apiFetch(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteProduct = (id) => apiFetch(`/admin/products/${id}`, { method: "DELETE" });

// ---- Admin: Categories ----
export const adminGetCategories = () => apiFetch("/admin/categories");
export const adminCreateCategory = (payload) =>
  apiFetch("/admin/categories", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateCategory = (id, payload) =>
  apiFetch(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteCategory = (id) => apiFetch(`/admin/categories/${id}`, { method: "DELETE" });
// One level at a time: parentId null reorders the top-level categories, an id
// reorders that category's subcategories.
export const adminReorderCategories = (parentId, order) =>
  apiFetch("/admin/categories/reorder", { method: "PUT", body: JSON.stringify({ parentId, order }) });

// ---- Admin: Banners ----
export const adminGetBanners = () => apiFetch("/admin/banners");
export const adminCreateBanner = (payload) =>
  apiFetch("/admin/banners", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateBanner = (id, payload) =>
  apiFetch(`/admin/banners/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteBanner = (id) => apiFetch(`/admin/banners/${id}`, { method: "DELETE" });

// ---- Admin: Content ----
export const adminGetContent = (page) => apiFetch(`/admin/content/${page}`);
// `replaceAdded`: the list is complete, so sections the admin added and then
// removed are deleted (built-in blocks never are - see lib/fixedPages.js).
export const adminUpdateContent = (page, sections, { replaceAdded = false } = {}) =>
  apiFetch(`/admin/content/${page}`, { method: "PUT", body: JSON.stringify({ sections, replaceAdded }) });

// ---- Admin: Pages (menu pages built from sections) ----
export const adminGetPage = (key) => apiFetch(`/admin/pages/${key}`);
export const adminUpdatePage = (key, payload) =>
  apiFetch(`/admin/pages/${key}`, { method: "PUT", body: JSON.stringify(payload) });

// ---- Admin: Social Links ----
export const adminGetSocialLinks = () => apiFetch("/admin/social-links");
export const adminUpdateSocialLinks = (links) =>
  apiFetch("/admin/social-links", { method: "PUT", body: JSON.stringify({ links }) });

// ---- Admin: Brochure ----
export const adminGetBrochure = () => apiFetch("/admin/brochure");
export const adminUpdateBrochure = (settings) =>
  apiFetch("/admin/brochure", { method: "PUT", body: JSON.stringify(settings) });

// ---- Admin: Magazine ----
export const adminGetMagazines = () => apiFetch("/admin/magazines");
export const adminCreateMagazine = (payload) =>
  apiFetch("/admin/magazines", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateMagazine = (id, payload) =>
  apiFetch(`/admin/magazines/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteMagazine = (id) => apiFetch(`/admin/magazines/${id}`, { method: "DELETE" });
export const adminGetMagazineYears = () => apiFetch("/admin/magazine-years");
export const adminCreateMagazineYear = (payload) =>
  apiFetch("/admin/magazine-years", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateMagazineYear = (id, payload) =>
  apiFetch(`/admin/magazine-years/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteMagazineYear = (id) => apiFetch(`/admin/magazine-years/${id}`, { method: "DELETE" });
export const adminGetMagazineSettings = () => apiFetch("/admin/magazine-settings");
export const adminUpdateMagazineSettings = (settings) =>
  apiFetch("/admin/magazine-settings", { method: "PUT", body: JSON.stringify(settings) });

// ---- Admin: Feedback ----
export const adminGetFeedbackConfig = () => apiFetch("/admin/feedback-config");
export const adminUpdateFeedbackConfig = (payload) =>
  apiFetch("/admin/feedback-config", { method: "PUT", body: JSON.stringify(payload) });
export const adminGetFeedbackFields = () => apiFetch("/admin/feedback-fields");
export const adminCreateFeedbackField = (payload) =>
  apiFetch("/admin/feedback-fields", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateFeedbackField = (id, payload) =>
  apiFetch(`/admin/feedback-fields/${id}`, { method: "PUT", body: JSON.stringify(payload) });
export const adminDeleteFeedbackField = (id) =>
  apiFetch(`/admin/feedback-fields/${id}`, { method: "DELETE" });
export const adminReorderFeedbackFields = (order) =>
  apiFetch("/admin/feedback-fields/reorder", { method: "PUT", body: JSON.stringify({ order }) });
export const adminGetFeedbacks = (params = {}) => apiFetch(withQuery("/admin/feedback", params));
export const adminGetFeedback = (id) => apiFetch(`/admin/feedback/${id}`);
export const adminDeleteFeedback = (id) => apiFetch(`/admin/feedback/${id}`, { method: "DELETE" });

// ---- Admin: Enquiries ----
export const adminGetEnquiries = (params = {}) => apiFetch(withQuery("/admin/enquiries", params));
export const adminUpdateEnquiryStatus = (id, status) =>
  apiFetch(`/admin/enquiries/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });

// ---- Admin: Job applications ----
export const adminGetApplications = (params = {}) => apiFetch(withQuery("/admin/applications", params));
export const adminDeleteApplication = (id) => apiFetch(`/admin/applications/${id}`, { method: "DELETE" });

// ---- Admin: Upload ----
// Vercel refuses request bodies over ~4.5 MB, so anything near that goes
// straight from the browser to storage (see app/api/admin/upload/sign); smaller
// files, and every file when storage is local, use the checked upload route.
const DIRECT_UPLOAD_OVER = 4 * 1024 * 1024;

async function uploadDirect(file) {
  const res = await fetch("/api/admin/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, type: file.type, size: file.size }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || "Upload failed"), { data, status: res.status });
  if (!data.direct) return null;

  // Storage keeps the type the file arrives with and serves it back as the
  // Content-Type. Some browsers report none for a PDF (or a generic type), and a
  // PDF served as application/octet-stream is downloaded by every browser
  // instead of opened - so a PDF is always sent as application/pdf.
  const isPdf = /\.pdf$/i.test(file.name || "") || file.type === "application/pdf";
  const body = isPdf && file.type !== "application/pdf" ? new File([file], file.name, { type: "application/pdf" }) : file;

  const form = new FormData();
  form.append("cacheControl", "31536000");
  form.append("", body);
  const put = await fetch(data.uploadUrl, { method: "PUT", body: form });
  if (!put.ok) throw Object.assign(new Error("Upload failed"), { status: put.status });
  return { url: data.url };
}

export const adminUploadFile = async (file) => {
  if (file.size > DIRECT_UPLOAD_OVER) {
    const direct = await uploadDirect(file);
    if (direct) return direct;
  }
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || "Upload failed"), { data, status: res.status });
  return data;
};

// ---- Admin: Site text ----
export const adminGetSiteText = () => apiFetch("/admin/site-text");
export const adminUpdateSiteText = (values) =>
  apiFetch("/admin/site-text", { method: "PUT", body: JSON.stringify({ values }) });

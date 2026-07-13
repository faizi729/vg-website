"use strict";

/**
 * Landing client:
 * - Content (partners, panelists, roundtables, faqs): Next /api first
 *   (admin JSON store — the editable source of truth), Supabase only if
 *   VIKAASGARH_CONTENT_SOURCE=supabase.
 * - Auth + applications: Next /api (cookie session, admin Applications inbox).
 */
window.VikaasGarhApi = (() => {
  const models = () => window.VikaasGarhModels;

  function apiBase() {
    return String(window.VIKAASGARH_API_BASE || "").replace(/\/$/, "");
  }

  function apiUrl(path) {
    const base = apiBase();
    const normalized = path.startsWith("/") ? path : `/${path}`;
    return `${base}${normalized}`;
  }

  function preferSupabase() {
    return (
      String(window.VIKAASGARH_CONTENT_SOURCE || "next").toLowerCase() ===
      "supabase"
    );
  }

  function getSupabaseConfig() {
    const config = window.VIKAASGARH_SUPABASE_CONFIG;
    if (!config?.url || !config?.anonKey) {
      return null;
    }
    return config;
  }

  async function request(path, options = {}) {
    const response = await fetch(apiUrl(path), {
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });

    let payload = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      payload = await response.json();
    } else {
      const text = await response.text();
      payload = text ? { error: text } : null;
    }

    if (!response.ok) {
      const message =
        payload?.error ||
        payload?.message ||
        `Request failed (${response.status})`;
      throw new Error(message);
    }

    return payload;
  }

  async function supabaseRest(path) {
    const config = getSupabaseConfig();
    if (!config) {
      throw new Error("Supabase configuration is missing.");
    }

    const response = await fetch(`${config.url}/rest/v1/${path}`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Supabase request failed (${response.status})`);
    }

    return response.json();
  }

  function mapList(items, mapper) {
    const map = mapper || ((item) => item);
    return (Array.isArray(items) ? items : [])
      .map((item) => map(item))
      .filter(Boolean);
  }

  async function getPartnersFromSupabase() {
    const data = await supabaseRest(
      "roundtable_partners?select=partner_id,created_at,partners(id,partner_name,partner_logo_url,partner_website_url)&order=created_at.asc"
    );
    return mapList(data, (record) => models()?.mapPartner?.(record.partners));
  }

  async function getPartnersFromNext() {
    const data = await request("/api/partners");
    return mapList(data, (row) => models()?.mapPartner?.(row) || row);
  }

  async function getPartners() {
    if (preferSupabase()) {
      try {
        const rows = await getPartnersFromSupabase();
        if (rows.length) return rows;
      } catch (error) {
        console.warn("Partners: Supabase failed, using Next API.", error);
      }
      return getPartnersFromNext();
    }

    try {
      return await getPartnersFromNext();
    } catch (error) {
      console.warn("Partners: Next API failed, trying Supabase.", error);
      return getPartnersFromSupabase();
    }
  }

  async function getPanelistsFromSupabase() {
    try {
      const data = await supabaseRest(
        "panelists?select=id,full_name,designation,organization,photo_url,linkedin_url,website_url,twitter_url,instagram_url,display_order&is_active=eq.true&order=display_order.asc"
      );
      return mapList(data, (row) => models()?.mapPanelist?.(row));
    } catch (error) {
      const data = await supabaseRest(
        "panelists?select=id,full_name,designation,organization,photo_url,linkedin_url,website_url,display_order&is_active=eq.true&order=display_order.asc"
      );
      return mapList(data, (row) => models()?.mapPanelist?.(row));
    }
  }

  async function getPanelistsFromNext() {
    const data = await request("/api/panelists");
    return mapList(data, (row) => models()?.mapPanelist?.(row) || row);
  }

  async function getPanelists() {
    if (preferSupabase()) {
      try {
        const rows = await getPanelistsFromSupabase();
        if (rows.length) return rows;
      } catch (error) {
        console.warn("Panelists: Supabase failed, using Next API.", error);
      }
      return getPanelistsFromNext();
    }

    try {
      return await getPanelistsFromNext();
    } catch (error) {
      console.warn("Panelists: Next API failed, trying Supabase.", error);
      return getPanelistsFromSupabase();
    }
  }

  async function getRoundtablesFromSupabase(status) {
    let query =
      "roundtables?select=id,roundtable_number,roundtable_name,slug,status,event_date,start_time,end_time,mode,fee_type,fee_amount,venue_or_platform,card_image_url,card_image_alt,recording_url,description,publish_status&order=event_date.asc";

    if (status === "upcoming" || status === "past") {
      query += `&status=eq.${status}`;
      if (status === "past") {
        query = query.replace("order=event_date.asc", "order=event_date.desc");
      }
    }

    let data;
    try {
      data = await supabaseRest(query);
    } catch (error) {
      // Older schemas may lack description / publish_status.
      let fallback =
        "roundtables?select=id,roundtable_number,roundtable_name,slug,status,event_date,start_time,end_time,mode,fee_type,fee_amount,venue_or_platform,card_image_url,card_image_alt,recording_url&order=event_date.asc";
      if (status === "upcoming" || status === "past") {
        fallback += `&status=eq.${status}`;
      }
      data = await supabaseRest(fallback);
    }

    return mapList(data, (row) => models()?.mapRoundtable?.(row)).filter(
      (item) => (item.publishStatus || "published") === "published"
    );
  }

  async function getRoundtablesFromNext(status) {
    const params = new URLSearchParams({ public: "1" });
    if (status === "upcoming" || status === "past") {
      params.set("status", status);
    }
    const data = await request(`/api/roundtables?${params.toString()}`);
    return mapList(data, (row) => models()?.mapRoundtable?.(row) || row);
  }

  async function getRoundtables(status) {
    if (preferSupabase()) {
      try {
        const rows = await getRoundtablesFromSupabase(status);
        if (rows.length) return rows;
      } catch (error) {
        console.warn("Roundtables: Supabase failed, using Next API.", error);
      }
      return getRoundtablesFromNext(status);
    }

    try {
      return await getRoundtablesFromNext(status);
    } catch (error) {
      console.warn("Roundtables: Next API failed, trying Supabase.", error);
      return getRoundtablesFromSupabase(status);
    }
  }

  async function getRoundtableBySlugFromSupabase(slug) {
    let data;
    try {
      const rows = await supabaseRest(
        `roundtables?select=id,roundtable_number,roundtable_name,slug,status,event_date,start_time,end_time,mode,fee_type,fee_amount,venue_or_platform,card_image_url,card_image_alt,recording_url,description,publish_status&slug=eq.${encodeURIComponent(slug)}&limit=1`
      );
      data = Array.isArray(rows) ? rows[0] : null;
    } catch (error) {
      const rows = await supabaseRest(
        `roundtables?select=id,roundtable_number,roundtable_name,slug,status,event_date,start_time,end_time,mode,fee_type,fee_amount,venue_or_platform,card_image_url,card_image_alt,recording_url&slug=eq.${encodeURIComponent(slug)}&limit=1`
      );
      data = Array.isArray(rows) ? rows[0] : null;
    }

    const mapped = models()?.mapRoundtable?.(data);
    if (!mapped) return null;
    if ((mapped.publishStatus || "published") !== "published") return null;
    return mapped;
  }

  async function getRoundtableBySlugFromNext(slug) {
    try {
      const data = await request(
        `/api/roundtables?slug=${encodeURIComponent(slug)}&public=1`
      );
      return models()?.mapRoundtable?.(data) || data;
    } catch (error) {
      if (/not found/i.test(error.message || "")) return null;
      throw error;
    }
  }

  async function getRoundtableBySlug(slug) {
    const clean = String(slug || "").trim();
    if (!clean) return null;

    if (preferSupabase()) {
      try {
        const row = await getRoundtableBySlugFromSupabase(clean);
        if (row) return row;
      } catch (error) {
        console.warn("Roundtable detail: Supabase failed, using Next API.", error);
      }
      return getRoundtableBySlugFromNext(clean);
    }

    try {
      return await getRoundtableBySlugFromNext(clean);
    } catch (error) {
      console.warn("Roundtable detail: Next API failed, trying Supabase.", error);
      return getRoundtableBySlugFromSupabase(clean);
    }
  }

  async function getFaqs() {
    if (preferSupabase()) {
      try {
        const data = await supabaseRest(
          "roundtable_faqs?select=id,question,answer,display_order&is_active=eq.true&order=display_order.asc"
        );
        const rows = mapList(data, (row) => models()?.mapFaq?.(row));
        if (rows.length) return rows;
      } catch (error) {
        console.warn("FAQs: Supabase failed, using static file.", error);
      }
    }

    try {
      const response = await fetch("/data/faqs.json", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return [];
      const data = await response.json();
      return mapList(data, (row) => models()?.mapFaq?.(row) || row);
    } catch {
      return [];
    }
  }

  async function getCurrentUser() {
    const data = await request("/api/auth/me");
    const user = data?.user;
    if (!user) return null;
    return models()?.mapUser?.(user) || user;
  }

  async function getSession() {
    const user = await getCurrentUser();
    return user ? { user } : null;
  }

  async function register({ name, fullName, email, password }) {
    const resolvedName = String(fullName || name || "").trim();
    const payload = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: resolvedName,
        email: String(email || "").trim().toLowerCase(),
        password: String(password || ""),
      }),
    });

    return models()?.mapUser?.(payload.user) || payload.user;
  }

  async function login({ email, password }) {
    const payload = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: String(email || "").trim().toLowerCase(),
        password: String(password || ""),
      }),
    });

    return models()?.mapUser?.(payload.user) || payload.user;
  }

  async function logout() {
    await request("/api/auth/logout", { method: "POST" });
  }

  async function submitApplication(payload) {
    const data = await request("/api/applications", {
      method: "POST",
      body: JSON.stringify({
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        category: payload.category,
        projectTitle: payload.projectTitle,
        description: payload.description,
      }),
    });

    return models()?.mapApplication?.(data) || data;
  }

  function onAuthStateChange(callback) {
    getCurrentUser()
      .then((user) => callback(user))
      .catch(() => callback(null));

    return Promise.resolve({
      data: {
        subscription: {
          unsubscribe() {},
        },
      },
    });
  }

  return {
    getPartners,
    getPanelists,
    getRoundtables,
    getRoundtableBySlug,
    getFaqs,
    getCurrentUser,
    getSession,
    register,
    login,
    logout,
    submitApplication,
    onAuthStateChange,
  };
})();

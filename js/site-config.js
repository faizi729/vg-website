"use strict";

(function configureSite() {
  const isLiveServer =
    window.location.port === "5500" ||
    window.location.port === "5501";

  // Next.js API — auth / applications (and content fallback).
  if (window.VIKAASGARH_API_BASE === undefined) {
    window.VIKAASGARH_API_BASE = isLiveServer
      ? `${window.location.protocol}//${window.location.hostname}:3000`
      : "";
  }

  if (window.VIKAASGARH_ADMIN_URL === undefined) {
    window.VIKAASGARH_ADMIN_URL = isLiveServer
      ? `${window.location.protocol}//${window.location.hostname}:3000/admin`
      : "/admin";
  }

  // Optional Supabase backup (only used if CONTENT_SOURCE=supabase).
  if (window.VIKAASGARH_SUPABASE_CONFIG === undefined) {
    window.VIKAASGARH_SUPABASE_CONFIG = Object.freeze({
      url: "https://zagtuhtjadlkgdiqtucy.supabase.co",
      anonKey: "sb_publishable_dtEoKVxAQ6t81zYX1YQulw_sPUq-TJw",
    });
  }

  // Admin-managed Next /api (data/*.json) is the source of truth for the site.
  // Edit partners / panelists / roundtables in /admin — they appear here.
  if (window.VIKAASGARH_CONTENT_SOURCE === undefined) {
    window.VIKAASGARH_CONTENT_SOURCE = "next";
  }
})();

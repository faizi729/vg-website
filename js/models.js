"use strict";

/**
 * Shared models for vg-website — aligned with vik-web `lib/types.ts`.
 *
 * Partner: { id, logo, name, website }
 * Panelist: { id, photo, fullName, designation, organization, profileIcons }
 * Roundtable: { id, slug, title, image, date, day, time, mode, location?, platform?,
 *               status, publishStatus?, recordingUrl?, description }
 * User (public): { id, name, email }
 * Application: { id, userId, fullName, email, phone, category, projectTitle, description, createdAt }
 */
window.VikaasGarhModels = (() => {
  function inputToTwelveHour(value) {
    if (!value) return "";

    const match = String(value).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (!match) {
      if (/AM|PM/i.test(String(value))) {
        return String(value).trim();
      }
      return String(value);
    }

    const hours = Number.parseInt(match[1], 10);
    const minutes = match[2];
    const meridiem = hours >= 12 ? "PM" : "AM";
    const hours12 = hours % 12 || 12;
    return `${hours12}:${minutes} ${meridiem}`;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return "";

    const raw = String(isoDate).slice(0, 10);
    const [year, month, day] = raw.split("-").map(Number);
    if ([year, month, day].some((part) => Number.isNaN(part))) {
      return String(isoDate);
    }

    const date = new Date(Date.UTC(year, month - 1, day));
    return new Intl.DateTimeFormat("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  function formatDisplayDay(isoDate) {
    if (!isoDate) return "";

    const raw = String(isoDate).slice(0, 10);
    const [year, month, day] = raw.split("-").map(Number);
    if ([year, month, day].some((part) => Number.isNaN(part))) {
      return "";
    }

    const date = new Date(Date.UTC(year, month - 1, day));
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      timeZone: "UTC",
    }).format(date);
  }

  function formatTimeRange(startTime, endTime) {
    const start = inputToTwelveHour(startTime);
    const end = inputToTwelveHour(endTime);
    if (start && end) return `${start} - ${end}`;
    return start || end || "";
  }

  function resolveMediaUrl(url, fallback = "") {
    const value = String(url || "").trim();
    // Keep real asset paths (including /images/...). Never substitute stock photos.
    return value || fallback;
  }

  function isPlaceholderPanelist(row) {
    const name = String(row?.fullName || row?.full_name || "").trim();
    return /^panelist\s+(one|two|three|four|five|six)$/i.test(name);
  }

  function normalizeMode(mode) {
    const value = String(mode || "").toLowerCase();
    return value === "online" ? "Online" : "Offline";
  }

  function mapPartner(row) {
    if (!row) return null;

    return {
      id: String(row.id || row.partner_id || ""),
      logo: resolveMediaUrl(row.logo || row.partner_logo_url || ""),
      name: String(row.name || row.partner_name || ""),
      website: String(row.website || row.partner_website_url || ""),
    };
  }

  function mapPanelist(row) {
    if (!row || isPlaceholderPanelist(row)) return null;

    const profileIcons = Array.isArray(row.profileIcons)
      ? row.profileIcons
      : [];

    if (!profileIcons.length) {
      if (row.linkedin_url) {
        profileIcons.push({ platform: "linkedin", url: row.linkedin_url });
      }
      if (row.website_url) {
        profileIcons.push({ platform: "website", url: row.website_url });
      }
      if (row.twitter_url) {
        profileIcons.push({ platform: "twitter", url: row.twitter_url });
      }
      if (row.instagram_url) {
        profileIcons.push({ platform: "instagram", url: row.instagram_url });
      }
    }

    return {
      id: String(row.id || ""),
      photo: resolveMediaUrl(row.photo || row.photo_url || ""),
      fullName: String(row.fullName || row.full_name || ""),
      designation: String(row.designation || ""),
      organization: String(row.organization || ""),
      profileIcons,
    };
  }

  function mapRoundtable(row) {
    if (!row) return null;

    const mode = normalizeMode(row.mode);
    const eventDate = row.event_date || row.date || "";
    const venue = String(row.venue_or_platform || "");

    return {
      id: String(row.id || ""),
      slug: String(row.slug || ""),
      title: String(row.title || row.roundtable_name || ""),
      image: resolveMediaUrl(row.image || row.card_image_url || ""),
      date: row.date || formatDisplayDate(eventDate),
      day: row.day || formatDisplayDay(eventDate),
      time:
        row.time ||
        formatTimeRange(row.start_time, row.end_time),
      mode,
      location: mode === "Offline" ? venue || row.location || "" : row.location || "",
      platform: mode === "Online" ? venue || row.platform || "" : row.platform || "",
      status: row.status === "past" ? "past" : "upcoming",
      publishStatus: row.publishStatus || row.publish_status || "published",
      recordingUrl: String(row.recordingUrl || row.recording_url || ""),
      description: String(row.description || ""),
      roundtableNumber: Number(
        row.roundtableNumber || row.roundtable_number || 0
      ),
      feeType: String(row.feeType || row.fee_type || "free"),
      feeAmount: Number(row.feeAmount ?? row.fee_amount ?? 0),
    };
  }

  function mapFaq(row) {
    if (!row) return null;

    return {
      id: String(row.id || ""),
      question: String(row.question || ""),
      answer: String(row.answer || ""),
    };
  }

  function mapUser(user) {
    if (!user) return null;

    const meta = user.user_metadata || {};
    const name =
      user.name || meta.full_name || meta.name || meta.fullName || "";

    return {
      id: String(user.id || ""),
      name: String(name),
      email: String(user.email || ""),
    };
  }

  function mapApplication(row) {
    if (!row) return null;

    return {
      id: String(row.id || ""),
      userId: String(row.userId || row.user_id || ""),
      fullName: String(row.fullName || row.full_name || ""),
      email: String(row.email || ""),
      phone: String(row.phone || ""),
      category: String(row.category || ""),
      projectTitle: String(row.projectTitle || row.project_title || ""),
      description: String(row.description || ""),
      createdAt: String(row.createdAt || row.created_at || ""),
    };
  }

  function applicationToDb(payload, userId) {
    return {
      user_id: userId,
      full_name: String(payload.fullName || "").trim(),
      email: String(payload.email || "").trim().toLowerCase(),
      phone: String(payload.phone || "").trim(),
      category: String(payload.category || "").trim(),
      project_title: String(payload.projectTitle || "").trim(),
      description: String(payload.description || "").trim(),
    };
  }

  function getProfileIconUrl(panelist, platform) {
    return (
      panelist?.profileIcons?.find((icon) => icon.platform === platform)?.url ||
      ""
    );
  }

  return {
    mapPartner,
    mapPanelist,
    mapRoundtable,
    mapFaq,
    mapUser,
    mapApplication,
    applicationToDb,
    getProfileIconUrl,
    formatDisplayDate,
    formatDisplayDay,
    formatTimeRange,
    normalizeMode,
    isPlaceholderPanelist,
  };
})();

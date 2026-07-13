"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const api = window.VikaasGarhApi;
  const grid = document.getElementById("roundtable-all-grid");
  const tabs = document.querySelectorAll(".roundtable-filter-tab");

  if (!api || !grid) {
    return;
  }

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const safeUrl = (value, fallback = "#") => {
    if (!value) return fallback;

    try {
      const url = new URL(value, window.location.origin);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.href;
      }
    } catch {
      return fallback;
    }

    return fallback;
  };

  const createCard = (roundtable, index = 0) => {
    const slug = encodeURIComponent(roundtable.slug);
    const mode = String(roundtable.mode).toLowerCase();
    const modeLabel = mode === "online" ? "Online" : "Offline";
    const modeIcon = mode === "online" ? "fa-video" : "fa-location-dot";
    const placeLabel = mode === "online" ? "Platform" : "Location";
    const placeValue =
      mode === "online"
        ? roundtable.platform || "Online"
        : roundtable.location || "TBA";
    const isPast = roundtable.status === "past";
    const number = String(roundtable.roundtableNumber || index + 1).padStart(2, "0");

    return `
      <article class="roundtable-upcoming-card" data-roundtable-id="${escapeHtml(roundtable.id)}">
        <div class="roundtable-upcoming-card-media">
          <img src="${escapeHtml(safeUrl(roundtable.image, ""))}" alt="${escapeHtml(roundtable.title)}" loading="lazy" decoding="async">
          <div class="roundtable-upcoming-card-overlay" aria-hidden="true"></div>
          <span class="roundtable-upcoming-mode">
            <i class="fa-solid ${modeIcon}" aria-hidden="true"></i>
            ${modeLabel}
          </span>
          <span class="roundtable-upcoming-card-number" aria-hidden="true">${number}</span>
        </div>
        <div class="roundtable-upcoming-card-body">
          <h3 class="roundtable-upcoming-card-title">${escapeHtml(roundtable.title)}</h3>
          <div class="roundtable-upcoming-details">
            <div class="roundtable-upcoming-detail">
              <span class="roundtable-upcoming-detail-label">Date</span>
              <strong class="roundtable-upcoming-detail-value">${escapeHtml(roundtable.date)}</strong>
            </div>
            <div class="roundtable-upcoming-detail">
              <span class="roundtable-upcoming-detail-label">Day</span>
              <strong class="roundtable-upcoming-detail-value">${escapeHtml(roundtable.day)}</strong>
            </div>
            <div class="roundtable-upcoming-detail">
              <span class="roundtable-upcoming-detail-label">Time</span>
              <strong class="roundtable-upcoming-detail-value">${escapeHtml(roundtable.time)}</strong>
            </div>
            <div class="roundtable-upcoming-detail roundtable-upcoming-detail-wide">
              <span class="roundtable-upcoming-detail-label">${placeLabel}</span>
              <strong class="roundtable-upcoming-detail-value">${escapeHtml(placeValue)}</strong>
            </div>
          </div>
          <div class="roundtable-upcoming-card-actions">
            ${
              isPast
                ? roundtable.recordingUrl
                  ? `<a href="${escapeHtml(safeUrl(roundtable.recordingUrl))}" class="roundtable-upcoming-button roundtable-upcoming-button-details" target="_blank" rel="noopener noreferrer">Watch Recording</a>`
                  : ""
                : `<a href="/roundtable/application-form.html?roundtable=${slug}" class="roundtable-upcoming-button roundtable-upcoming-button-apply">Apply Now</a>`
            }
            <a href="/roundtable/details/${slug}" class="roundtable-upcoming-button roundtable-upcoming-button-details">View Details</a>
          </div>
        </div>
      </article>
    `;
  };

  let allRoundtables = [];

  const render = (status) => {
    const items =
      status === "all"
        ? allRoundtables
        : allRoundtables.filter((item) => item.status === status);

    grid.innerHTML = items.length
      ? items.map(createCard).join("")
      : `<p class="roundtable-section-description">No roundtables found for this filter.</p>`;
  };

  try {
    const [upcoming, past] = await Promise.all([
      api.getRoundtables("upcoming"),
      api.getRoundtables("past"),
    ]);
    allRoundtables = [...upcoming, ...past];
    render("all");
  } catch (error) {
    console.error("Unable to load roundtables:", error);
    grid.innerHTML =
      '<p class="roundtable-section-description">Unable to load roundtables right now.</p>';
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => item.classList.remove("is-active"));
      tab.classList.add("is-active");
      render(tab.dataset.status || "all");
    });
  });
});

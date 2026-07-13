"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const api = window.VikaasGarhApi;
  const grid = document.getElementById("roundtable-panelists-grid");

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

  const createPanelistCard = (panelist) => {
    const fullName = escapeHtml(panelist.fullName);
    const designation = escapeHtml(panelist.designation);
    const organization = escapeHtml(panelist.organization);
    const photoUrl = safeUrl(panelist.photo, "");
    const linkedinRaw =
      window.VikaasGarhModels?.getProfileIconUrl(panelist, "linkedin") || "";
    const websiteRaw =
      window.VikaasGarhModels?.getProfileIconUrl(panelist, "website") || "";
    const linkedinUrl = linkedinRaw ? safeUrl(linkedinRaw, "") : "";
    const websiteUrl = websiteRaw ? safeUrl(websiteRaw, "") : "";

    const linkedinLink = linkedinUrl
      ? `<a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer" aria-label="View ${fullName} on LinkedIn"><i class="fa-brands fa-linkedin-in" aria-hidden="true"></i></a>`
      : "";

    const websiteLink = websiteUrl
      ? `<a href="${escapeHtml(websiteUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Visit ${fullName} website"><i class="fa-solid fa-globe" aria-hidden="true"></i></a>`
      : "";

    return `
      <article class="roundtable-panelist-card">
        <div class="roundtable-panelist-photo">
          <img src="${escapeHtml(photoUrl)}" alt="${fullName}" loading="lazy" decoding="async">
        </div>
        <div class="roundtable-panelist-content">
          <div class="roundtable-panelist-links">${linkedinLink}${websiteLink}</div>
          <h3 class="roundtable-panelist-name">${fullName}</h3>
          <p class="roundtable-panelist-designation">${designation}</p>
          <p class="roundtable-panelist-organization">${organization}</p>
        </div>
      </article>
    `;
  };

  try {
    const panelists = await api.getPanelists();
    grid.innerHTML = panelists.length
      ? panelists.map(createPanelistCard).join("")
      : '<p class="roundtable-section-description">No panelists available yet.</p>';
  } catch (error) {
    console.error("Unable to load panelists:", error);
    grid.innerHTML =
      '<p class="roundtable-section-description">Unable to load panelists right now.</p>';
  }
});

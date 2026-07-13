"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const api = window.VikaasGarhApi;
  const root = document.getElementById("roundtable-details-root");
  const slug = new URLSearchParams(window.location.search).get("slug");

  if (!api || !root || !slug) {
    if (root) {
      root.innerHTML =
        '<p class="roundtable-section-description">Roundtable not found.</p>';
    }
    return;
  }

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  try {
    const roundtable = await api.getRoundtableBySlug(slug);

    if (!roundtable) {
      root.innerHTML =
        '<p class="roundtable-section-description">Roundtable not found.</p>';
      return;
    }

    const isPast = roundtable.status === "past";
    const place =
      roundtable.mode === "Online"
        ? roundtable.platform || "Online"
        : roundtable.location || "TBA";
    const applyHref = `/roundtable/application-form.html?roundtable=${encodeURIComponent(slug)}`;

    root.innerHTML = `
      <header class="roundtable-section-header">
        <span class="roundtable-section-badge">${isPast ? "Past Roundtable" : "Upcoming Roundtable"}</span>
        <h1 class="roundtable-section-title">${escapeHtml(roundtable.title)}</h1>
        <p class="roundtable-section-description">
          ${escapeHtml(roundtable.date)} · ${escapeHtml(roundtable.day)} · ${escapeHtml(roundtable.time)}
        </p>
        <p class="roundtable-section-description">
          ${escapeHtml(roundtable.mode)} · ${escapeHtml(place)}
        </p>
        ${
          roundtable.description
            ? `<p class="roundtable-section-description">${escapeHtml(roundtable.description)}</p>`
            : ""
        }
      </header>
      <div class="roundtable-upcoming-card-actions">
        ${
          isPast
            ? roundtable.recordingUrl
              ? `<a href="${escapeHtml(roundtable.recordingUrl)}" class="roundtable-upcoming-button roundtable-upcoming-button-details" target="_blank" rel="noopener noreferrer">Watch Recording</a>`
              : ""
            : `<a href="${applyHref}" class="roundtable-upcoming-button roundtable-upcoming-button-apply">Apply Now</a>`
        }
        <a href="/roundtable/all-roundtables.html" class="roundtable-upcoming-button roundtable-upcoming-button-details">All Roundtables</a>
      </div>
    `;
  } catch (error) {
    console.error("Unable to load roundtable details:", error);
    root.innerHTML =
      '<p class="roundtable-section-description">Unable to load roundtable details.</p>';
  }
});

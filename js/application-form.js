"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const api = window.VikaasGarhApi;
  const form = document.getElementById("roundtable-application-form");
  const notice = document.getElementById("application-auth-notice");
  const successPanel = document.getElementById("application-success");
  const successMessage = document.getElementById("application-success-message");
  const chip = document.getElementById("application-roundtable-chip");

  if (!api || !form || !notice) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const roundtableSlug = params.get("roundtable") || "";
  const loginUrl = `/roundtable/login.html?redirect=${encodeURIComponent(
    `/roundtable/application-form.html${window.location.search}`
  )}`;
  const registerUrl = `/roundtable/register.html?redirect=${encodeURIComponent(
    `/roundtable/application-form.html${window.location.search}`
  )}`;

  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton?.querySelector("span:first-child");
  const fields = form.querySelectorAll("input, select, textarea, button");

  function setFormEnabled(enabled) {
    fields.forEach((field) => {
      field.disabled = !enabled;
    });
    form.classList.toggle("is-locked", !enabled);
  }

  function showNotice(html, type = "warning") {
    notice.hidden = false;
    notice.classList.remove(
      "is-error",
      "is-success",
      "is-warning",
      "is-info"
    );
    notice.classList.add(`is-${type}`);
    notice.innerHTML = html;
  }

  if (roundtableSlug && chip) {
    try {
      const roundtable = await api.getRoundtableBySlug(roundtableSlug);
      if (roundtable?.title) {
        chip.hidden = false;
        chip.textContent = `Applying for: ${roundtable.title}`;
      }
    } catch (error) {
      console.warn("Unable to load roundtable chip:", error);
    }
  }

  let user = null;

  try {
    user = await api.getCurrentUser();
  } catch (error) {
    console.error("Unable to check auth session:", error);
    showNotice(
      "Unable to connect to Supabase auth. Please refresh and try again.",
      "error"
    );
    setFormEnabled(false);
    return;
  }

  if (!user) {
    showNotice(
      `You must be logged in to apply. <a href="${loginUrl}">Log in</a> or <a href="${registerUrl}">create an account</a>.`,
      "warning"
    );
    setFormEnabled(false);
    return;
  }

  notice.hidden = true;
  setFormEnabled(true);

  const fullNameInput = form.querySelector('input[name="fullName"]');
  const emailInput = form.querySelector('input[name="email"]');

  if (fullNameInput && user.name) {
    fullNameInput.value = user.name;
  }

  if (emailInput && user.email) {
    emailInput.value = user.email;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentUser = await api.getCurrentUser().catch(() => null);
    if (!currentUser) {
      showNotice(
        `Your session expired. Please <a href="${loginUrl}">log in</a> again.`,
        "error"
      );
      setFormEnabled(false);
      return;
    }

    const formData = new FormData(form);
    const payload = {
      fullName: String(formData.get("fullName") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      category: String(formData.get("category") || "").trim(),
      projectTitle: String(formData.get("projectTitle") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      roundtableSlug,
    };

    if (submitButton) {
      submitButton.disabled = true;
    }
    if (submitLabel) {
      submitLabel.textContent = "Submitting...";
    } else if (submitButton) {
      submitButton.textContent = "Submitting...";
    }

    try {
      await api.submitApplication(payload);
      form.hidden = true;
      notice.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
      }
      if (successMessage) {
        successMessage.textContent = `Thank you, ${
          currentUser.name || "applicant"
        }. Our team will review your application and contact you for the next available roundtable slot.`;
      }
    } catch (error) {
      showNotice(
        error instanceof Error ? error.message : "Unable to submit application.",
        "error"
      );
      if (submitButton) {
        submitButton.disabled = false;
      }
      if (submitLabel) {
        submitLabel.textContent = "Submit Application";
      } else if (submitButton) {
        submitButton.textContent = "Submit Application";
      }
    }
  });
});

"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const api = window.VikaasGarhApi;
  const notice = document.getElementById("auth-notice");
  const loginForm = document.getElementById("auth-login-form");
  const registerForm = document.getElementById("auth-register-form");
  const params = new URLSearchParams(window.location.search);
  const redirectTo =
    params.get("redirect") || "/roundtable/application-form.html";

  if (!api) {
    return;
  }

  const registerLink = document.getElementById("auth-register-link");
  const loginLink = document.getElementById("auth-login-link");

  if (registerLink) {
    registerLink.href = `/roundtable/register.html?redirect=${encodeURIComponent(redirectTo)}`;
  }

  if (loginLink) {
    loginLink.href = `/roundtable/login.html?redirect=${encodeURIComponent(redirectTo)}`;
  }

  function showNotice(message, type = "error") {
    if (!notice) {
      return;
    }

    notice.hidden = false;
    notice.classList.remove("is-error", "is-success", "is-warning", "is-info");
    notice.classList.add(`is-${type}`);
    notice.textContent = message;
  }

  function setButtonLoading(button, loading, idleLabel) {
    if (!button) {
      return;
    }

    const label = button.querySelector("span:first-child");
    button.disabled = loading;

    if (label) {
      label.textContent = loading ? "Please wait..." : idleLabel;
      return;
    }

    button.textContent = loading ? "Please wait..." : idleLabel;
  }

  let existingUser = null;

  try {
    existingUser = await api.getCurrentUser();
  } catch (error) {
    showNotice(
      error instanceof Error
        ? error.message
        : "Unable to connect to auth. Make sure the Next.js app is running, then refresh.",
      "error"
    );
  }

  if (existingUser) {
    window.location.replace(redirectTo);
    return;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(loginForm);
      const button = loginForm.querySelector('button[type="submit"]');

      setButtonLoading(button, true, "Log in");

      try {
        await api.login({
          email: String(formData.get("email") || ""),
          password: String(formData.get("password") || ""),
        });
        window.location.href = redirectTo;
      } catch (error) {
        showNotice(
          error instanceof Error ? error.message : "Unable to log in.",
          "error"
        );
        setButtonLoading(button, false, "Log in");
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(registerForm);
      const password = String(formData.get("password") || "");
      const confirmPassword = String(formData.get("confirmPassword") || "");
      const button = registerForm.querySelector('button[type="submit"]');

      if (password !== confirmPassword) {
        showNotice("Passwords do not match.", "error");
        return;
      }

      setButtonLoading(button, true, "Create account");

      try {
        await api.register({
          name: String(formData.get("fullName") || ""),
          fullName: String(formData.get("fullName") || ""),
          email: String(formData.get("email") || ""),
          password,
        });
        window.location.href = redirectTo;
      } catch (error) {
        showNotice(
          error instanceof Error ? error.message : "Unable to create account.",
          "error"
        );
        setButtonLoading(button, false, "Create account");
      }
    });
  }
});

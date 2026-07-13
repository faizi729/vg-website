async function loadComponent(id, file) {
    const element = document.getElementById(id);

    if (!element) {
        console.warn(`Element #${id} not found.`);
        return;
    }

    try {
        const response = await fetch(file);

        if (!response.ok) {
            throw new Error(`Failed to load ${file}`);
        }

        element.innerHTML = await response.text();
    } catch (error) {
        console.error(error);
    }
}

function normalizePath(path) {
    if (!path || path === "/") {
        return "/index.html";
    }

    if (path.endsWith("/")) {
        return `${path}index.html`;
    }

    return path;
}

function isRoundtablePath(path) {
    return (
        path === "/roundtable" ||
        path === "/roundtable/index.html" ||
        path.startsWith("/roundtable/")
    );
}

function setActiveNavigation() {
    const currentPath = normalizePath(window.location.pathname);
    const navigationLinks = document.querySelectorAll(".header-navigation a");

    navigationLinks.forEach((link) => {
        const linkPath = normalizePath(new URL(link.href).pathname);

        link.classList.remove("active");

        if (linkPath.includes("/roundtable") && isRoundtablePath(currentPath)) {
            if (
                linkPath.includes("application-form") ||
                linkPath.includes("login") ||
                linkPath.includes("register")
            ) {
                if (currentPath === linkPath) {
                    link.classList.add("active");
                }
                return;
            }

            if (
                !currentPath.includes("application-form") &&
                !currentPath.includes("login") &&
                !currentPath.includes("register")
            ) {
                link.classList.add("active");
            }
            return;
        }

        if (currentPath === linkPath) {
            link.classList.add("active");
        }
    });
}

function applyExternalLinks() {
    const adminUrl =
        window.VIKAASGARH_ADMIN_URL ||
        (window.location.port === "5500" || window.location.port === "5501"
            ? `${window.location.protocol}//${window.location.hostname}:3000/admin`
            : "/admin");

    const adminLink = document.querySelector(
        '.header-navigation a[data-admin-link], .header-navigation a[href="/admin"]'
    );

    if (adminLink) {
        adminLink.href = adminUrl;
        adminLink.target = adminUrl.startsWith("http") ? "_blank" : "";
        adminLink.rel = adminUrl.startsWith("http")
            ? "noopener noreferrer"
            : "";
    }
}

function setupMobileNavigation() {
    const toggle = document.querySelector(".header-menu-toggle");
    const navigation = document.querySelector(".header-navigation");

    if (!toggle || !navigation) {
        return;
    }

    toggle.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    navigation.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navigation.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open menu");
        });
    });
}

async function renderAuthMenu() {
    const authSlot = document.getElementById("header-auth");
    const api = window.VikaasGarhApi;

    if (!authSlot) {
        return;
    }

    if (!api?.getCurrentUser) {
        authSlot.innerHTML = `
            <a href="/roundtable/login.html">Log in</a>
            <a href="/roundtable/register.html">Sign up</a>
        `;
        return;
    }

    let user = null;

    try {
        user = await api.getCurrentUser();
    } catch (error) {
        console.warn("Unable to load auth state:", error);
    }

    if (!user) {
        authSlot.innerHTML = `
            <a href="/roundtable/login.html">Log in</a>
            <a href="/roundtable/register.html">Sign up</a>
        `;
        return;
    }

    const label = user.name || user.email || "Account";

    authSlot.innerHTML = `
        <span class="header-auth-user" title="${label}">${label}</span>
        <button type="button" class="header-auth-logout" id="header-logout-button">Log out</button>
    `;

    const logoutButton = document.getElementById("header-logout-button");
    logoutButton?.addEventListener("click", async () => {
        try {
            await api.logout();
            window.location.reload();
        } catch (error) {
            console.error(error);
            alert(error instanceof Error ? error.message : "Unable to log out.");
        }
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    await loadComponent("header", "/partials/header.html");
    applyExternalLinks();
    await renderAuthMenu();
    setActiveNavigation();
    setupMobileNavigation();
});

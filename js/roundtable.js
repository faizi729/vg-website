"use strict";

document.addEventListener("DOMContentLoaded", async () => {
    const api = window.VikaasGarhApi;

    if (!api) {
        console.error("VikaasGarh API client is missing.");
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
        if (!value) {
            return fallback;
        }

        try {
            const url = new URL(value, window.location.origin);

            if (
                url.protocol === "http:" ||
                url.protocol === "https:"
            ) {
                return url.href;
            }
        } catch (error) {
            console.warn("Invalid URL ignored:", value, error);
        }

        return fallback;
    };

    const parseDateOnly = (dateValue) => {
        const [year, month, day] = String(dateValue)
            .split("-")
            .map(Number);

        return new Date(
            Date.UTC(year, month - 1, day)
        );
    };

    const formatDate = (dateValue) =>
        new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        }).format(parseDateOnly(dateValue));

    const formatDay = (dateValue) =>
        new Intl.DateTimeFormat("en-IN", {
            weekday: "long",
            timeZone: "UTC"
        }).format(parseDateOnly(dateValue));

    const formatTime = (timeValue) => {
        const [rawHour = 0, rawMinute = 0] =
            String(timeValue)
                .split(":")
                .map(Number);

        const period =
            rawHour >= 12 ? "PM" : "AM";

        const hour =
            rawHour % 12 || 12;

        const minute =
            String(rawMinute).padStart(2, "0");

        return `${String(hour).padStart(
            2,
            "0"
        )}:${minute} ${period}`;
    };

    const formatTimeRange = (
        startTime,
        endTime
    ) =>
        `${formatTime(startTime)} – ${formatTime(
            endTime
        )}`;

    const formatFee = (
        feeType,
        feeAmount
    ) => {
        if (
            String(feeType).toLowerCase() ===
            "free"
        ) {
            return "Free";
        }

        const amount =
            Number(feeAmount || 0);

        return `₹${amount.toLocaleString(
            "en-IN",
            {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            }
        )}`;
    };

    /* PARTNERS */

    const initialisePartnerMarquees = () => {
        const marquees =
            document.querySelectorAll(
                ".roundtable-partners-marquee"
            );

        marquees.forEach((marquee) => {
            const track =
                marquee.querySelector(
                    ".roundtable-partners-track"
                );

            const originalGroup =
                track?.querySelector(
                    ".roundtable-partners-group"
                );

            if (!track || !originalGroup) {
                return;
            }

            track
                .querySelectorAll(
                    ".roundtable-partners-group"
                )
                .forEach((group, index) => {
                    if (index > 0) {
                        group.remove();
                    }
                });

            const reducedMotionQuery =
                window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                );

            const configuredSpeed =
                Number(
                    marquee.dataset.speed
                );

            const speed =
                Number.isFinite(
                    configuredSpeed
                ) &&
                configuredSpeed > 0
                    ? configuredSpeed
                    : 42;

            let groupWidth = 0;
            let position = 0;
            let previousTime = 0;
            let animationFrameId = 0;
            let rebuildTimer = 0;

            const stopAnimation = () => {
                if (animationFrameId) {
                    cancelAnimationFrame(
                        animationFrameId
                    );

                    animationFrameId = 0;
                }
            };

            const removeClones = () => {
                track
                    .querySelectorAll(
                        '[data-marquee-clone="true"]'
                    )
                    .forEach((clone) =>
                        clone.remove()
                    );
            };

            const createClone = () => {
                const clone =
                    originalGroup.cloneNode(
                        true
                    );

                clone.removeAttribute("id");

                clone.setAttribute(
                    "aria-hidden",
                    "true"
                );

                clone.dataset.marqueeClone =
                    "true";

                clone
                    .querySelectorAll("a")
                    .forEach((link) => {
                        link.tabIndex = -1;

                        link.removeAttribute(
                            "aria-label"
                        );
                    });

                clone
                    .querySelectorAll("object")
                    .forEach((object) => {
                        object.tabIndex = -1;

                        object.setAttribute(
                            "aria-hidden",
                            "true"
                        );

                        object.removeAttribute(
                            "aria-label"
                        );
                    });

                track.appendChild(clone);
            };

            const animate = (
                currentTime
            ) => {
                if (!previousTime) {
                    previousTime =
                        currentTime;
                }

                const elapsedSeconds =
                    Math.min(
                        (
                            currentTime -
                            previousTime
                        ) / 1000,
                        0.05
                    );

                previousTime =
                    currentTime;

                position -=
                    speed *
                    elapsedSeconds;

                if (
                    position <=
                    -groupWidth
                ) {
                    position +=
                        groupWidth;
                }

                track.style.transform =
                    `translate3d(${position}px, 0, 0)`;

                animationFrameId =
                    requestAnimationFrame(
                        animate
                    );
            };

            const buildMarquee = () => {
                stopAnimation();
                removeClones();

                track.style.animation =
                    "none";

                track.style.transform =
                    "translate3d(0, 0, 0)";

                groupWidth =
                    originalGroup
                        .getBoundingClientRect()
                        .width;

                if (!groupWidth) {
                    return;
                }

                createClone();

                while (
                    track.scrollWidth <
                    marquee.clientWidth +
                        groupWidth
                ) {
                    createClone();
                }

                position = 0;
                previousTime = 0;

                if (
                    !reducedMotionQuery.matches
                ) {
                    animationFrameId =
                        requestAnimationFrame(
                            animate
                        );
                }
            };

            const scheduleRebuild = () => {
                window.clearTimeout(
                    rebuildTimer
                );

                rebuildTimer =
                    window.setTimeout(
                        buildMarquee,
                        120
                    );
            };

            const resizeObserver =
                new ResizeObserver(
                    scheduleRebuild
                );

            resizeObserver.observe(
                marquee
            );

            resizeObserver.observe(
                originalGroup
            );

            reducedMotionQuery.addEventListener(
                "change",
                buildMarquee
            );

            buildMarquee();
        });
    };

    const loadRoundtablePartners =
        async () => {
            const partnersGroup =
                document.getElementById(
                    "roundtable-partners-group"
                ) ||
                document.querySelector(
                    ".roundtable-partners-group"
                );

            if (!partnersGroup) {
                return;
            }

            let partners = [];

            try {
                partners = await api.getPartners();
            } catch (error) {
                console.error(
                    "Unable to load Roundtable partners:",
                    error
                );

                return;
            }

            partnersGroup.replaceChildren();

            partners.forEach(
                (partner) => {
                    const partnerLink =
                        document.createElement(
                            "a"
                        );

                    partnerLink.className =
                        "roundtable-partner";

                    partnerLink.href =
                        safeUrl(
                            partner.website
                        );

                    partnerLink.target =
                        "_blank";

                    partnerLink.rel =
                        "noopener noreferrer";

                    partnerLink.setAttribute(
                        "aria-label",
                        `Visit ${partner.name} website`
                    );

                    if (
                        partner.logo
                    ) {
                        const partnerLogo =
                            document.createElement(
                                "object"
                            );

                        const fallbackName =
                            document.createElement(
                                "span"
                            );

                        fallbackName.className =
                            "roundtable-partner-name";

                        partnerLogo.data =
                            safeUrl(
                                partner.logo,
                                ""
                            );

                        partnerLogo.type =
                            "image/png";

                        partnerLogo.setAttribute(
                            "aria-label",
                            `${partner.name} logo`
                        );

                        fallbackName.textContent =
                            partner.name;

                        partnerLogo.appendChild(
                            fallbackName
                        );

                        partnerLink.appendChild(
                            partnerLogo
                        );
                    } else {
                        const partnerName =
                            document.createElement(
                                "span"
                            );

                        partnerName.className =
                            "roundtable-partner-name";

                        partnerName.textContent =
                            partner.name;

                        partnerLink.appendChild(
                            partnerName
                        );
                    }

                    partnersGroup.appendChild(
                        partnerLink
                    );
                }
            );

            if (partners.length) {
                initialisePartnerMarquees();
            }
        };

    /* UPCOMING ROUNDTABLES */

    const createUpcomingCard = (
        roundtable,
        index = 0
    ) => {
        const number = String(
            roundtable.roundtableNumber || index + 1
        ).padStart(2, "0");

        const mode = String(
            roundtable.mode
        ).toLowerCase();

        const modeLabel =
            mode === "online"
                ? "Online"
                : "Offline";

        const modeIcon =
            mode === "online"
                ? "fa-video"
                : "fa-location-dot";

        const placeLabel =
            mode === "online"
                ? "Platform"
                : "Location";

        const placeValue =
            mode === "online"
                ? roundtable.platform || "Online"
                : roundtable.location || "TBA";

        const fee = formatFee(
            roundtable.feeType,
            roundtable.feeAmount
        );

        const feeClass =
            roundtable.feeType ===
            "free"
                ? " roundtable-upcoming-fee-free"
                : "";

        const slug =
            encodeURIComponent(
                roundtable.slug
            );

        const imageUrl = safeUrl(
            roundtable.image,
            ""
        );

        const imageAlt =
            roundtable.title;

        return `
            <article
                class="roundtable-upcoming-card"
                data-roundtable-id="${escapeHtml(
                    roundtable.id
                )}"
            >
                <div class="roundtable-upcoming-card-media">
                    <img
                        src="${escapeHtml(
                            imageUrl
                        )}"
                        alt="${escapeHtml(
                            imageAlt
                        )}"
                        loading="lazy"
                        decoding="async"
                    >

                    <div
                        class="roundtable-upcoming-card-overlay"
                        aria-hidden="true"
                    ></div>

                    <span class="roundtable-upcoming-mode">
                        <i
                            class="fa-solid ${modeIcon}"
                            aria-hidden="true"
                        ></i>
                        ${modeLabel}
                    </span>

                    <span
                        class="roundtable-upcoming-card-number"
                        aria-hidden="true"
                    >
                        ${number}
                    </span>
                </div>

                <div class="roundtable-upcoming-card-body">
                    <h3 class="roundtable-upcoming-card-title">
                        ${escapeHtml(
                            roundtable.title
                        )}
                    </h3>

                    <div class="roundtable-upcoming-details">
                        <div class="roundtable-upcoming-detail">
                            <span class="roundtable-upcoming-detail-label">
                                Date
                            </span>

                            <strong class="roundtable-upcoming-detail-value">
                                ${escapeHtml(roundtable.date)}
                            </strong>
                        </div>

                        <div class="roundtable-upcoming-detail">
                            <span class="roundtable-upcoming-detail-label">
                                Day
                            </span>

                            <strong class="roundtable-upcoming-detail-value">
                                ${escapeHtml(roundtable.day)}
                            </strong>
                        </div>

                        <div class="roundtable-upcoming-detail">
                            <span class="roundtable-upcoming-detail-label">
                                Time
                            </span>

                            <strong class="roundtable-upcoming-detail-value">
                                ${escapeHtml(roundtable.time)}
                            </strong>
                        </div>

                        <div class="roundtable-upcoming-detail">
                            <span class="roundtable-upcoming-detail-label">
                                Fee
                            </span>

                            <strong
                                class="roundtable-upcoming-detail-value${feeClass}"
                            >
                                ${fee}
                            </strong>
                        </div>

                        <div
                            class="roundtable-upcoming-detail roundtable-upcoming-detail-wide"
                        >
                            <span class="roundtable-upcoming-detail-label">
                                ${placeLabel}
                            </span>

                            <strong class="roundtable-upcoming-detail-value">
                                ${escapeHtml(placeValue)}
                            </strong>
                        </div>
                    </div>

                    <div class="roundtable-upcoming-card-actions">
                        <a
                            href="/roundtable/application-form?roundtable=${slug}"
                            class="roundtable-upcoming-button roundtable-upcoming-button-apply"
                        >
                            <span>
                                Apply Now
                            </span>

                            <span
                                class="roundtable-upcoming-apply-arrow"
                                aria-hidden="true"
                            >
                                <i class="fa-solid fa-arrow-right"></i>
                            </span>
                        </a>

                        <a
                            href="/roundtable/details/${slug}"
                            class="roundtable-upcoming-button roundtable-upcoming-button-details"
                        >
                            View Details
                        </a>
                    </div>
                </div>
            </article>
        `;
    };

    const loadUpcomingRoundtables =
        async () => {
            const upcomingGrid =
                document.getElementById(
                    "roundtable-upcoming-grid"
                ) ||
                document.querySelector(
                    ".roundtable-upcoming-grid"
                );

            if (!upcomingGrid) {
                return;
            }

            const upcomingSection =
                upcomingGrid.closest(
                    ".roundtable-upcoming"
                );

            let data = [];

            try {
                data = (await api.getRoundtables("upcoming")).slice(0, 3);
            } catch (error) {
                console.error(
                    "Unable to load upcoming Roundtables:",
                    error
                );

                if (upcomingSection) {
                    upcomingSection.hidden = true;
                }

                return;
            }

            if (!data.length) {
                if (upcomingSection) {
                    upcomingSection.hidden = true;
                }
                upcomingGrid.innerHTML = "";
                return;
            }

            if (upcomingSection) {
                upcomingSection.hidden = false;
            }

            upcomingGrid.innerHTML = data
                .map(createUpcomingCard)
                .join("");
        };

    /* PANELISTS */

    const createPanelistCard = (
        panelist
    ) => {
        const fullName = escapeHtml(
            panelist.fullName
        );

        const designation = escapeHtml(
            panelist.designation
        );

        const organization = escapeHtml(
            panelist.organization
        );

        const photoUrl = safeUrl(
            panelist.photo,
            ""
        );

        const linkedinRaw =
            window.VikaasGarhModels?.getProfileIconUrl(
                panelist,
                "linkedin"
            ) || "";

        const websiteRaw =
            window.VikaasGarhModels?.getProfileIconUrl(
                panelist,
                "website"
            ) || "";

        const linkedinUrl = linkedinRaw
            ? safeUrl(linkedinRaw, "")
            : "";

        const websiteUrl = websiteRaw
            ? safeUrl(websiteRaw, "")
            : "";

        const linkedinLink =
            linkedinUrl
                ? `
                    <a
                        href="${escapeHtml(
                            linkedinUrl
                        )}"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="View ${fullName} on LinkedIn"
                    >
                        <i
                            class="fa-brands fa-linkedin-in"
                            aria-hidden="true"
                        ></i>
                    </a>
                `
                : "";

        const websiteLink =
            websiteUrl
                ? `
                    <a
                        href="${escapeHtml(
                            websiteUrl
                        )}"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Visit ${fullName} website"
                    >
                        <i
                            class="fa-solid fa-arrow-up-right-from-square"
                            aria-hidden="true"
                        ></i>
                    </a>
                `
                : "";

        const profileLinks =
            linkedinLink ||
            websiteLink
                ? `
                    <div
                        class="roundtable-panelist-profiles"
                        aria-label="${fullName} profiles"
                    >
                        ${linkedinLink}
                        ${websiteLink}
                    </div>
                `
                : "";

        return `
            <article
                class="roundtable-panelist-card"
                data-panelist-id="${escapeHtml(
                    panelist.id
                )}"
            >
                <div class="roundtable-panelist-photo">
                    <img
                        src="${escapeHtml(
                            photoUrl
                        )}"
                        alt="${fullName}"
                        loading="lazy"
                        decoding="async"
                    >

                    <div
                        class="roundtable-panelist-photo-overlay"
                        aria-hidden="true"
                    ></div>

                    ${profileLinks}
                </div>

                <div class="roundtable-panelist-content">
                    <h3 class="roundtable-panelist-name">
                        ${fullName}
                    </h3>

                    <p class="roundtable-panelist-designation">
                        ${designation}
                    </p>

                    <p class="roundtable-panelist-organization">
                        ${organization}
                    </p>
                </div>
            </article>
        `;
    };

    const loadPanelists = async () => {
        const panelistsGrid =
            document.getElementById(
                "roundtable-panelists-grid"
            );

        if (!panelistsGrid) {
            return;
        }

        let data = [];

        try {
            data = (await api.getPanelists()).slice(0, 8);
        } catch (error) {
            console.error(
                "Unable to load Panelists:",
                error
            );

            return;
        }

        panelistsGrid.innerHTML = data
            .map(createPanelistCard)
            .join("");

        panelistsGrid
            .querySelectorAll(
                ".roundtable-panelist-photo img"
            )
            .forEach((image) => {
                image.addEventListener(
                    "error",
                    () => {
                        image.style.display =
                            "none";
                    }
                );
            });
    };

    /* PAST ROUNDTABLES */

    const createPastCard = (
        roundtable,
        index = 0
    ) => {
        const number = String(
            roundtable.roundtableNumber || index + 1
        ).padStart(2, "0");

        const mode = String(
            roundtable.mode
        ).toLowerCase();

        const modeLabel =
            mode === "online"
                ? "Online"
                : "Offline";

        const modeIcon =
            mode === "online"
                ? "fa-video"
                : "fa-location-dot";

        const placeLabel =
            mode === "online"
                ? "Platform"
                : "Location";

        const placeValue =
            mode === "online"
                ? roundtable.platform || "Online"
                : roundtable.location || "TBA";

        const fee = formatFee(
            roundtable.feeType,
            roundtable.feeAmount
        );

        const slug =
            encodeURIComponent(
                roundtable.slug
            );

        const imageUrl = safeUrl(
            roundtable.image,
            ""
        );

        const imageAlt = roundtable.title;

        const recordingUrl = safeUrl(
            roundtable.recordingUrl,
            ""
        );

        const recordingButton =
            recordingUrl
                ? `
                    <a
                        href="${escapeHtml(
                            recordingUrl
                        )}"
                        class="roundtable-past-button roundtable-past-button-recording"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <span class="roundtable-past-recording-content">
                            <span>
                                Watch Recording
                            </span>
                        </span>

                        <span
                            class="roundtable-past-recording-arrow"
                            aria-hidden="true"
                        >
                            <i class="fa-solid fa-arrow-right"></i>
                        </span>
                    </a>
                `
                : `
                    <span
                        class="roundtable-past-button roundtable-past-button-recording"
                        aria-disabled="true"
                    >
                        <span class="roundtable-past-recording-content">
                            <span>
                                Recording Coming Soon
                            </span>
                        </span>

                        <span
                            class="roundtable-past-recording-arrow"
                            aria-hidden="true"
                        >
                            <i class="fa-solid fa-clock"></i>
                        </span>
                    </span>
                `;

        return `
            <article
                class="roundtable-past-card"
                data-roundtable-id="${escapeHtml(
                    roundtable.id
                )}"
            >
                <div class="roundtable-past-card-media">
                    <img
                        src="${escapeHtml(
                            imageUrl
                        )}"
                        alt="${escapeHtml(
                            imageAlt
                        )}"
                        loading="lazy"
                        decoding="async"
                    >

                    <div
                        class="roundtable-past-card-overlay"
                        aria-hidden="true"
                    ></div>

                    <span class="roundtable-past-mode">
                        <i
                            class="fa-solid ${modeIcon}"
                            aria-hidden="true"
                        ></i>
                        ${modeLabel}
                    </span>

                    <span
                        class="roundtable-past-card-number"
                        aria-hidden="true"
                    >
                        ${number}
                    </span>
                </div>

                <div class="roundtable-past-card-body">
                    <h3 class="roundtable-past-card-title">
                        ${escapeHtml(
                            roundtable.title
                        )}
                    </h3>

                    <div class="roundtable-past-details">
                        <div class="roundtable-past-detail">
                            <span class="roundtable-past-detail-label">
                                Date
                            </span>

                            <strong class="roundtable-past-detail-value">
                                ${escapeHtml(roundtable.date)}
                            </strong>
                        </div>

                        <div class="roundtable-past-detail">
                            <span class="roundtable-past-detail-label">
                                Day
                            </span>

                            <strong class="roundtable-past-detail-value">
                                ${escapeHtml(roundtable.day)}
                            </strong>
                        </div>

                        <div class="roundtable-past-detail">
                            <span class="roundtable-past-detail-label">
                                Time
                            </span>

                            <strong class="roundtable-past-detail-value">
                                ${escapeHtml(roundtable.time)}
                            </strong>
                        </div>

                        <div class="roundtable-past-detail">
                            <span class="roundtable-past-detail-label">
                                Fee
                            </span>

                            <strong class="roundtable-past-detail-value">
                                ${fee}
                            </strong>
                        </div>

                        <div
                            class="roundtable-past-detail roundtable-past-detail-wide"
                        >
                            <span class="roundtable-past-detail-label">
                                ${placeLabel}
                            </span>

                            <strong class="roundtable-past-detail-value">
                                ${escapeHtml(placeValue)}
                            </strong>
                        </div>
                    </div>

                    <div class="roundtable-past-card-actions">
                        ${recordingButton}

                        <a
                            href="/roundtable/details/${slug}"
                            class="roundtable-past-button roundtable-past-button-details"
                        >
                            View Details
                        </a>
                    </div>
                </div>
            </article>
        `;
    };

    const loadPastRoundtables =
        async () => {
            const pastGrid =
                document.getElementById(
                    "roundtable-past-grid"
                ) ||
                document.querySelector(
                    ".roundtable-past-grid"
                );

            if (!pastGrid) {
                return;
            }

            const pastSection =
                pastGrid.closest(
                    ".roundtable-past"
                );

            let data = [];

            try {
                data = (await api.getRoundtables("past")).slice(0, 3);
            } catch (error) {
                console.error(
                    "Unable to load past Roundtables:",
                    error
                );

                if (pastSection) {
                    pastSection.hidden = true;
                }

                return;
            }

            if (!data.length) {
                if (pastSection) {
                    pastSection.hidden = true;
                }
                pastGrid.innerHTML = "";
                return;
            }

            if (pastSection) {
                pastSection.hidden = false;
            }

            pastGrid.innerHTML = data
                .map(createPastCard)
                .join("");
        };

    /* FAQ */

    const createFaqItem = (
        faq,
        index
    ) => {
        const openAttribute =
            index === 0
                ? " open"
                : "";

        return `
            <details
                class="roundtable-faq-item"
                name="roundtable-faq"
                data-faq-id="${escapeHtml(
                    faq.id
                )}"
                ${openAttribute}
            >
                <summary class="roundtable-faq-question">
                    <span>
                        ${escapeHtml(
                            faq.question
                        )}
                    </span>

                    <span
                        class="roundtable-faq-toggle"
                        aria-hidden="true"
                    ></span>
                </summary>

                <div class="roundtable-faq-answer">
                    <p>
                        ${escapeHtml(
                            faq.answer
                        )}
                    </p>
                </div>
            </details>
        `;
    };

    const initialiseFaqAccordion = (
        faqList
    ) => {
        const faqItems =
            faqList.querySelectorAll(
                ".roundtable-faq-item"
            );

        faqItems.forEach(
            (currentItem) => {
                currentItem.addEventListener(
                    "toggle",
                    () => {
                        if (
                            !currentItem.open
                        ) {
                            return;
                        }

                        faqItems.forEach(
                            (otherItem) => {
                                if (
                                    otherItem !==
                                    currentItem
                                ) {
                                    otherItem.open =
                                        false;
                                }
                            }
                        );
                    }
                );
            }
        );
    };

    const loadRoundtableFaqs =
        async () => {
            const faqList =
                document.getElementById(
                    "roundtable-faq-list"
                );

            if (!faqList) {
                return;
            }

            let data = [];

            try {
                data = (await api.getFaqs()).slice(0, 5);
            } catch (error) {
                console.error(
                    "Unable to load Roundtable FAQs:",
                    error
                );

                return;
            }

            faqList.innerHTML = data
                .map(createFaqItem)
                .join("");

            initialiseFaqAccordion(
                faqList
            );
        };

    await Promise.all([
        loadRoundtablePartners(),
        loadUpcomingRoundtables(),
        loadPanelists(),
        loadPastRoundtables(),
        loadRoundtableFaqs()
    ]);
});
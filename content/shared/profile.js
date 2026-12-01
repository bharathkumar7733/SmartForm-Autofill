(() => {
  const PROFILE_KEY = "smartFormProfile";
  const PROFILE_FIELDS_LIST = [
    "fullName",
    "rollNumber",
    "college",
    "branch",
    "startYear",
    "endYear",
    "mobile",
    "email",
    "location"
  ];

  const MICROSOFT_FORMS_HOST_RE = /^([a-z0-9-]+\.)*(forms\.office\.com|forms\.microsoft\.com|forms\.cloud\.microsoft)$/i;

  function sanitizeProfile(raw = {}) {
    const clean = {};
    for (const key of PROFILE_FIELDS_LIST) {
      clean[key] = String(raw[key] ?? "").trim();
    }
    return clean;
  }

  function hasAnyProfileValue(profile = {}) {
    return PROFILE_FIELDS_LIST.some((key) => String(profile[key] ?? "").trim().length > 0);
  }

  function profilesEqual(a = {}, b = {}) {
    return PROFILE_FIELDS_LIST.every((key) => String(a[key] ?? "").trim() === String(b[key] ?? "").trim());
  }

  function validateProfile(profile = {}) {
    const clean = sanitizeProfile(profile);
    const errors = {};

    if (clean.startYear) {
      const year = Number(clean.startYear);
      if (!/^\d{4}$/.test(clean.startYear) || year < 1950 || year > 2100) {
        errors.startYear = "Enter a valid 4-digit start year (e.g. 2023).";
      }
    }

    if (clean.endYear) {
      const year = Number(clean.endYear);
      if (!/^\d{4}$/.test(clean.endYear) || year < 1950 || year > 2100) {
        errors.endYear = "Enter a valid 4-digit end year (e.g. 2027).";
      }
    }

    if (!errors.startYear && !errors.endYear && clean.startYear && clean.endYear) {
      if (Number(clean.startYear) > Number(clean.endYear)) {
        errors.endYear = "End year cannot be earlier than start year.";
      }
    }

    if (clean.mobile) {
      const digits = clean.mobile.replace(/\D/g, "");
      if (!/^[+\d][\d\s\-().]+$/.test(clean.mobile) || digits.length < 7 || digits.length > 15) {
        errors.mobile = "Enter a valid mobile number (7–15 digits).";
      }
    }

    if (clean.email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
        errors.email = "Enter a valid email address (e.g. you@gmail.com).";
      }
    }

    const firstField = Object.keys(errors)[0] || null;
    return {
      valid: firstField === null,
      errors,
      firstField,
      firstMessage: firstField ? errors[firstField] : ""
    };
  }

  function detectPlatform(url) {
    if (!url || typeof url !== "string") {
      return {
        platform: "unsupported",
        label: "Unsupported website",
        ok: false,
        reason: "unsupported",
        message: "Open a Google Form or Microsoft Form first."
      };
    }

    let parsed;
    try {
      parsed = new URL(url);
    } catch (_) {
      return {
        platform: "unsupported",
        label: "Unsupported website",
        ok: false,
        reason: "unsupported",
        message: "Open a Google Form or Microsoft Form first."
      };
    }

    if (parsed.protocol !== "https:") {
      return {
        platform: "unsupported",
        label: "Unsupported website",
        ok: false,
        reason: "unsupported",
        message: "Open a Google Form or Microsoft Form first."
      };
    }

    if (parsed.hostname === "docs.google.com" && parsed.pathname.startsWith("/forms/")) {
      if (/\/edit(?:\/|$)/i.test(parsed.pathname)) {
        return {
          platform: "google_forms",
          label: "Google Forms",
          ok: false,
          reason: "editor",
          message: "This looks like the Google Form editor. Open the fillable form view to autofill."
        };
      }
      return {
        platform: "google_forms",
        label: "Google Forms",
        ok: true,
        reason: "ok",
        message: ""
      };
    }

    if (MICROSOFT_FORMS_HOST_RE.test(parsed.hostname)) {
      if (/\/DesignPage/i.test(parsed.pathname)) {
        return {
          platform: "microsoft_forms",
          label: "Microsoft Forms",
          ok: false,
          reason: "editor",
          message: "This looks like the Microsoft Form designer. Open Preview or the shared form link to autofill."
        };
      }
      return {
        platform: "microsoft_forms",
        label: "Microsoft Forms",
        ok: true,
        reason: "ok",
        message: ""
      };
    }

    return {
      platform: "unsupported",
      label: "Unsupported website",
      ok: false,
      reason: "unsupported",
      message: "Open a Google Form or Microsoft Form first."
    };
  }

  const api = {
    PROFILE_KEY,
    PROFILE_FIELDS_LIST,
    MICROSOFT_FORMS_HOST_RE,
    sanitizeProfile,
    hasAnyProfileValue,
    profilesEqual,
    validateProfile,
    detectPlatform
  };

  if (typeof globalThis !== "undefined") {
    globalThis.SmartFormShared = globalThis.SmartFormShared || {};
    globalThis.SmartFormShared.profile = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

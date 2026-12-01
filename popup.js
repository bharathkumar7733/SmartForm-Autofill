(() => {
  const PROFILE_KEY = "smartFormProfile";
  const PROFILE_FIELDS = [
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

  function sanitizeProfile(raw = {}) {
    const clean = {};
    for (const key of PROFILE_FIELDS) {
      clean[key] = String(raw[key] ?? "").trim();
    }
    return clean;
  }

  function hasAnyProfileValue(profile = {}) {
    return PROFILE_FIELDS.some((key) => String(profile[key] ?? "").trim().length > 0);
  }

  function profilesEqual(a = {}, b = {}) {
    return PROFILE_FIELDS.every((key) => String(a[key] ?? "").trim() === String(b[key] ?? "").trim());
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

  function checkGoogleFormUrl(url) {
    if (!url || typeof url !== "string") {
      return { ok: false, reason: "unsupported", message: "Open a Google Form first (docs.google.com/forms)." };
    }
    if (!url.startsWith("https://docs.google.com/forms/")) {
      return { ok: false, reason: "unsupported", message: "Open a Google Form first (docs.google.com/forms)." };
    }
    if (/^https:\/\/docs\.google\.com\/forms\/.*\/edit(?:[/?#]|$)/i.test(url)) {
      return {
        ok: false,
        reason: "editor",
        message: "This looks like the Google Form editor. Open the fillable form view to autofill."
      };
    }
    return { ok: true, reason: "ok", message: "" };
  }

  function initPopup() {
    const form = document.getElementById("profileForm");
    const saveStatus = document.getElementById("saveStatus");
    const message = document.getElementById("message");
    const fillButton = document.getElementById("fillButton");
    const resultsBox = document.getElementById("resultsBox");
    const resultsBadges = document.getElementById("resultsBadges");
    const resultsList = document.getElementById("resultsList");
    if (!form || !saveStatus || !message || !fillButton) return;

    let lastSavedProfile = sanitizeProfile();

    function readForm() {
      return sanitizeProfile(Object.fromEntries(new FormData(form).entries()));
    }

    function writeForm(profile = {}) {
      for (const key of PROFILE_FIELDS) {
        const input = form.elements.namedItem(key);
        if (input) input.value = profile[key] ?? "";
      }
    }

    function clearInvalidMarks() {
      for (const key of PROFILE_FIELDS) {
        const input = form.elements.namedItem(key);
        if (input) input.classList.remove("invalid");
      }
    }

    function applyValidationErrors(validation) {
      clearInvalidMarks();
      for (const field of Object.keys(validation.errors)) {
        const input = form.elements.namedItem(field);
        if (input) input.classList.add("invalid");
      }
      if (validation.firstField) {
        const firstInput = form.elements.namedItem(validation.firstField);
        if (firstInput) firstInput.focus();
      }
    }

    function setSaveStatus(text, tone = "") {
      saveStatus.textContent = text;
      saveStatus.className = tone;
    }

    function setMessage(text, tone = "") {
      message.textContent = text;
      message.className = tone;
    }

    function clearResults() {
      if (!resultsBox) return;
      resultsBox.hidden = true;
      resultsBadges.textContent = "";
      resultsList.textContent = "";
    }

    function addBadge(text, cls) {
      const badge = document.createElement("span");
      badge.className = `badge ${cls}`;
      badge.textContent = text;
      resultsBadges.appendChild(badge);
    }

    function addListItem(text) {
      const li = document.createElement("li");
      li.textContent = text;
      resultsList.appendChild(li);
    }

    function renderResults(response) {
      if (!resultsBox || !response?.summary) {
        clearResults();
        return;
      }
      const { summary, details } = response;
      resultsBadges.textContent = "";
      resultsList.textContent = "";

      if (summary.filled > 0) addBadge(`${summary.filled} filled`, "badge-filled");
      if (summary.skippedAlreadyFilled > 0) addBadge(`${summary.skippedAlreadyFilled} already filled`, "badge-skipped");
      if (summary.ambiguous > 0) addBadge(`${summary.ambiguous} ambiguous`, "badge-warn");
      if (summary.failed > 0) addBadge(`${summary.failed} option mismatch`, "badge-warn");
      if (summary.missingProfileValue > 0) addBadge(`${summary.missingProfileValue} blank in profile`, "badge-muted");
      if (summary.unmatched > 0) addBadge(`${summary.unmatched} unmatched`, "badge-muted");

      const notes = [];
      for (const item of details?.filled || []) {
        if (item.field === "emailRecording") {
          notes.push(`Checked: ${item.question}`);
        }
      }
      for (const item of details?.failed || []) {
        notes.push(`Check "${item.question}" (${item.reason || "option not matched"})`);
      }
      for (const q of details?.ambiguous || []) {
        notes.push(`Skipped ambiguous: "${q}"`);
      }
      for (const item of details?.missingProfileValue || []) {
        notes.push(`Profile blank for: "${item.question}"`);
      }
      for (const q of (details?.unmatched || []).slice(0, 5)) {
        notes.push(`Not matched: "${q}"`);
      }
      const extraUnmatched = (details?.unmatched?.length || 0) - 5;
      if (extraUnmatched > 0) {
        notes.push(`+${extraUnmatched} more unmatched question(s)`);
      }

      for (const note of notes) {
        addListItem(note);
      }

      resultsBox.hidden = resultsBadges.children.length === 0 && resultsList.children.length === 0;
    }

    async function saveProfile(profile) {
      const validation = validateProfile(profile);
      if (!validation.valid) {
        applyValidationErrors(validation);
        setSaveStatus("Invalid input", "error");
        setMessage(validation.firstMessage, "error");
        return false;
      }

      clearInvalidMarks();
      const clean = sanitizeProfile(profile);
      try {
        await chrome.storage.local.set({ [PROFILE_KEY]: clean });
        lastSavedProfile = clean;
        writeForm(clean);
        setSaveStatus("Saved locally ✓", "saved");
        return true;
      } catch (error) {
        setSaveStatus("Save failed", "error");
        setMessage("Could not save profile to local Chrome storage.", "error");
        return false;
      }
    }

    async function loadProfile() {
      const result = await chrome.storage.local.get(PROFILE_KEY);
      const stored = result?.[PROFILE_KEY];
      lastSavedProfile = sanitizeProfile(stored || {});
      writeForm(lastSavedProfile);
      if (stored && hasAnyProfileValue(lastSavedProfile)) {
        setSaveStatus("Profile loaded", "saved");
      } else {
        setSaveStatus("Not saved", "");
      }
    }

    form.addEventListener("input", () => {
      clearInvalidMarks();
      const current = readForm();
      if (profilesEqual(current, lastSavedProfile)) {
        setSaveStatus(hasAnyProfileValue(lastSavedProfile) ? "Saved locally ✓" : "Not saved", hasAnyProfileValue(lastSavedProfile) ? "saved" : "");
      } else {
        setSaveStatus("Unsaved changes", "unsaved");
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearResults();
      const current = readForm();
      const saved = await saveProfile(current);
      if (saved) {
        setMessage(
          hasAnyProfileValue(current)
            ? "Profile saved in this Chrome browser."
            : "Cleared saved profile in this Chrome browser.",
          "success"
        );
      }
    });

    fillButton.addEventListener("click", async () => {
      fillButton.disabled = true;
      clearResults();
      setMessage("Checking the current tab…");

      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tab = tabs?.[0];
        const urlCheck = checkGoogleFormUrl(tab?.url);

        if (!tab?.id || !urlCheck.ok) {
          setMessage(urlCheck.message, "error");
          return;
        }

        const currentForm = readForm();
        if (!profilesEqual(currentForm, lastSavedProfile)) {
          if (!hasAnyProfileValue(currentForm) && !hasAnyProfileValue(lastSavedProfile)) {
            setMessage("Enter and save your profile before autofilling.", "error");
            return;
          }
          const saved = await saveProfile(currentForm);
          if (!saved) return;
        }

        let profile;
        try {
          const result = await chrome.storage.local.get(PROFILE_KEY);
          profile = sanitizeProfile(result?.[PROFILE_KEY] || {});
        } catch (error) {
          setMessage("Could not read your saved profile from local storage.", "error");
          return;
        }

        if (!hasAnyProfileValue(profile)) {
          setMessage("Save your profile before autofilling.", "error");
          return;
        }

        setMessage("Scanning form questions…");
        const response = await chrome.tabs.sendMessage(tab.id, {
          type: "SMARTFORM_AUTOFILL",
          profile
        });

        const filledCount = response?.summary?.filled ?? 0;
        setMessage(
          response?.message || "Autofill finished. Review the form.",
          filledCount > 0 ? "success" : ""
        );
        renderResults(response);
      } catch (error) {
        setMessage("Could not connect to the form. Refresh the Google Form and try again.", "error");
      } finally {
        fillButton.disabled = false;
      }
    });

    loadProfile().catch(() => {
      setSaveStatus("Could not load profile", "error");
      setMessage("Could not read saved profile from local Chrome storage.", "error");
    });
  }

  if (typeof document !== "undefined" && document.getElementById("profileForm")) {
    initPopup();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      PROFILE_KEY,
      PROFILE_FIELDS,
      sanitizeProfile,
      hasAnyProfileValue,
      profilesEqual,
      validateProfile,
      checkGoogleFormUrl,
      initPopup
    };
  }
})();

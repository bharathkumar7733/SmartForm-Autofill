# Changelog

All notable changes to **SmartForm Autofill** are documented in this file.

## [1.2.0] - 2026-12-01

### Added — Microsoft Forms Support & Modular Architecture
- **Platform-Separated Modular Architecture:**
  - Extracted shared logic into `content/shared/profile.js`, `content/shared/matcher.js`, `content/shared/dom-utils.js`, and `content/shared/results.js`.
  - Isolated Google Forms DOM logic in `content/google-forms.js` (preserving all v1.1.1 behavior).
  - Added dedicated Microsoft Forms handler in `content/microsoft-forms.js`.
- **Microsoft Forms Controls & DOM Handling (`content/microsoft-forms.js`):**
  - Supports Microsoft Forms domains (`forms.office.com`, `forms.microsoft.com`, `forms.cloud.microsoft` and subdomains) in `manifest.json` without injecting into unrelated sites.
  - Detects `[data-automation-id="questionItem"]` (with `[role="listitem"]` / `.office-form-question` fallback) and cleans `[data-automation-id="questionTitle"]` labels (stripping question numbers, required markers, and subtitles).
  - Supports short-answer inputs and long-answer textareas with React `_valueTracker` synchronization and `InputEvent` / `change` / `blur` dispatching.
  - Supports choice/radio controls (`[role="radio"]` and `input[type="radio"]`), multiple-answer checkboxes (comma/semicolon/pipe-separated values), and custom dropdowns (`[data-automation-id="dropdownElement"]`, `[aria-haspopup="listbox"]`, `[role="combobox"]`, `[role="listbox"]`, plus native `<select>`) with async option polling, branch alias matching (`IT` ↔ `Information Technology`), post-click state verification, and safe `Escape` cleanup.
  - Never clicks Submit, Next, or Finish buttons.
- **Popup Platform Indicator & Unified Results (`popup.html`, `popup.css`, `popup.js`):**
  - Displays detected tab platform (**Google Forms**, **Microsoft Forms**, or **Unsupported website**) and rejects editor/designer views (`/edit`, `DesignPage*`).
  - Reuses the single `smartFormProfile` local profile across both platforms and renders unified non-PII badges (`filled`, `already filled`, `ambiguous`, `missing profile value`, `failed`, `unmatched`).
- **Testing:** Expanded `tests/test_extension.js` with full Microsoft Forms simulated DOM tests alongside the complete v1.1.1 Google Forms regression suite.

## [1.1.1] - 2026-12-01

### Targeted Fixes & New Features (Google Forms)
1. **Gmail / Email Autofill Fixes:** Detected top Responder-Input email header cards outside `[role="listitem"]`, improved strong email phrases and `institutionalAvoid` handling, and added `InputEvent` dispatch.
2. **Branch Dropdown Selection Fixes:** Excluded collapsed `.ry3kXd` clones while polling `.OA0qNb` portals, added `mousedown` → `mouseup` → `click` sequences, and added post-click selection verification.
3. **Google Forms Email Recording Checkbox:** Added detection and verified ticking of `"Record <email> as the email to be included with my response"` without exposing email PII in popup results.
4. **Repository Preparation:** Added `.gitignore`, MIT `LICENSE`, `assets/.gitkeep`, `screenshots/README.md`, and sanitized `tests/test_extension.js` and `popup.html` placeholders.

## [1.1.0] - 2026-12-01
- Phrase-weighted scoring engine, contextual avoid rules, ambiguity detection, branch alias expansion, location sub-part matching, heading extraction fixes, and privacy-safe popup summary badges.

## [1.0.0] - 2026-12-01
- Initial Manifest V3 MVP for Google Forms using `chrome.storage.local` and manual autofill.

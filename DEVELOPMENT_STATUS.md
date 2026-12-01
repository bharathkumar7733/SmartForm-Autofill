# Development Status

**Project:** SmartForm Autofill (Chrome Extension Manifest V3)  
**Current Version:** `v1.2.0`  
**Google Forms:** Implemented & automated-regression tested (preserves all `v1.1.1` features; live Chrome re-verification recommended after `v1.2.0` modular refactor)  
**Microsoft Forms:** Implemented in `v1.2.0` & automated-tested in simulated DOM (live Chrome verification against real Microsoft Forms pending)  
**Updated:** 2026-12-01

---

## Architecture Status
- **Shared Core (`content/shared/`):** `profile.js`, `matcher.js`, `dom-utils.js`, `results.js`
- **Platform Handlers:** `content/google-forms.js`, `content/microsoft-forms.js`
- **Popup (`popup.html`, `popup.css`, `popup.js`):** Single `smartFormProfile` storage (`chrome.storage.local`), live active-tab platform detection (`Google Forms`, `Microsoft Forms`, `Unsupported website`), unified non-PII summary badges.

## Automated Test Results (`node tests/test_extension.js`)
Executed in Node.js (`v24.20.0`) using a simulated DOM harness and synthetic sample data:
1. **Manifest & Syntax:** Validated `manifest.json` (`1.2.0`), all `content_scripts` file paths, and `vm.Script` compilation for all JS files.
2. **Popup & Platform Detection:** Verified Google Forms, Microsoft Forms (`forms.office.com`, `forms.microsoft.com`, `forms.cloud.microsoft`), designer/editor rejection, unsupported URL detection, profile validation, storage save/load, and unified UI badge rendering without PII leakage.
3. **Question Matching:** Verified positive variations across all 9 fields, exclusion guards, ambiguity detection, and blank-field protection.
4. **Microsoft Forms Simulated Suite:** Verified short text (React `_valueTracker` + events), long text, radio/choice (`input[type="radio"]` + `[role="radio"]`), multi-select checkboxes, async dropdowns with `IT` ↔ `Information Technology` aliases, already-filled skips, missing/ambiguous option cleanup, dynamic new question pickup, failed-verification reporting, and Submit-button untouched safety (`16` questions run: `6 filled`, `4 already filled`, `1 ambiguous`, `1 missing profile value`, `1 unmatched`, `3 failed` expected error-path cases).
5. **Google Forms v1.1.1 Regression Suite:** Verified email-recording checkbox (`match`, `mismatch`, `repeat`), top Responder-Input email header, `.ry3kXd`/`.OA0qNb` branch and year dropdowns, text/radio/checkbox fields, date rejection, and PII-free summary (`10` questions run: `7 filled`, `1 already filled`, `1 unmatched`, `1 intentional mismatch`).
6. **Listener Guards:** Verified single `onMessage` registration on both Google Forms and Microsoft Forms.

## Live Browser Verification Status
- **Real Chrome Browser Testing:** **Pending.** Live Microsoft Forms access and real Chrome UI interaction were not executed inside this CLI environment. If any Microsoft Forms tenant renders custom selectors differing from verified `data-automation-id` / ARIA attributes, inspect a live form in Chrome DevTools and update `content/microsoft-forms.js` accordingly.

## Known Limitations
- Embedded Microsoft Forms inside third-party SharePoint/Teams `<iframe>` containers are not targeted unless opened directly on a supported Microsoft Forms domain.
- Grid, linear-scale, ranking, date/time picker, and file-upload questions are skipped.
- Single local profile only; no custom per-question mapping UI yet.
- Extension icons (`assets/`) and live screenshots (`screenshots/`) are not yet added.

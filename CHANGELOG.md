# Changelog

All notable changes to **SmartForm Autofill** are documented in this file.

## [1.1.1] - 2026-12-01

### Targeted Fixes & New Features (Google Forms)
1. **Gmail / Email Autofill Fixes (`content.js`):**
   - Extended `findQuestionContainers()` to detect Google Forms top Responder-Input email header cards (`.mGzJpd`, `.N0gd6`, `.geS5n`, `.Qr7Oae`) outside `[role="listitem"]`, and added `.foqfDc`, `.z12JJ`, and visible `input[type="email"]` label fallbacks in `extractQuestionInfo()`.
   - Promoted `"gmail"`, `"mail id"`, `"enter your email"`, `"student gmail"`, and `"personal gmail"` to strong `email` phrases and separated `institutionalAvoid` from `hardAvoid` so college-only email questions stay skipped unless personal Gmail is explicitly requested.
   - Dispatched `InputEvent("input", { inputType: "insertText", ... })` alongside `change` and `blur` in `setNativeValue()`.
2. **Branch Dropdown Selection Fixes (`content.js`):**
   - Fixed `collectDropdownOptions()` so collapsed static `.ry3kXd [role="option"]` clones inside `[role="listbox"]` are excluded while polling for active `.OA0qNb` popup options.
   - Added `triggerMouseInteraction()` (`mousedown` → `mouseup` → `click`) for opening `[role="listbox"]` and selecting `.OA0qNb [role="option"]` items, extended `DROPDOWN_TIMEOUT_MS` to `700ms`, added `opacity: "0"` / zero-rect checks in `isElementVisible()`, and prioritized `.vRMGwf` / `.aDTYNe` text spans in `getOptionLabel()`.
   - Added post-click selected-state verification via `waitForDropdownSelection()` and `getDropdownSelectedValue()`.
3. **Google Forms Email Recording Checkbox (`content.js`, `popup.js`):**
   - Added `parseEmailRecordingLabel()`, `getCheckboxLabelText()`, and `handleEmailRecordingCheckboxes()` to detect `"Record <email> as the email to be included with my response"`.
   - Ticks the checkbox only when currently unchecked and matching the saved `profile.email`; preserves already-checked state across repeat runs; skips mismatched emails and unrelated checkboxes; reports `"Checked: Email recording confirmation"` in `popup.js` without exposing personal email values.
4. **Repository Preparation:**
   - Added `.gitignore`, MIT `LICENSE`, `assets/.gitkeep`, `screenshots/README.md`, and sanitized `tests/test_extension.js` plus `popup.html` placeholders for public GitHub release.
   - Microsoft Forms support is **not** included in `v1.1.1` (planned for `v1.2.0`).

## [1.1.0] - 2026-12-01
- Replaced naive substring matching with token-boundary phrase-weighted scoring (`strong`, `medium`, `weak`), `hardAvoid`/`weakAvoid` exclusions, ambiguity detection, and blank-profile fallback protection.
- Added academic branch alias expansion (`IT` ↔ `Information Technology`, `CSE` ↔ `Computer Science and Engineering`, etc.) and comma/slash location sub-part matching.
- Fixed heading extraction to avoid picking shorter option `<label>` elements and added privacy-safe summary badges/notes in `popup.html` / `popup.css` / `popup.js`.

## [1.0.0] - 2026-12-01
- Initial Manifest V3 MVP: local profile management (`chrome.storage.local`), manual-only autofill trigger, URL checks, existing-answer protection, and support for text, dropdown, radio, and checkbox controls on Google Forms.

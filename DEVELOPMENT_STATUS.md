# Development Status

**Project:** SmartForm Autofill (Chrome Extension Manifest V3)  
**Current Version:** `v1.1.1`  
**Google Forms:** Working (implemented and verified with automated mocked DOM tests; live Chrome verification recommended after updates)  
**Microsoft Forms:** Planned for `v1.2.0` (not started / not implemented in `v1.1.1`)  
**Updated:** 2026-12-01

---

## Implemented & Preserved Features (`v1.1.1`)
- **Profile Management & Storage (`popup.html`, `popup.css`, `popup.js`):**
  - All 9 fields: `fullName`, `rollNumber`, `college`, `branch`, `startYear`, `endYear`, `mobile`, `email`, `location`.
  - Local persistence via `chrome.storage.local` under key `smartFormProfile`.
  - Input validation (4-digit years, `startYear <= endYear`, mobile length/format, email format) and unsaved-edits auto-save on Autofill.
- **Google Forms Detection & Safety (`manifest.json`, `popup.js`, `content.js`):**
  - Manifest V3 with `storage` and `activeTab` permissions and `https://docs.google.com/forms/*` scope (rejecting `/edit` URLs).
  - Manual-only trigger; never submits forms automatically.
  - Duplicate `chrome.runtime.onMessage` listener guard.
- **Google Forms Field & Widget Autofill (`content.js`):**
  - Short-answer, paragraph, email, phone, and numeric fields (rejecting unsupported `date` inputs).
  - Top Responder-Input email header cards outside `[role="listitem"]`.
  - Verified email-recording confirmation checkbox (`"Record <email> as the email to be included with my response"`).
  - Custom ARIA dropdowns (`[role="listbox"]` + async `.OA0qNb` portal polling, excluding `.ry3kXd` static clones, with `mousedown`/`mouseup`/`click` dispatch and post-click selection verification).
  - Radio buttons and multi-select checkboxes.
  - Branch alias matching (`IT` ↔ `Information Technology`, `CSE` ↔ `Computer Science and Engineering`, etc.).
  - Existing-answer protection, ambiguity detection, contextual exclusions, and privacy-safe popup result summaries.

## Testing Summary
- **Automated Node.js tests (`node tests/test_extension.js`):**
  - Covers `manifest.json` validation, JS syntax checks (`vm.Script`), `popup.js` validation/storage/URL/UI flow, email & general question matching/exclusions, realistic `.ry3kXd` + `.OA0qNb` branch dropdown interaction, email-recording checkbox scenarios, and regression checks using synthetic test data and a simulated DOM harness.
- **Real Chrome browser verification:**
  - Not executed inside this CLI environment after `v1.1.1` repository preparation; manual Chrome verification against live `docs.google.com/forms` remains recommended.

## Known Limitations
- Supports Google Forms only (`v1.1.1`); Microsoft Forms is deferred to `v1.2.0`.
- Relies on Google Forms ARIA roles and current obfuscated DOM classes (`.M7eMe`, `.Qr7Oae`, `.OA0qNb`, `.ry3kXd`, `.MocG8c`, `.vRMGwf`, `.foqfDc`), which Google may change over time.
- Complex grid, linear-scale, date/time picker, and file-upload questions are skipped.
- Single local profile only; no custom per-question mapping UI yet.

## Next Steps
1. Perform live Google Chrome verification (`chrome://extensions` → **Load unpacked**) on real Google Forms after `v1.1.1` updates and add anonymized screenshots to `screenshots/`.
2. Begin `v1.2.0` design and implementation for Microsoft Forms support in a separate feature branch.

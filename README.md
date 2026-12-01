# SmartForm Autofill

**SmartForm Autofill** (`v1.2.0`) is a lightweight Google Chrome Extension (Manifest V3) that fills **Google Forms** and **Microsoft Forms** using a single locally stored personal and academic profile — **save once, autofill manually whenever needed, and review before submitting**.

---

## 1. Project Overview

Students, job applicants, and professionals frequently fill out registration, internship, placement, hackathon, workshop, and survey forms hosted on Google Forms and Microsoft Forms. SmartForm Autofill stores your personal and academic profile locally in Chrome and maps matching questions when you manually click Autofill in the popup.

- **Current version:** `v1.2.0`
- **Supported platforms:**
  - **Google Forms** (`https://docs.google.com/forms/*`)
  - **Microsoft Forms** (`https://forms.office.com/*`, `https://forms.microsoft.com/*`, `https://forms.cloud.microsoft/*`)
- **Demo video:** [Watch SmartForm Autofill Demo](https://drive.google.com/file/d/1zfTqvAuh017Be9IxcIQtDHbi9YDNm2Xi/view?usp=sharing)

---

## 2. Problem Statement

Standard browser autofill struggles on both Google Forms and Microsoft Forms because:

- Both platforms render custom ARIA/JavaScript widgets (`[role="listbox"]`, `[role="radio"]`, `[role="checkbox"]`, `[aria-haspopup="listbox"]`) rather than simple static HTML `<select>` inputs, and Microsoft Forms uses React-controlled inputs.
- Academic details such as roll number, college name, engineering branch, start year, and graduation year are rarely handled accurately by generic browser autofill.
- Question wording varies across forms (for example, *Department* vs. *Engineering Stream*, or *Registration Number* vs. *University Roll Number*).
- Lookalike questions (such as *Parent Email*, *Father's Name*, *Alternate Mobile Number*, or *10th Passing Year*) should never be overwritten with the user's personal profile values.

SmartForm Autofill resolves these gaps with shared, phrase-weighted question matching, contextual exclusions, ambiguity detection, and platform-specific DOM interaction modules.

---

## 3. Features (v1.2.0)

- **Unified Local Profile (`smartFormProfile`):** Save, view, edit, and validate 9 personal and academic fields across both Google Forms and Microsoft Forms:
  - Full Name, Roll Number, College / Institution, Branch / Department, Start Year, End Year, Mobile Number, Gmail / Email, Location
- **Platform Detection in Popup:** Automatically displays whether the active tab is **Google Forms**, **Microsoft Forms**, or an **Unsupported website**, and rejects editor/designer views (`/edit`, `DesignPage*`).
- **Supported Controls on Google Forms & Microsoft Forms:**
  - Short-answer text fields (including React-controlled inputs on Microsoft Forms)
  - Long-answer / paragraph `<textarea>` fields
  - Custom dropdown menus (async portal polling, `IT` ↔ `Information Technology` branch alias matching, post-click selection verification)
  - Choice / radio controls (ARIA and native inputs)
  - Multiple-answer checkboxes (comma/semicolon/pipe-separated multi-select matching)
- **Google Forms-Specific Features (Preserved from v1.1.1):**
  - Top Responder-Input email header detection (`.mGzJpd`, `.N0gd6`, `.geS5n`)
  - Automatic checking of `"Record <your-email> as the email to be included with my response"` when unchecked and matching your saved email
  - Separation of collapsed `.ry3kXd` option clones from active `.OA0qNb` dropdown portals
- **Safety & Non-Destructive Behavior:**
  - **Existing-answer protection:** Skips already-filled text inputs, selected radios/dropdowns, and checked checkboxes.
  - **Contextual exclusions & ambiguity detection:** Skips parent/guardian/alternate/emergency/10th-12th fields and ambiguous multi-field prompts.
  - **Manual-only execution:** Runs only when you click Autofill and **never clicks Submit, Next, or Finish**.
  - **Privacy-safe unified summary:** Reports `filled`, `already filled`, `ambiguous`, `missing profile value`, `failed`, and `unmatched` counts without exposing saved profile values.

---

## 4. Supported Platforms & Permissions

| Platform | URL Patterns | Status in v1.2.0 |
|---|---|---|
| **Google Forms** | `https://docs.google.com/forms/*` | Supported (automated DOM tested; live Chrome check recommended after v1.2.0) |
| **Microsoft Forms** | `https://forms.office.com/*`, `https://*.forms.office.com/*`, `https://forms.microsoft.com/*`, `https://*.forms.microsoft.com/*`, `https://forms.cloud.microsoft/*`, `https://*.forms.cloud.microsoft/*` | Implemented (automated simulated DOM tested; live Chrome verification pending) |

### Manifest Permissions Explained
- `storage`: Stores and reads `smartFormProfile` locally via `chrome.storage.local`.
- `activeTab`: Reads the active tab's URL when the popup opens so it can detect Google Forms, Microsoft Forms, or an unsupported site.
- `host_permissions` / `content_scripts` matches: Strictly scoped to Google Forms and official Microsoft Forms domains so platform-specific content scripts never inject into unrelated websites.

---

## 5. Technology Stack

- **Manifest Version:** Chrome Extensions Manifest V3
- **Languages:** Vanilla JavaScript (ES6+), HTML5, CSS3 (zero external libraries or bundlers)
- **Chrome APIs:** `chrome.storage.local`, `chrome.tabs`, `chrome.runtime` messaging, platform-scoped Content Scripts
- **Automated Testing:** Dependency-free Node.js (`vm` + `assert`) unit & simulated DOM harness (`tests/test_extension.js`)

---

## 6. Demo Video & Project Screenshots

- **Demo Video:** [Watch SmartForm Autofill Demo on Google Drive](https://drive.google.com/file/d/1zfTqvAuh017Be9IxcIQtDHbi9YDNm2Xi/view?usp=sharing)
- **Screenshots:** Static screenshots are not yet included. See [screenshots/README.md](screenshots/README.md) for recommended anonymized captures.

---

## 7. Installation Instructions (Chrome Developer Mode)

1. Clone or download this repository (or extract `SmartForm-Autofill-v1.2.0.zip`):
   ```bash
   git clone https://github.com/bharathkumar7733/SmartForm-Autofill.git
   ```
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked**.
5. Select the folder directly containing `manifest.json`.
6. *(Optional)* Pin **SmartForm Autofill** from the Chrome Extensions toolbar puzzle icon.

---

## 8. Profile Configuration & Usage

1. Click the **SmartForm Autofill** icon in Chrome.
2. Enter your 9 profile fields and click **Save profile** *(or edit fields and click Autofill directly — valid edits auto-save first)*.
   - For multi-select checkbox questions, separate multiple choices with commas (for example, `CSE, IT`).
3. Open a fillable Google Form or Microsoft Form *(refresh the tab once if it was already open before loading/reloading the extension)*.
4. Confirm the **Detected site** pill shows **Google Forms** or **Microsoft Forms**.
5. Click **⚡ Autofill Google Form** / **⚡ Autofill Microsoft Form**.
6. Review the unified result badges and review notes in the popup, inspect every filled field on the page, complete any unmatched/skipped questions, and click **Submit** manually.

---

## 9. Architecture & Project Structure

```text
SmartForm-Autofill/
├── manifest.json                 # MV3 config & platform-scoped content scripts
├── popup.html                    # Extension popup UI (profile + platform badge + results)
├── popup.css                     # Popup styling
├── popup.js                      # Profile storage, validation, platform UI, messaging
├── content/
│   ├── shared/
│   │   ├── profile.js            # Profile schema, validation, and URL platform detection
│   │   ├── matcher.js            # Normalization, scored question matching, option aliases
│   │   ├── dom-utils.js          # Visibility checks, React/native value setter, mouse helpers
│   │   └── results.js            # Unified privacy-safe summary collector and formatter
│   ├── google-forms.js           # Google Forms DOM extraction, dropdown & email-record logic
│   └── microsoft-forms.js        # Microsoft Forms DOM extraction, choice & dropdown logic
├── assets/                       # Reserved for extension icons
├── screenshots/                  # Screenshot placeholder guide
│   └── README.md
├── tests/
│   └── test_extension.js         # Automated unit, regression, and simulated DOM suite
├── .gitignore
├── README.md
├── CHANGELOG.md
├── DEVELOPMENT_STATUS.md
└── LICENSE
```

Google Forms and Microsoft Forms load **only** their own platform script alongside `content/shared/*`.

---

## 10. Privacy & Security

- **Local Storage Only:** Profile values live solely in `chrome.storage.local` under `smartFormProfile`.
- **No Backend, Cloud, or AI APIs:** Zero network transmissions, zero analytics, and zero external API calls.
- **No PII in Results:** Popup summary results contain only question titles, field keys, counts, and status reasons — never saved email addresses, phone numbers, or personal details.
- **No Auto-Submit or Bypassing:** Never clicks Submit/Next/Finish and never bypasses CAPTCHAs or login prompts.

---

## 11. Testing Instructions

Run the automated test suite from the repository root (requires Node.js):

```bash
node tests/test_extension.js
```

**Important distinction:** `tests/test_extension.js` verifies manifest structure, JS syntax, profile validation, matching logic, Google Forms regression behavior, and Microsoft Forms DOM interaction against a **simulated Node.js DOM harness**. **Live Chrome testing against real Microsoft Forms and Google Forms pages after v1.2.0 changes must be verified manually in Chrome.**

---

## 12. Known Limitations

- Microsoft Forms DOM support relies on `data-automation-id` markers (`questionItem`, `questionTitle`, `questionSubtitle`, `textInput`, `choiceItem`, `choiceLabel`, `dropdownElement`), WAI-ARIA attributes (`radiogroup`, `radio`, `checkbox`, `combobox`, `listbox`, `option`, `aria-haspopup="listbox"`), and React input event patterns; Microsoft Forms tenant updates or forms embedded inside third-party SharePoint/Teams iframes without opening the direct form URL may behave differently and should be verified on a live form.
- Complex question types (grids, Likert/linear scales, rankings, file uploads, date/time pickers) are skipped.
- Single local profile only; multi-profile switching and custom per-question mapping are deferred to future versions.
- Screenshots are not yet captured.

---

## 13. Roadmap

- **v1.0.0:** Google Forms MV3 MVP.
- **v1.1.0:** Scored matching, ambiguity handling, branch aliases, non-destructive skip protection.
- **v1.1.1:** Google Forms Responder-Input email header, `.ry3kXd`/`.OA0qNb` dropdown fixes, and email-recording checkbox.
- **v1.2.0 (Current):** Modular shared engine + Microsoft Forms support + popup platform detection.
- **Future:** Multi-profile presets, custom per-question field mapping, and extension icons/screenshots.

---

## 14. Disclaimer

Provided "as is" under the [MIT License](LICENSE). Always review every answer before submitting any form. Independent open-source project not affiliated with Google LLC or Microsoft Corporation.

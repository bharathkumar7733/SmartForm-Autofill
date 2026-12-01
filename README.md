# SmartForm Autofill

**SmartForm Autofill** (`v1.1.1`) is a lightweight Google Chrome Extension (Manifest V3) that fills Google Forms using a locally stored personal and academic profile — **save once, autofill manually whenever needed, and review before submitting**.

---

## 1. Project Overview

Students, job applicants, and professionals frequently fill out registration, internship, placement, hackathon, workshop, and survey forms built with Google Forms. SmartForm Autofill stores your common personal and academic details locally inside your browser and matches them against Google Forms questions when you trigger autofill from the extension popup.

- **Current stable version:** `v1.1.1`
- **Currently supported platform:** Google Forms (`https://docs.google.com/forms/*`)
- **Planned future platform:** Microsoft Forms (`v1.2.0`)

---

## 2. Problem Statement

Standard browser autofill struggles on Google Forms because:

- Google Forms renders custom ARIA widgets (`[role="listbox"]`, `[role="radio"]`, `[role="checkbox"]`) instead of ordinary HTML form controls.
- Academic fields such as roll number, college name, engineering branch, start year, and graduation year are rarely covered by generic browser autofill.
- Question wording varies widely across forms (for example, *Department* vs. *Engineering Stream*, or *Registration ID* vs. *University Roll Number*).
- Naive keyword matching can easily misfire on lookalike questions such as *Father's Name*, *Parent Contact Number*, *Alternate Email*, or *10th Passing Year*.

SmartForm Autofill addresses these issues with normalized, phrase-weighted question recognition, contextual exclusions, ambiguity detection, and non-destructive Google Forms DOM interaction.

---

## 3. Features (v1.1.1)

- **Reusable Local Profile Management:** Save, view, edit, and validate 9 personal and academic fields:
  - Full Name
  - Roll Number
  - College / Institution
  - Branch / Department
  - Start Year
  - End Year
  - Mobile Number
  - Gmail / Email
  - Location
- **Local Chrome Storage (`chrome.storage.local`):** Profile data stays locally inside your Chrome browser under key `smartFormProfile`.
- **Google Forms Field Support:**
  - Short-answer text inputs
  - Paragraph textareas
  - Email and phone inputs
  - Top Responder-Input Google Forms email header cards
  - Custom ARIA dropdown menus (`[role="listbox"]`) with async portal polling and selected-state verification
  - Radio buttons (`[role="radio"]` and native radios)
  - Checkboxes (`[role="checkbox"]` and native checkboxes, including comma/semicolon/pipe-separated multi-select values)
- **Email Recording Confirmation Checkbox:** Automatically ticks `"Record <your-email> as the email to be included with my response"` only when unchecked and matching your saved profile email.
- **Branch Alias Matching:** Supports common academic abbreviations and full names (for example, `IT` ↔ `Information Technology`, `CSE` ↔ `Computer Science and Engineering`, `ECE`, `EEE`, `MECH`, `CIVIL`, `AIML`, `AIDS`, etc.).
- **Safety & Non-Destructive Filling:**
  - **Existing-answer protection:** Skips fields, radios, checkboxes, and dropdowns that already contain answers; repeated clicks never overwrite existing answers or toggle checked boxes off.
  - **Contextual exclusions & ambiguity detection:** Skips lookalike non-user questions (parent/guardian, alternate/emergency contact, 10th/12th schooling years, preferred/birth/exam location) and skips ambiguous multi-field prompts (such as *Email or Phone Number*).
  - **Hidden/disabled/unsupported input guards:** Skips hidden, disabled, readonly, and `date` controls.
- **Privacy-Safe Result Summary:** Displays filled, already-filled, ambiguous, blank-profile, option-mismatch, and unmatched counts plus safe question notes without exposing saved profile values.
- **Manual-Only Control:** Autofill runs only when you click the extension button and **never submits forms automatically**.

---

## 4. Supported Platforms

| Platform | Status in v1.1.1 | Notes |
|---|---|---|
| **Google Forms** (`https://docs.google.com/forms/*`) | Supported | Fillable form views (`/viewform`); form editor URLs (`/edit`) are intentionally skipped. |
| **Microsoft Forms** | Planned (`v1.2.0`) | Not implemented in `v1.1.1`. |

---

## 5. Technology Stack

- **Manifest Version:** Chrome Extensions Manifest V3
- **Languages:** Vanilla JavaScript (ES6+), HTML5, CSS3 (no frameworks, bundlers, or external dependencies)
- **Chrome APIs:** `chrome.storage.local`, `chrome.tabs`, `chrome.runtime` messaging, Content Scripts
- **Automated Verification Harness:** Built-in Node.js (`vm` + `assert`) mocked DOM test script (`tests/test_extension.js`)

---

## 6. Project Screenshots

Screenshots are not yet included in this release. A [screenshots/](screenshots/README.md) directory is provided with instructions on which captures to add (`popup-profile.png`, `google-form-autofilled.png`, `email-recording-checkbox.png`, `autofill-results-summary.png`) using non-personal sample data.

---

## 7. Installation Instructions (Chrome Developer Mode)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/bharathkumar7733/SmartForm-Autofill.git
   ```
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked**.
5. Select the root `SmartForm-Autofill` directory containing `manifest.json`.
6. *(Optional)* Click the Chrome Extensions toolbar puzzle icon and pin **SmartForm Autofill**.

---

## 8. Profile Configuration Instructions

1. Click the **SmartForm Autofill** icon in Chrome.
2. Fill in any profile fields you want to reuse:
   - **Full name** (e.g., `Aarav Sharma`)
   - **Roll number** (e.g., `23DEMO1001`)
   - **College / institution**
   - **Branch / department** (e.g., `Information Technology`)
   - **Start year** and **End year** (4-digit years, e.g., `2023` and `2027`, with `Start year <= End year`)
   - **Mobile number** (7–15 digits)
   - **Gmail / email** (valid email format; also used to verify Google Forms' email-recording checkbox)
   - **Location** (e.g., `Hyderabad, Telangana`)
3. Click **Save profile**.
   - Data is validated inline and saved locally in `chrome.storage.local`.
   - If you edit fields and click **Autofill** directly, valid unsaved changes are automatically validated and saved before filling.
   - For multi-select checkbox questions, separate multiple choices with commas (for example, `CSE, IT`).

---

## 9. How to Use the Extension

1. Open a fillable Google Form at `https://docs.google.com/forms/...`. *(If the tab was already open before loading or updating the extension, refresh the Google Form page once.)*
2. Click the **SmartForm Autofill** extension icon.
3. Verify your profile details are saved.
4. Click **⚡ Autofill this Google Form**.
5. Inspect the status message and result badges/notes in the popup.
6. Review every autofilled answer on the form, fill any unmatched or skipped questions manually, and click **Submit** yourself.

---

## 10. Architecture Explanation

```text
User Profile Form (popup.html / popup.js)
        │
        ▼  [validate & persist under "smartFormProfile"]
chrome.storage.local
        │
        ▼  [on button click: check docs.google.com/forms URL & send SMARTFORM_AUTOFILL]
Background/Tab Messaging (chrome.tabs.sendMessage)
        │
        ▼
Content Script (content.js)
  ├─ 1. handleEmailRecordingCheckboxes() ──► Check "Record <email>..." if matching & unchecked
  ├─ 2. findQuestionContainers()         ──► Collect visible [role="listitem"] & header email cards
  ├─ 3. extractQuestionInfo()            ──► Read clean question headings (ignoring option labels & *)
  ├─ 4. matchProfileField()              ──► Phrase-weighted scoring + avoid rules + ambiguity check
  └─ 5. fillQuestionContainer()          ──► Fill text / dropdown (.OA0qNb) / radio / checkbox safely
        │
        ▼
Privacy-Safe Summary Response ──► Popup Badges & Review List (no profile values returned)
```

### Core Components
- **`manifest.json`:** Declares Manifest V3 configuration, `storage` and `activeTab` permissions, `https://docs.google.com/forms/*` host permission, popup action, and `content.js` registration at `document_idle`.
- **`popup.html` / `popup.css` / `popup.js`:** Renders the profile editor, validates inputs, manages `chrome.storage.local`, handles unsaved-change detection, validates the active tab URL, triggers autofill, and renders non-PII results.
- **`content.js`:** Implements text normalization, question label extraction, scored field matching, branch/location option matching, email-recording checkbox verification, Google Forms ARIA dropdown portal polling (ignoring collapsed `.ry3kXd` clones), mouse/input event dispatching, and duplicate-listener protection.

---

## 11. Project Structure

```text
SmartForm-Autofill/
├── manifest.json            # Chrome Extension Manifest V3 configuration
├── popup.html               # Extension popup markup (profile + autofill controls)
├── popup.css                # Popup styling
├── popup.js                 # Profile storage, validation, tab checks, and UI results
├── content.js               # Google Forms question recognition and DOM autofill engine
├── assets/                  # Reserved for extension icons
├── screenshots/             # Screenshots directory and capture guide
│   └── README.md
├── tests/                   # Automated Node.js unit and mocked DOM test suite
│   └── test_extension.js
├── .gitignore
├── README.md
├── CHANGELOG.md
├── DEVELOPMENT_STATUS.md
└── LICENSE
```

---

## 12. Privacy and Security

- **100% Local Storage:** Profile data is stored exclusively in your browser via `chrome.storage.local`.
- **No Backend or Cloud:** There is no server, remote database, external API, LLM call, or analytics tracking.
- **Minimal Permissions:** Requests only `storage`, `activeTab`, and host access to `https://docs.google.com/forms/*`.
- **No PII Leakage:** Summary responses returned from `content.js` to `popup.js` include only question labels, field identifiers, counts, and status reasons — never saved profile values.
- **User Control:** Never auto-submits forms and never bypasses authentication, CAPTCHAs, or form restrictions.

---

## 13. Testing Instructions

### Automated Tests (Node.js — Mocked DOM)
Run the dependency-free test suite from the repository root (requires Node.js):

```bash
node tests/test_extension.js
```

This verifies:
- `manifest.json` structure and `vm.Script` syntax parsing for `popup.js` and `content.js`
- `popup.js` URL filtering, field validation, storage persistence, unsaved-edits flow, and PII-safe UI reporting
- Question recognition across positive wordings, exclusion rules, ambiguity ties, and blank-field safety
- Branch dropdown matching (`Information Technology` ↔ `IT`), `.ry3kXd` vs. `.OA0qNb` separation, and selection verification
- `"Record <email> as the email to be included with my response"` checkbox matching, repeat-run safety, and mismatch rejection
- Full end-to-end mocked Google Form regression checks

### Manual Browser Verification (Google Chrome)
Automated tests use a simulated Node.js DOM harness and do **not** replace real Chrome testing. When verifying in Chrome on live Google Forms:
1. Load the repository folder via `chrome://extensions` → **Load unpacked**.
2. Save a profile, close and reopen the popup, and verify fields persist.
3. Test on a live Google Form containing Responder-Input email, email-recording checkbox, text fields, branch dropdown, radios, checkboxes, pre-filled answers, and excluded questions (such as *Parent Email* or *10th Passing Year*).

---

## 14. Known Limitations

- Supports **Google Forms only** in `v1.1.1`.
- Google Forms periodically updates obfuscated CSS class names (`.M7eMe`, `.Qr7Oae`, `.OA0qNb`, `.ry3kXd`, `.MocG8c`, `.vRMGwf`, `.foqfDc`). ARIA role selectors provide resilience, though DOM updates may require selector maintenance.
- Complex Google Forms question types (multiple-choice grids, checkbox grids, linear scales, date/time pickers, file uploads) are skipped.
- Single local profile only; multi-profile switching and custom per-question mapping are not included in `v1.1.1`.
- Live Chrome verification against production Google Forms after the latest repository preparation must be performed manually in Chrome.

---

## 15. Roadmap

- **v1.0.0:** Initial Manifest V3 MVP (local profile storage, manual autofill, basic text/dropdown/radio/checkbox filling).
- **v1.1.0:** Scored phrase matching, contextual avoid rules, ambiguity detection, existing-answer protection, branch aliases, and privacy-safe popup summary badges.
- **v1.1.1 (Current):** Fixed Google Forms Responder-Input email header detection, fixed `.ry3kXd` vs. `.OA0qNb` dropdown option selection & verification, and added the Google Forms email-recording confirmation checkbox handler.
- **v1.2.0 (Planned):** Microsoft Forms support.
- **Future:** Custom question-to-field mapping and multiple profile presets.

---

## 16. Contribution Guidelines

1. Fork the repository and create a feature branch from `main`.
2. Keep the extension lightweight in plain HTML/CSS/JavaScript with Manifest V3 compatibility and minimal permissions.
3. Do not introduce backend servers, tracking, external AI/API calls, or auto-submission.
4. Never commit personal profile data, real email addresses, roll numbers, tokens, or screenshots containing personal information.
5. Run `node tests/test_extension.js` and test unpacked in Chrome before submitting a pull request.

---

## 17. Disclaimer

SmartForm Autofill is provided "as is" without warranty under the [MIT License](LICENSE). Always review every autofilled answer before submitting any form, and use this extension only on forms you are authorized to complete. This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Google LLC or Microsoft Corporation.

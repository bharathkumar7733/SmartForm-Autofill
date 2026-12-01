const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const EXT_DIR = path.resolve(__dirname, "..");

// --- Lightweight DOM Mock for Google Forms and Popup Tests ---
class MockClassList {
  constructor(el) {
    this.el = el;
    this.set = new Set();
  }
  syncFromAttr(val) {
    this.set = new Set(String(val || "").split(/\s+/).filter(Boolean));
  }
  add(...names) {
    names.forEach((n) => this.set.add(n));
  }
  remove(...names) {
    names.forEach((n) => this.set.delete(n));
  }
  contains(name) {
    return this.set.has(name);
  }
}

class MockElement {
  constructor(tagName, attrs = {}, text = "") {
    this.nodeType = 1;
    this.tagName = tagName.toUpperCase();
    this.attributes = {};
    this.children = [];
    this.parentElement = null;
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.readOnly = false;
    this.value = "";
    this.checked = false;
    this.type = attrs.type || "";
    this.name = attrs.name || "";
    this.id = attrs.id || "";
    this.options = [];
    this.selectedIndex = 0;
    this.listeners = {};
    this.eventsDispatched = [];
    this.classList = new MockClassList(this);
    this._text = text;
    this._onClick = null;

    for (const [k, v] of Object.entries(attrs)) {
      this.setAttribute(k, v);
    }
  }

  get textContent() {
    if (this.children.length === 0) return this._text;
    return [this._text, ...this.children.map((c) => c.textContent)].filter(Boolean).join(" ");
  }

  set textContent(val) {
    this._text = String(val ?? "");
    this.children = [];
  }

  get innerText() {
    return this.textContent;
  }

  set innerText(val) {
    this.textContent = val;
  }

  setAttribute(k, v) {
    const str = String(v);
    this.attributes[k] = str;
    if (k === "id") this.id = str;
    if (k === "name") this.name = str;
    if (k === "type") this.type = str;
    if (k === "class") this.classList.syncFromAttr(str);
    if (k === "hidden") this.hidden = true;
    if (k === "disabled") this.disabled = true;
  }

  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
  }

  appendChild(child) {
    child.parentElement = this;
    this.children.push(child);
    return child;
  }

  remove() {
    if (this.parentElement) {
      this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
      this.parentElement = null;
    }
  }

  cloneNode(deep = false) {
    const clone = new MockElement(this.tagName, { ...this.attributes }, this._text);
    clone.style = { ...this.style };
    clone.hidden = this.hidden;
    if (deep) {
      for (const c of this.children) {
        clone.appendChild(c.cloneNode(true));
      }
    }
    return clone;
  }

  addEventListener(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }

  dispatchEvent(evt) {
    this.eventsDispatched.push(evt.type);
    const list = this.listeners[evt.type] || [];
    for (const fn of list) {
      fn.call(this, evt);
    }
    if (evt.bubbles && this.parentElement) {
      this.parentElement.dispatchEvent(evt);
    }
    return true;
  }

  click() {
    if (this._onClick) this._onClick(this);
    this.dispatchEvent({ type: "click", bubbles: true });
  }

  focus() {}

  matches(selectorGroup) {
    return selectorGroup.split(",").some((sel) => matchesCompound(this, sel.trim()));
  }

  closest(selectorGroup) {
    let cur = this;
    while (cur) {
      if (cur.matches(selectorGroup)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelectorAll(selectorGroup) {
    const results = [];
    const selectors = selectorGroup.split(",").map((s) => s.trim()).filter(Boolean);
    function walk(node) {
      for (const child of node.children) {
        if (selectors.some((sel) => matchesSelectorPath(child, sel))) {
          results.push(child);
        }
        walk(child);
      }
    }
    walk(this);
    return results;
  }

  querySelector(selectorGroup) {
    return this.querySelectorAll(selectorGroup)[0] || null;
  }
}

function matchesCompound(el, compound) {
  if (!el || !compound) return false;
  let rest = compound;
  let negations = [];
  rest = rest.replace(/:not\(([^)]+)\)/g, (_, inner) => {
    negations.push(inner.trim());
    return "";
  });

  const tagMatch = rest.match(/^[a-zA-Z0-9_-]+/);
  if (tagMatch) {
    if (el.tagName !== tagMatch[0].toUpperCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }

  const idMatches = [...rest.matchAll(/#([a-zA-Z0-9_-]+)/g)];
  for (const m of idMatches) {
    if (el.id !== m[1]) return false;
  }
  rest = rest.replace(/#[a-zA-Z0-9_-]+/g, "");

  const classMatches = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
  for (const m of classMatches) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(/\.[a-zA-Z0-9_-]+/g, "");

  const attrMatches = [...rest.matchAll(/\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g)];
  for (const m of attrMatches) {
    const key = m[1].trim();
    const expected = m[2] ?? m[3] ?? m[4];
    const actual = el.getAttribute(key);
    if (expected === undefined) {
      if (actual === null && !(key === "hidden" && el.hidden)) return false;
    } else if (actual !== expected) {
      return false;
    }
  }

  for (const neg of negations) {
    if (matchesCompound(el, neg)) return false;
  }

  return true;
}

function matchesSelectorPath(el, selector) {
  const parts = selector.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return matchesCompound(el, parts[0]);
  const last = parts[parts.length - 1];
  if (!matchesCompound(el, last)) return false;
  let anc = el.parentElement;
  for (let i = parts.length - 2; i >= 0; i--) {
    while (anc && !matchesCompound(anc, parts[i])) {
      anc = anc.parentElement;
    }
    if (!anc) return false;
    anc = anc.parentElement;
  }
  return true;
}

class MockEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.bubbles = Boolean(opts.bubbles);
    this.cancelable = Boolean(opts.cancelable);
  }
}

class MockMouseEvent extends MockEvent {}

class MockInputEvent extends MockEvent {
  constructor(type, opts = {}) {
    super(type, opts);
    this.data = opts.data || "";
    this.inputType = opts.inputType || "";
  }
}

class MockKeyboardEvent extends MockEvent {
  constructor(type, opts = {}) {
    super(type, opts);
    this.key = opts.key || "";
  }
}

function createMockDocument() {
  const body = new MockElement("body");
  return {
    body,
    activeElement: body,
    listeners: {},
    createElement(tag) {
      return new MockElement(tag);
    },
    getElementById(id) {
      return body.querySelector(`#${id}`);
    },
    querySelectorAll(sel) {
      return body.querySelectorAll(sel);
    },
    querySelector(sel) {
      return body.querySelector(sel);
    },
    addEventListener(t, fn) {
      if (!this.listeners[t]) this.listeners[t] = [];
      this.listeners[t].push(fn);
    },
    dispatchEvent(evt) {
      for (const fn of this.listeners[evt.type] || []) fn(evt);
    }
  };
}

function makeTextQuestion(title, { value = "", type = "text", textarea = false, hidden = false, disabled = false, desc = "" } = {}) {
  const item = new MockElement("div", { role: "listitem", class: "Qr7Oae" });
  if (hidden) item.style.display = "none";
  const heading = new MockElement("div", { role: "heading" });
  const titleSpan = new MockElement("span", { class: "M7eMe" }, title);
  heading.appendChild(titleSpan);
  const reqSpan = new MockElement("span", { class: "vnumgf", "aria-label": "Required question" }, "*");
  heading.appendChild(reqSpan);
  item.appendChild(heading);

  if (desc) {
    item.appendChild(new MockElement("div", { class: "gubaIc" }, desc));
  }

  const input = new MockElement(textarea ? "textarea" : "input", textarea ? {} : { type });
  input.value = value;
  input.disabled = disabled;
  item.appendChild(input);
  return { item, input };
}

function makeTopEmailCard({ value = "", withLabel = true } = {}) {
  const card = new MockElement("div", { class: "mGzJpd" });
  const inner = new MockElement("div", { class: "geS5n" });
  if (withLabel) {
    inner.appendChild(new MockElement("div", { class: "foqfDc" }, "Email"));
  }
  const input = new MockElement("input", { type: "email", class: "whsOnd zHQkBf" });
  input.value = value;
  inner.appendChild(input);
  card.appendChild(inner);
  return { card, input };
}

function makeEmailRecordingBlock(labelText, { checked = false, nativeCheckbox = false, insideListItem = false, headingText = "Email" } = {}) {
  const container = new MockElement(
    "div",
    insideListItem ? { role: "listitem", class: "Qr7Oae" } : { class: "mGzJpd" }
  );
  if (insideListItem && headingText) {
    const heading = new MockElement("div", { role: "heading" });
    heading.appendChild(new MockElement("span", { class: "M7eMe" }, headingText));
    container.appendChild(heading);
  }
  const row = new MockElement("div", { class: "geS5n" });
  let cb;
  if (nativeCheckbox) {
    const lbl = new MockElement("label");
    cb = new MockElement("input", { type: "checkbox" });
    cb.checked = checked;
    cb._onClick = () => {
      cb.checked = !cb.checked;
    };
    lbl.appendChild(cb);
    lbl.appendChild(new MockElement("span", {}, labelText));
    row.appendChild(lbl);
  } else {
    cb = new MockElement("div", {
      role: "checkbox",
      "aria-checked": checked ? "true" : "false"
    });
    cb.appendChild(new MockElement("span", {}, labelText));
    cb._onClick = () => {
      const cur = cb.getAttribute("aria-checked") === "true";
      cb.setAttribute("aria-checked", cur ? "false" : "true");
    };
    row.appendChild(cb);
  }
  container.appendChild(row);
  return { container, checkbox: cb };
}

function makeRadioQuestion(title, optionsList, { preselectedIndex = -1 } = {}) {
  const item = new MockElement("div", { role: "listitem", class: "Qr7Oae" });
  const heading = new MockElement("div", { role: "heading" });
  heading.appendChild(new MockElement("span", { class: "M7eMe" }, title));
  item.appendChild(heading);

  const group = new MockElement("div", { role: "radiogroup" });
  const radios = optionsList.map((labelText, idx) => {
    const r = new MockElement("div", {
      role: "radio",
      "aria-checked": idx === preselectedIndex ? "true" : "false"
    });
    const lbl = new MockElement("label", {}, labelText);
    r.appendChild(lbl);
    r._onClick = () => {
      radios.forEach((other) => other.setAttribute("aria-checked", "false"));
      r.setAttribute("aria-checked", "true");
    };
    group.appendChild(r);
    return r;
  });
  item.appendChild(group);
  return { item, radios };
}

function makeCheckboxQuestion(title, optionsList, { preselected = [] } = {}) {
  const item = new MockElement("div", { role: "listitem", class: "Qr7Oae" });
  const heading = new MockElement("div", { role: "heading" });
  heading.appendChild(new MockElement("span", { class: "M7eMe" }, title));
  item.appendChild(heading);

  const boxes = optionsList.map((labelText) => {
    const isChecked = preselected.includes(labelText);
    const cb = new MockElement("div", {
      role: "checkbox",
      "aria-checked": isChecked ? "true" : "false"
    });
    cb.appendChild(new MockElement("label", {}, labelText));
    cb._onClick = () => {
      const cur = cb.getAttribute("aria-checked") === "true";
      cb.setAttribute("aria-checked", cur ? "false" : "true");
    };
    item.appendChild(cb);
    return cb;
  });
  return { item, boxes };
}

// Realistic Google Forms dropdown: includes static .ry3kXd option clones INSIDE [role="listbox"]
// PLUS an async .OA0qNb popup menu with .MocG8c[role="option"] > .vRMGwf!
function makeRealisticGoogleDropdown(
  title,
  optionsList,
  { preselected = null, asyncDelayMs = 45, doc, requireMouseDownToSelect = true, failSelection = false } = {}
) {
  const item = new MockElement("div", { role: "listitem", class: "Qr7Oae" });
  const heading = new MockElement("div", { role: "heading" });
  heading.appendChild(new MockElement("span", { class: "M7eMe" }, title));
  item.appendChild(heading);

  const listbox = new MockElement("div", { role: "listbox", "aria-expanded": "false", class: "jgvuAb ybMHkd" });
  const staticStack = new MockElement("div", { class: "ry3kXd" });

  const staticOptMap = new Map();
  const makeStaticOption = (optText, isSelected) => {
    const opt = new MockElement("div", {
      role: "option",
      class: `MocG8c HZ3kWc mhLiyf${isSelected ? " KKjvXb" : ""}`,
      "data-value": optText,
      "aria-selected": isSelected ? "true" : "false"
    });
    opt.appendChild(new MockElement("span", { class: "vRMGwf" }, optText));
    return opt;
  };

  const chooseOpt = makeStaticOption(preselected ? "Choose" : "Choose", !preselected);
  chooseOpt.setAttribute("data-value", "");
  staticStack.appendChild(chooseOpt);
  for (const optText of optionsList) {
    const stOpt = makeStaticOption(optText, preselected === optText);
    staticOptMap.set(optText, stOpt);
    staticStack.appendChild(stOpt);
  }
  listbox.appendChild(staticStack);
  item.appendChild(listbox);

  let portal = null;
  function closeMenu() {
    listbox.setAttribute("aria-expanded", "false");
    if (portal) {
      portal.remove();
      portal = null;
    }
  }

  listbox._onClick = () => {
    const isOpen = listbox.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMenu();
      return;
    }
    listbox.setAttribute("aria-expanded", "true");
    setTimeout(() => {
      if (listbox.getAttribute("aria-expanded") !== "true") return;
      portal = new MockElement("div", { class: "OA0qNb ncFHed", role: "presentation" });
      const pChoose = new MockElement("div", { role: "option", class: "MocG8c", "data-value": "" });
      pChoose.appendChild(new MockElement("span", { class: "vRMGwf" }, "Choose"));
      portal.appendChild(pChoose);

      for (const optText of optionsList) {
        const optEl = new MockElement("div", { role: "option", class: "MocG8c", "data-value": optText });
        optEl.appendChild(new MockElement("span", { class: "vRMGwf" }, optText));
        let sawMouseDown = false;
        optEl.addEventListener("mousedown", () => {
          sawMouseDown = true;
        });
        optEl._onClick = () => {
          if (failSelection) {
            closeMenu();
            return;
          }
          if (requireMouseDownToSelect && !sawMouseDown) return;
          for (const [k, sOpt] of staticOptMap.entries()) {
            sOpt.setAttribute("aria-selected", k === optText ? "true" : "false");
          }
          chooseOpt.setAttribute("aria-selected", "false");
          closeMenu();
        };
        portal.appendChild(optEl);
      }
      // Mount portal inside listbox (like Google Forms frequently does) to test .ry3kXd vs .OA0qNb separation
      listbox.appendChild(portal);
    }, asyncDelayMs);
  };

  doc.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape" && listbox.getAttribute("aria-expanded") === "true") {
      closeMenu();
    }
  });

  return {
    item,
    listbox,
    isOpen: () => listbox.getAttribute("aria-expanded") === "true",
    getSelected: () => {
      for (const [k, sOpt] of staticOptMap.entries()) {
        if (sOpt.getAttribute("aria-selected") === "true") return k;
      }
      return "";
    }
  };
}

async function runTests() {
  console.log("1. Checking syntax and manifest validity...");
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, "manifest.json"), "utf8"));
  assert.strictEqual(manifest.manifest_version, 3);
  assert.strictEqual(manifest.version, "1.1.1");
  assert.deepStrictEqual(manifest.permissions, ["storage", "activeTab"]);
  assert.deepStrictEqual(manifest.host_permissions, ["https://docs.google.com/forms/*"]);

  for (const jsFile of ["popup.js", "content.js"]) {
    const code = fs.readFileSync(path.join(EXT_DIR, jsFile), "utf8");
    new vm.Script(code, { filename: jsFile });
  }
  const html = fs.readFileSync(path.join(EXT_DIR, "popup.html"), "utf8");
  for (const field of ["fullName", "rollNumber", "college", "branch", "startYear", "endYear", "mobile", "email", "location"]) {
    assert(html.includes(`name="${field}"`), `popup.html missing input ${field}`);
  }

  console.log("2. Testing popup.js validation, URL checks, storage, and emailRecording reporting...");
  const popupApi = require(path.join(EXT_DIR, "popup.js"));
  assert.strictEqual(popupApi.checkGoogleFormUrl("https://docs.google.com/forms/d/e/123/viewform").ok, true);
  assert.strictEqual(popupApi.checkGoogleFormUrl("https://docs.google.com/forms/u/0/d/abc/viewform").ok, true);
  assert.strictEqual(popupApi.checkGoogleFormUrl("https://docs.google.com/forms/d/abc/edit").ok, false);
  assert.strictEqual(popupApi.checkGoogleFormUrl("https://example.com").ok, false);
  assert.strictEqual(popupApi.checkGoogleFormUrl(undefined).ok, false);

  assert.strictEqual(popupApi.validateProfile({
    fullName: "Aarav Sharma",
    startYear: "2023",
    endYear: "2027",
    mobile: "+91 9000012345",
    email: "student.demo@gmail.com"
  }).valid, true);
  assert.strictEqual(popupApi.validateProfile({ startYear: "2027", endYear: "2023" }).valid, false);
  assert.strictEqual(popupApi.validateProfile({ startYear: "23" }).valid, false);
  assert.strictEqual(popupApi.validateProfile({ email: "invalid-email" }).valid, false);
  assert.strictEqual(popupApi.validateProfile({ mobile: "123" }).valid, false);

  {
    const doc = createMockDocument();
    const form = new MockElement("form", { id: "profileForm" });
    const inputs = {};
    for (const f of popupApi.PROFILE_FIELDS) {
      const inp = new MockElement("input", { name: f });
      inputs[f] = inp;
      form.appendChild(inp);
    }
    form.elements = { namedItem: (name) => inputs[name] || null };
    const saveStatus = new MockElement("span", { id: "saveStatus" });
    const message = new MockElement("p", { id: "message" });
    const fillButton = new MockElement("button", { id: "fillButton" });
    const resultsBox = new MockElement("div", { id: "resultsBox", hidden: "true" });
    const resultsBadges = new MockElement("div", { id: "resultsBadges" });
    const resultsList = new MockElement("ul", { id: "resultsList" });
    resultsBox.appendChild(resultsBadges);
    resultsBox.appendChild(resultsList);
    doc.body.appendChild(form);
    doc.body.appendChild(saveStatus);
    doc.body.appendChild(message);
    doc.body.appendChild(fillButton);
    doc.body.appendChild(resultsBox);

    const storageData = {};
    let lastSentMessage = null;
    global.document = doc;
    global.FormData = class {
      entries() {
        return popupApi.PROFILE_FIELDS.map((k) => [k, inputs[k].value]);
      }
    };
    global.chrome = {
      storage: {
        local: {
          async get(key) {
            return { [key]: storageData[key] };
          },
          async set(obj) {
            Object.assign(storageData, obj);
          }
        }
      },
      tabs: {
        async query() {
          return [{ id: 1, url: "https://docs.google.com/forms/d/e/test/viewform" }];
        },
        async sendMessage(tabId, msg) {
          lastSentMessage = { tabId, msg };
          return {
            message: "Filled 3 questions. Review before submitting.",
            summary: { filled: 3, skippedAlreadyFilled: 1, ambiguous: 0, failed: 0, missingProfileValue: 0, unmatched: 1 },
            details: {
              filled: [{ question: "Email recording confirmation", field: "emailRecording" }],
              unmatched: ["Why do you want to join?"]
            }
          };
        }
      }
    };

    popupApi.initPopup();
    await new Promise((r) => setTimeout(r, 10));
    assert.strictEqual(saveStatus.textContent, "Not saved");

    inputs.fullName.value = "Aarav Sharma";
    inputs.email.value = "student.demo@gmail.com";
    form.dispatchEvent({ type: "input", bubbles: true });
    assert.strictEqual(saveStatus.textContent, "Unsaved changes");

    fillButton.click();
    await new Promise((r) => setTimeout(r, 20));
    assert.strictEqual(storageData.smartFormProfile.email, "student.demo@gmail.com");
    assert.strictEqual(saveStatus.textContent, "Saved locally ✓");
    assert.strictEqual(lastSentMessage.msg.type, "SMARTFORM_AUTOFILL");
    assert.strictEqual(resultsBox.hidden, false);
    assert(resultsBadges.textContent.includes("3 filled"));
    assert(resultsList.textContent.includes("Checked: Email recording confirmation"));
    assert(!resultsList.textContent.includes("student.demo@gmail.com"), "Email PII leaked into UI results");

    for (const f of popupApi.PROFILE_FIELDS) inputs[f].value = "";
    popupApi.initPopup();
    await new Promise((r) => setTimeout(r, 15));
    assert.strictEqual(inputs.email.value, "student.demo@gmail.com");
    assert.strictEqual(saveStatus.textContent, "Profile loaded");

    delete global.chrome;
    delete global.FormData;
    delete global.document;
  }

  console.log("3. Testing email & general question recognition + exclusions...");
  const contentApi = require(path.join(EXT_DIR, "content.js"));
  const fullProfile = {
    fullName: "Aarav Sharma",
    rollNumber: "23DEMO1001",
    college: "Example Institute of Technology",
    branch: "Information Technology",
    startYear: "2023",
    endYear: "2027",
    mobile: "9000012345",
    email: "student.demo@gmail.com",
    location: "Hyderabad, Telangana"
  };

  const positiveCases = [
    ["Email", "email"],
    ["Email ID", "email"],
    ["Gmail ID", "email"],
    ["E-mail address", "email"],
    ["Enter your email", "email"],
    ["Student email ID", "email"],
    ["Student Gmail ID", "email"],
    ["Candidate email address", "email"],
    ["Contact email", "email"],
    ["College Email or Personal Gmail", "email"],
    ["Enter your full name", "fullName"],
    ["Candidate Name *", "fullName"],
    ["Name (as per College ID)", "fullName"],
    ["University Roll Number", "rollNumber"],
    ["Registration ID", "rollNumber"],
    ["College Roll No.", "rollNumber"],
    ["Name of Institution", "college"],
    ["Current College", "college"],
    ["College/Institution", "college"],
    ["Name of university", "college"],
    ["Department", "branch"],
    ["Engineering Stream", "branch"],
    ["Course / Branch", "branch"],
    ["Year of Admission", "startYear"],
    ["Year of joining", "startYear"],
    ["Expected Graduation", "endYear"],
    ["Passing year", "endYear"],
    ["Contact Number", "mobile"],
    ["Ph. No.", "mobile"],
    ["Current Location", "location"]
  ];

  for (const [q, expectedField] of positiveCases) {
    const res = contentApi.matchProfileField(q, fullProfile);
    assert.strictEqual(res.status, "matched", `Expected matched for "${q}", got ${JSON.stringify(res)}`);
    assert.strictEqual(res.field, expectedField, `Wrong field for "${q}"`);
  }

  const negativeOrSkipCases = [
    "Father's Name",
    "Mother's Name",
    "Parent / Guardian Contact Number",
    "Alternate Mobile Number",
    "Emergency Contact Number",
    "Parent Email",
    "Alternate Email",
    "College Email ID",
    "Official Email Address",
    "First Name",
    "Last Name",
    "Team Name",
    "Company Name",
    "Preferred Work Location",
    "Place of Birth",
    "Exam Center City",
    "College Location",
    "10th Passing Year",
    "12th Passing Year",
    "Current Year of Study",
    "Batch",
    "Why do you want to join this hackathon?",
    "Email or Phone Number"
  ];

  for (const q of negativeOrSkipCases) {
    const res = contentApi.matchProfileField(q, fullProfile);
    assert.notStrictEqual(res.status, "matched", `Should NOT match "${q}", got ${JSON.stringify(res)}`);
  }

  const noRollRes = contentApi.matchProfileField("College Roll Number", { ...fullProfile, rollNumber: "" });
  assert.strictEqual(noRollRes.status, "missing_profile_value");
  assert.strictEqual(noRollRes.field, "rollNumber");

  console.log("4. Testing branch dropdown option matching & async Google Forms interaction...");
  const branchOptions = [
    { element: "IT", text: "IT" },
    { element: "CSE", text: "CSE" },
    { element: "ECE", text: "ECE" },
    { element: "EEE", text: "EEE" },
    { element: "MECH", text: "Mechanical" },
    { element: "CIVIL", text: "Civil" }
  ];
  assert.strictEqual(contentApi.matchOption(branchOptions, "Information Technology", "branch").element, "IT");
  assert.strictEqual(
    contentApi.matchOption(
      [{ element: "IT_FULL", text: "Information Technology" }, { element: "CS", text: "Computer Science" }],
      "IT",
      "branch"
    ).element,
    "IT_FULL"
  );
  assert.strictEqual(
    contentApi.matchOption(
      [{ element: "FULL", text: "Information Technology" }, { element: "SHORT", text: "IT" }, ...branchOptions.slice(1)],
      "Information Technology",
      "branch"
    ).element,
    "FULL"
  );
  assert.strictEqual(
    contentApi.matchOption(
      [{ element: "BTECH_IT", text: "Information Technology (B.Tech)" }, { element: "MTECH_IT", text: "Information Technology (M.Tech)" }],
      "Information Technology",
      "branch"
    ).ambiguous,
    true
  );
  assert.strictEqual(
    contentApi.matchOption([{ element: "CSE", text: "CSE" }, { element: "CIVIL", text: "Civil" }], "Information Technology", "branch").matched,
    false
  );

  // Test realistic Google Forms dropdown DOM with static .ry3kXd clones + async .OA0qNb portal + mousedown verification
  {
    const doc = createMockDocument();
    global.document = doc;
    global.Event = MockEvent;
    global.MouseEvent = MockMouseEvent;
    global.InputEvent = MockInputEvent;
    global.KeyboardEvent = MockKeyboardEvent;
    global.window = { getComputedStyle: (el) => el.style || {} };

    // 4a. Information Technology -> IT (with static .ry3kXd clones present!)
    const ddIT = makeRealisticGoogleDropdown(
      "Branch *",
      ["IT", "CSE", "ECE", "EEE", "Mechanical", "Civil"],
      { doc, asyncDelayMs: 40, requireMouseDownToSelect: true }
    );
    doc.body.appendChild(ddIT.item);
    const outIT = await contentApi.fillAriaDropdown(ddIT.listbox, "Information Technology", "branch");
    assert.strictEqual(outIT.status, "filled", `outIT failed: ${JSON.stringify(outIT)}, selected=${ddIT.getSelected()}`);
    assert.strictEqual(ddIT.getSelected(), "IT");
    assert.strictEqual(ddIT.isOpen(), false);

    // 4b. Already selected branch -> skipped_filled (unchanged)
    const outAlready = await contentApi.fillAriaDropdown(ddIT.listbox, "Information Technology", "branch");
    assert.strictEqual(outAlready.status, "skipped_filled");
    assert.strictEqual(ddIT.getSelected(), "IT");

    // 4c. Information Technology -> Information Technology
    const ddFull = makeRealisticGoogleDropdown(
      "Department *",
      ["Information Technology", "Computer Science", "ECE", "Mechanical"],
      { doc, asyncDelayMs: 40, requireMouseDownToSelect: true }
    );
    doc.body.appendChild(ddFull.item);
    const outFull = await contentApi.fillAriaDropdown(ddFull.listbox, "Information Technology", "branch");
    assert.strictEqual(outFull.status, "filled");
    assert.strictEqual(ddFull.getSelected(), "Information Technology");

    // 4d. IT -> Information Technology
    const ddFromShort = makeRealisticGoogleDropdown(
      "Branch *",
      ["Information Technology", "Computer Science", "Civil"],
      { doc, asyncDelayMs: 35, requireMouseDownToSelect: true }
    );
    doc.body.appendChild(ddFromShort.item);
    const outShort = await contentApi.fillAriaDropdown(ddFromShort.listbox, "IT", "branch");
    assert.strictEqual(outShort.status, "filled");
    assert.strictEqual(ddFromShort.getSelected(), "Information Technology");

    // 4e. No matching option -> skipped, menu closed
    const ddNoMatch = makeRealisticGoogleDropdown(
      "Branch *",
      ["Biotechnology", "Chemical Engineering", "Aerospace"],
      { doc, asyncDelayMs: 35, requireMouseDownToSelect: true }
    );
    doc.body.appendChild(ddNoMatch.item);
    const outNoMatch = await contentApi.fillAriaDropdown(ddNoMatch.listbox, "Information Technology", "branch");
    assert.strictEqual(outNoMatch.status, "failed");
    assert.strictEqual(ddNoMatch.getSelected(), "");
    assert.strictEqual(ddNoMatch.isOpen(), false);

    // 4f. Multiple ambiguous options -> skipped, menu closed
    const ddAmbig = makeRealisticGoogleDropdown(
      "Branch *",
      ["Information Technology (B.Tech)", "Information Technology (M.Tech)"],
      { doc, asyncDelayMs: 35, requireMouseDownToSelect: true }
    );
    doc.body.appendChild(ddAmbig.item);
    const outAmbig = await contentApi.fillAriaDropdown(ddAmbig.listbox, "Information Technology", "branch");
    assert.strictEqual(outAmbig.status, "failed");
    assert.strictEqual(outAmbig.reason, "Multiple matching dropdown options");
    assert.strictEqual(ddAmbig.getSelected(), "");
    assert.strictEqual(ddAmbig.isOpen(), false);

    // 4g. Honest verification failure if click didn't update selected state
    const ddSilentFail = makeRealisticGoogleDropdown(
      "Branch *",
      ["IT", "CSE"],
      { doc, asyncDelayMs: 35, failSelection: true }
    );
    doc.body.appendChild(ddSilentFail.item);
    const outSilentFail = await contentApi.fillAriaDropdown(ddSilentFail.listbox, "Information Technology", "branch");
    assert.strictEqual(outSilentFail.status, "failed");
    assert.strictEqual(outSilentFail.reason, "Dropdown selection could not be verified");

    delete global.document;
    delete global.Event;
    delete global.MouseEvent;
    delete global.InputEvent;
    delete global.KeyboardEvent;
    delete global.window;
  }

  console.log("5. Testing Google Forms email recording checkbox scenarios...");
  {
    const doc = createMockDocument();
    global.document = doc;
    global.Event = MockEvent;
    global.MouseEvent = MockMouseEvent;
    global.InputEvent = MockInputEvent;
    global.KeyboardEvent = MockKeyboardEvent;
    global.window = { getComputedStyle: (el) => el.style || {} };

    // 5a. Matching email unchecked -> gets checked and reported
    const recMatch = makeEmailRecordingBlock(
      "Record student.demo@gmail.com as the email to be included with my response",
      { checked: false }
    );
    // 5b. Different email -> skipped (remains unchecked)
    const recDiff = makeEmailRecordingBlock(
      "Record someone.else@gmail.com as the email to be included with my response",
      { checked: false }
    );
    // 5c. Unrelated checkbox -> untouched
    const qUnrelated = makeCheckboxQuestion("Preferred Track", ["Send me a copy of my responses", "Web Dev"]);
    // 5d. Header email card outside [role="listitem"] -> autofilled
    const topEmail = makeTopEmailCard();

    doc.body.appendChild(recMatch.container);
    doc.body.appendChild(recDiff.container);
    doc.body.appendChild(qUnrelated.item);
    doc.body.appendChild(topEmail.card);

    const resRec1 = await contentApi.runAutofill(fullProfile);
    assert.strictEqual(recMatch.checkbox.getAttribute("aria-checked"), "true");
    assert.strictEqual(recDiff.checkbox.getAttribute("aria-checked"), "false");
    assert.strictEqual(qUnrelated.boxes[0].getAttribute("aria-checked"), "false");
    assert.strictEqual(qUnrelated.boxes[1].getAttribute("aria-checked"), "false");
    assert.strictEqual(topEmail.input.value, "student.demo@gmail.com");
    assert(topEmail.input.eventsDispatched.includes("input"));
    assert(topEmail.input.eventsDispatched.includes("change"));
    assert(resRec1.details.filled.some((item) => item.field === "emailRecording"));
    assert(!JSON.stringify(contentApi.formatAutofillResponse(resRec1)).includes("student.demo@gmail.com"));

    // 5e. Repeated autofill -> already checked email recording box stays checked and is counted as skippedAlreadyFilled
    const resRec2 = await contentApi.runAutofill(fullProfile);
    assert.strictEqual(recMatch.checkbox.getAttribute("aria-checked"), "true");
    assert(resRec2.details.skippedAlreadyFilled.some((item) => item.field === "emailRecording"));
    assert.strictEqual(resRec2.summary.filled, 0);

    // 5f. Email recording checkbox inside [role="listitem"] titled "Email" must not double-trigger or fail
    const doc2 = createMockDocument();
    global.document = doc2;
    const recInList = makeEmailRecordingBlock(
      "Record student.demo@gmail.com as the email to be included with my response",
      { checked: true, nativeCheckbox: true, insideListItem: true, headingText: "Email" }
    );
    doc2.body.appendChild(recInList.container);
    const resAlreadyChecked = await contentApi.runAutofill(fullProfile);
    assert.strictEqual(recInList.checkbox.checked, true);
    assert.strictEqual(resAlreadyChecked.summary.totalQuestions, 1);
    assert.strictEqual(resAlreadyChecked.summary.skippedAlreadyFilled, 1);
    assert.strictEqual(resAlreadyChecked.summary.filled, 0);

    delete global.document;
    delete global.Event;
    delete global.MouseEvent;
    delete global.InputEvent;
    delete global.KeyboardEvent;
    delete global.window;
  }

  console.log("6. Testing full regression end-to-end Google Form DOM...");
  {
    const doc = createMockDocument();
    global.document = doc;
    global.Event = MockEvent;
    global.MouseEvent = MockMouseEvent;
    global.InputEvent = MockInputEvent;
    global.KeyboardEvent = MockKeyboardEvent;
    global.window = { getComputedStyle: (el) => el.style || {} };

    const banner = new MockElement("div", { role: "listitem" });
    banner.appendChild(new MockElement("div", { role: "heading" }, "Personal Details"));
    doc.body.appendChild(banner);

    const recHeader = makeEmailRecordingBlock(
      "Record student.demo@gmail.com as the email to be included with my response"
    );
    const qName = makeTextQuestion("Enter your full name *");
    const qStudentGmail = makeTextQuestion("Student Gmail ID *");
    const qPreFilledEmail = makeTextQuestion("Email Address *", { value: "existing@example.com" });
    const qParentEmail = makeTextQuestion("Parent Email");
    const qHidden = makeTextQuestion("Mobile Number", { hidden: true });
    const qParent = makeTextQuestion("Father's Name");
    const qBranch = makeRealisticGoogleDropdown("Branch *", ["CSE", "IT", "ECE"], { doc, asyncDelayMs: 35 });
    const qGradYear = makeRealisticGoogleDropdown("Expected Graduation Year *", ["2025", "2026", "2027", "2028"], { doc, asyncDelayMs: 35 });
    const qMissingOptDropdown = makeRealisticGoogleDropdown("Current Location *", ["Mumbai", "Delhi", "Bengaluru"], { doc, asyncDelayMs: 35 });
    const qSkills = makeCheckboxQuestion("Engineering Stream *", ["CSE", "IT", "ECE"]);
    const qAlreadyRadio = makeRadioQuestion("Department *", ["CSE", "IT"], { preselectedIndex: 0 });
    const qNotes = makeTextQuestion("Why do you want to join?", { textarea: true });

    for (const el of [
      recHeader.container,
      qName.item,
      qStudentGmail.item,
      qPreFilledEmail.item,
      qParentEmail.item,
      qHidden.item,
      qParent.item,
      qBranch.item,
      qGradYear.item,
      qMissingOptDropdown.item,
      qSkills.item,
      qAlreadyRadio.item,
      qNotes.item
    ]) {
      doc.body.appendChild(el);
    }

    const res = await contentApi.runAutofill({
      ...fullProfile,
      branch: "CSE, IT"
    });

    assert.strictEqual(recHeader.checkbox.getAttribute("aria-checked"), "true");
    assert.strictEqual(qName.input.value, "Aarav Sharma");
    assert.strictEqual(qStudentGmail.input.value, "student.demo@gmail.com");
    assert.strictEqual(qPreFilledEmail.input.value, "existing@example.com");
    assert.strictEqual(qParentEmail.input.value, "");
    assert.strictEqual(qHidden.input.value, "");
    assert.strictEqual(qParent.input.value, "");
    assert.strictEqual(qGradYear.getSelected(), "2027");
    assert.strictEqual(qGradYear.isOpen(), false);
    assert.strictEqual(qMissingOptDropdown.getSelected(), "");
    assert.strictEqual(qMissingOptDropdown.isOpen(), false);
    assert.strictEqual(qSkills.boxes[0].getAttribute("aria-checked"), "true");
    assert.strictEqual(qSkills.boxes[1].getAttribute("aria-checked"), "true");
    assert.strictEqual(qSkills.boxes[2].getAttribute("aria-checked"), "false");
    assert.strictEqual(qAlreadyRadio.radios[0].getAttribute("aria-checked"), "true");

    // Note: qBranch receives "CSE, IT" which matches two separate choices? Wait: matchOption checks whole value for dropdown -> no match unless single branch, so test single-branch below too!
    const ddSingleBranch = makeRealisticGoogleDropdown("Branch *", ["CSE", "IT", "ECE"], { doc, asyncDelayMs: 30 });
    doc.body.appendChild(ddSingleBranch.item);
    const singleBranchOutcome = await contentApi.fillAriaDropdown(ddSingleBranch.listbox, fullProfile.branch, "branch");
    assert.strictEqual(singleBranchOutcome.status, "filled");
    assert.strictEqual(ddSingleBranch.getSelected(), "IT");

    // Date input safety
    const qDate = makeTextQuestion("Year of Admission", { type: "date" });
    assert.strictEqual(contentApi.fillTextControl(qDate.input, "2023").status, "failed");
    assert.strictEqual(qDate.input.value, "");

    // Duplicate message listener guard
    let listenerRegistrations = 0;
    global.chrome = {
      runtime: {
        onMessage: {
          addListener() {
            listenerRegistrations++;
          }
        }
      }
    };
    delete global.__smartFormAutofillListenerRegistered;
    delete require.cache[require.resolve(path.join(EXT_DIR, "content.js"))];
    require(path.join(EXT_DIR, "content.js"));
    delete require.cache[require.resolve(path.join(EXT_DIR, "content.js"))];
    require(path.join(EXT_DIR, "content.js"));
    assert.strictEqual(listenerRegistrations, 1);

    console.log("   Regression summary:", res.summary);
    delete global.chrome;
    delete global.__smartFormAutofillListenerRegistered;
    delete global.document;
    delete global.Event;
    delete global.MouseEvent;
    delete global.InputEvent;
    delete global.KeyboardEvent;
    delete global.window;
  }

  console.log("ALL TESTS PASSED!");
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});

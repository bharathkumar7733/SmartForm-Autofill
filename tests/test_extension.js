const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const EXT_DIR = path.resolve(__dirname, "..");

// --- Lightweight DOM Mock for Google Forms, Microsoft Forms, and Popup Tests ---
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

  const attrMatches = [...rest.matchAll(/\[([^\]=*~^$|]+)(\*?=)?(?:"([^"]*)"|'([^']*)'|([^\]]*))?\]/g)];
  for (const m of attrMatches) {
    const key = m[1].trim();
    const op = m[2] || "";
    const expected = m[3] ?? m[4] ?? m[5];
    const actual = el.getAttribute(key);
    if (expected === undefined) {
      if (actual === null && !(key === "hidden" && el.hidden)) return false;
    } else if (op === "*=") {
      if (!actual || !actual.includes(expected)) return false;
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

// --- Google Forms DOM Builders ---
function makeTextQuestion(title, { value = "", type = "text", textarea = false, hidden = false, disabled = false, desc = "" } = {}) {
  const item = new MockElement("div", { role: "listitem", class: "Qr7Oae" });
  if (hidden) item.style.display = "none";
  const heading = new MockElement("div", { role: "heading" });
  heading.appendChild(new MockElement("span", { class: "M7eMe" }, title));
  heading.appendChild(new MockElement("span", { class: "vnumgf", "aria-label": "Required question" }, "*"));
  item.appendChild(heading);

  if (desc) item.appendChild(new MockElement("div", { class: "gubaIc" }, desc));

  const input = new MockElement(textarea ? "textarea" : "input", textarea ? {} : { type });
  input.value = value;
  input.disabled = disabled;
  item.appendChild(input);
  return { item, input };
}

function makeTopEmailCard({ value = "", withLabel = true } = {}) {
  const card = new MockElement("div", { class: "mGzJpd" });
  const inner = new MockElement("div", { class: "geS5n" });
  if (withLabel) inner.appendChild(new MockElement("div", { class: "foqfDc" }, "Email"));
  const input = new MockElement("input", { type: "email", class: "whsOnd zHQkBf" });
  input.value = value;
  inner.appendChild(input);
  card.appendChild(inner);
  return { card, input };
}

function makeEmailRecordingBlock(labelText, { checked = false, nativeCheckbox = false, insideListItem = false, headingText = "Email" } = {}) {
  const container = new MockElement("div", insideListItem ? { role: "listitem", class: "Qr7Oae" } : { class: "mGzJpd" });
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
    cb = new MockElement("div", { role: "checkbox", "aria-checked": checked ? "true" : "false" });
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
    const r = new MockElement("div", { role: "radio", "aria-checked": idx === preselectedIndex ? "true" : "false" });
    r.appendChild(new MockElement("label", {}, labelText));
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
    const cb = new MockElement("div", { role: "checkbox", "aria-checked": preselected.includes(labelText) ? "true" : "false" });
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

  const chooseOpt = makeStaticOption("Choose", !preselected);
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
    if (listbox.getAttribute("aria-expanded") === "true") {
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

// --- Microsoft Forms DOM Builders ---
function makeMsTextQuestion(title, { value = "", textarea = false, hidden = false, disabled = false, subtitle = "" } = {}) {
  const item = new MockElement("div", { "data-automation-id": "questionItem" });
  if (hidden) item.style.display = "none";

  const titleEl = new MockElement("div", { "data-automation-id": "questionTitle" });
  titleEl.appendChild(new MockElement("span", {}, title));
  titleEl.appendChild(new MockElement("span", { "aria-label": "Required" }, "*"));
  if (subtitle) {
    titleEl.appendChild(new MockElement("div", { "data-automation-id": "questionSubtitle" }, subtitle));
  }
  item.appendChild(titleEl);

  const input = new MockElement(textarea ? "textarea" : "input", {
    "data-automation-id": "textInput",
    ...(textarea ? {} : { type: "text" })
  });
  input.value = value;
  input.disabled = disabled;

  let trackedValue = value;
  input._valueTracker = {
    getValue: () => trackedValue,
    setValue: (v) => {
      trackedValue = v;
    }
  };

  item.appendChild(input);
  return { item, input };
}

function makeMsRadioQuestion(title, optionsList, { preselectedIndex = -1, failSelection = false, useAriaRole = false } = {}) {
  const item = new MockElement("div", { "data-automation-id": "questionItem" });
  const titleEl = new MockElement("div", { "data-automation-id": "questionTitle" }, title);
  item.appendChild(titleEl);

  const group = new MockElement("div", { role: "radiogroup", "data-automation-id": "choiceGroup" });
  const radios = optionsList.map((labelText, idx) => {
    const choiceItem = new MockElement("div", { "data-automation-id": "choiceItem" });
    let control;
    if (useAriaRole) {
      control = new MockElement("div", {
        role: "radio",
        "aria-checked": idx === preselectedIndex ? "true" : "false"
      });
      control.appendChild(new MockElement("span", { "data-automation-id": "choiceLabel" }, labelText));
      control._onClick = () => {
        if (failSelection) return;
        radios.forEach((other) => other.setAttribute("aria-checked", "false"));
        control.setAttribute("aria-checked", "true");
      };
      choiceItem.appendChild(control);
    } else {
      const lbl = new MockElement("label");
      control = new MockElement("input", { type: "radio", value: labelText });
      control.checked = idx === preselectedIndex;
      control._onClick = () => {
        if (failSelection) return;
        radios.forEach((other) => {
          other.checked = false;
        });
        control.checked = true;
      };
      lbl.appendChild(control);
      lbl.appendChild(new MockElement("span", { "data-automation-id": "choiceLabel" }, labelText));
      choiceItem.appendChild(lbl);
    }
    group.appendChild(choiceItem);
    return control;
  });

  item.appendChild(group);
  return { item, radios };
}

function makeMsCheckboxQuestion(title, optionsList, { preselected = [] } = {}) {
  const item = new MockElement("div", { "data-automation-id": "questionItem" });
  item.appendChild(new MockElement("div", { "data-automation-id": "questionTitle" }, title));

  const boxes = optionsList.map((labelText) => {
    const choiceItem = new MockElement("div", { "data-automation-id": "choiceItem" });
    const lbl = new MockElement("label");
    const cb = new MockElement("input", { type: "checkbox", value: labelText });
    cb.checked = preselected.includes(labelText);
    cb._onClick = () => {
      cb.checked = !cb.checked;
    };
    lbl.appendChild(cb);
    lbl.appendChild(new MockElement("span", { "data-automation-id": "choiceLabel" }, labelText));
    choiceItem.appendChild(lbl);
    item.appendChild(choiceItem);
    return cb;
  });

  return { item, boxes };
}

function makeMsDropdownQuestion(
  title,
  optionsList,
  { preselected = null, asyncDelayMs = 40, doc, failSelection = false } = {}
) {
  const item = new MockElement("div", { "data-automation-id": "questionItem" });
  item.appendChild(new MockElement("div", { "data-automation-id": "questionTitle" }, title));

  const trigger = new MockElement("div", {
    "data-automation-id": "dropdownElement",
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    role: "combobox"
  });
  const displaySpan = new MockElement("span", { "data-automation-id": "dropdownLabel" }, preselected || "Select your answer");
  trigger.appendChild(displaySpan);
  item.appendChild(trigger);

  let selectedValue = preselected || "";
  let listboxPopup = null;

  function closeMenu() {
    trigger.setAttribute("aria-expanded", "false");
    if (listboxPopup) {
      listboxPopup.remove();
      listboxPopup = null;
    }
  }

  trigger._onClick = () => {
    if (trigger.getAttribute("aria-expanded") === "true") {
      closeMenu();
      return;
    }
    trigger.setAttribute("aria-expanded", "true");
    setTimeout(() => {
      if (trigger.getAttribute("aria-expanded") !== "true") return;
      listboxPopup = new MockElement("div", { role: "listbox", id: `ms-lb-${Math.random().toString(36).slice(2)}` });
      trigger.setAttribute("aria-controls", listboxPopup.id);

      for (const optText of optionsList) {
        const optEl = new MockElement("div", { role: "option", "data-value": optText });
        optEl.appendChild(new MockElement("span", {}, optText));
        optEl._onClick = () => {
          if (!failSelection) {
            selectedValue = optText;
            displaySpan.textContent = optText;
          }
          closeMenu();
        };
        listboxPopup.appendChild(optEl);
      }
      doc.body.appendChild(listboxPopup);
    }, asyncDelayMs);
  };

  doc.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape" && trigger.getAttribute("aria-expanded") === "true") {
      closeMenu();
    }
  });

  return {
    item,
    trigger,
    isOpen: () => trigger.getAttribute("aria-expanded") === "true",
    getSelected: () => selectedValue
  };
}

async function runTests() {
  console.log("1. Checking manifest, syntax, and modular script paths...");
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, "manifest.json"), "utf8"));
  assert.strictEqual(manifest.manifest_version, 3);
  assert.strictEqual(manifest.version, "1.2.0");
  assert.deepStrictEqual(manifest.permissions, ["storage", "activeTab"]);
  assert(manifest.host_permissions.includes("https://docs.google.com/forms/*"));
  assert(manifest.host_permissions.includes("https://forms.office.com/*"));
  assert(manifest.host_permissions.includes("https://forms.microsoft.com/*"));
  assert(manifest.host_permissions.includes("https://forms.cloud.microsoft/*"));
  assert.strictEqual(manifest.content_scripts.length, 2);

  for (const cs of manifest.content_scripts) {
    for (const relPath of cs.js) {
      const fullPath = path.join(EXT_DIR, relPath);
      assert(fs.existsSync(fullPath), `Missing manifest script: ${relPath}`);
      new vm.Script(fs.readFileSync(fullPath, "utf8"), { filename: relPath });
    }
  }
  new vm.Script(fs.readFileSync(path.join(EXT_DIR, "popup.js"), "utf8"), { filename: "popup.js" });

  const html = fs.readFileSync(path.join(EXT_DIR, "popup.html"), "utf8");
  for (const field of ["fullName", "rollNumber", "college", "branch", "startYear", "endYear", "mobile", "email", "location"]) {
    assert(html.includes(`name="${field}"`), `popup.html missing input ${field}`);
  }
  assert(html.includes('id="platformBadge"'));

  console.log("2. Testing shared profile, platform detection, and popup UI...");
  const profileApi = require(path.join(EXT_DIR, "content", "shared", "profile.js"));
  const matcherApi = require(path.join(EXT_DIR, "content", "shared", "matcher.js"));
  const domApi = require(path.join(EXT_DIR, "content", "shared", "dom-utils.js"));
  const resultsApi = require(path.join(EXT_DIR, "content", "shared", "results.js"));
  const popupApi = require(path.join(EXT_DIR, "popup.js"));
  const googleApi = require(path.join(EXT_DIR, "content", "google-forms.js"));
  const msApi = require(path.join(EXT_DIR, "content", "microsoft-forms.js"));

  assert.strictEqual(profileApi.detectPlatform("https://docs.google.com/forms/d/e/123/viewform").platform, "google_forms");
  assert.strictEqual(profileApi.detectPlatform("https://docs.google.com/forms/d/e/123/viewform").ok, true);
  assert.strictEqual(profileApi.detectPlatform("https://docs.google.com/forms/d/abc/edit").ok, false);
  assert.strictEqual(profileApi.detectPlatform("https://forms.office.com/r/AbCdEf").platform, "microsoft_forms");
  assert.strictEqual(profileApi.detectPlatform("https://forms.office.com/r/AbCdEf").ok, true);
  assert.strictEqual(profileApi.detectPlatform("https://forms.microsoft.com/r/AbCdEf").platform, "microsoft_forms");
  assert.strictEqual(profileApi.detectPlatform("https://forms.cloud.microsoft/r/AbCdEf").platform, "microsoft_forms");
  assert.strictEqual(profileApi.detectPlatform("https://forms.office.com/Pages/DesignPageV2.aspx").ok, false);
  assert.strictEqual(profileApi.detectPlatform("https://example.com").platform, "unsupported");
  assert.strictEqual(profileApi.detectPlatform(undefined).platform, "unsupported");

  assert.strictEqual(popupApi.validateProfile({
    fullName: "Aarav Sharma",
    startYear: "2023",
    endYear: "2027",
    mobile: "+91 9000012345",
    email: "student.demo@gmail.com"
  }).valid, true);
  assert.strictEqual(popupApi.validateProfile({ startYear: "2027", endYear: "2023" }).valid, false);
  assert.strictEqual(popupApi.validateProfile({ email: "invalid-email" }).valid, false);

  // Popup simulation on Microsoft Forms tab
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
    const platformBadge = new MockElement("span", { id: "platformBadge" });
    const resultsBox = new MockElement("div", { id: "resultsBox", hidden: "true" });
    const resultsBadges = new MockElement("div", { id: "resultsBadges" });
    const resultsList = new MockElement("ul", { id: "resultsList" });
    resultsBox.appendChild(resultsBadges);
    resultsBox.appendChild(resultsList);
    doc.body.appendChild(form);
    doc.body.appendChild(saveStatus);
    doc.body.appendChild(message);
    doc.body.appendChild(fillButton);
    doc.body.appendChild(platformBadge);
    doc.body.appendChild(resultsBox);

    const storageData = {};
    let activeUrl = "https://forms.office.com/r/TestForm123";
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
          return [{ id: 7, url: activeUrl }];
        },
        async sendMessage() {
          return {
            platform: "microsoft_forms",
            message: "Filled 4 questions. Review before submitting.",
            summary: { filled: 4, skippedAlreadyFilled: 1, ambiguous: 1, failed: 1, missingProfileValue: 1, unmatched: 1 },
            details: {
              filled: [{ question: "Full Name", field: "fullName" }],
              ambiguous: ["Email or Phone Number"],
              missingProfileValue: [{ question: "Roll Number", field: "rollNumber" }],
              failed: [{ question: "Branch", field: "branch", reason: "No matching dropdown option" }],
              unmatched: ["Why join?"]
            }
          };
        }
      }
    };

    popupApi.initPopup();
    await new Promise((r) => setTimeout(r, 15));
    assert.strictEqual(platformBadge.textContent, "Microsoft Forms");
    assert.strictEqual(fillButton.textContent, "⚡ Autofill Microsoft Form");

    inputs.fullName.value = "Aarav Sharma";
    inputs.email.value = "student.demo@gmail.com";
    form.dispatchEvent({ type: "input", bubbles: true });
    assert.strictEqual(saveStatus.textContent, "Unsaved changes");

    fillButton.click();
    await new Promise((r) => setTimeout(r, 20));
    assert.strictEqual(saveStatus.textContent, "Saved locally ✓");
    assert(resultsBadges.textContent.includes("4 filled"));
    assert(resultsBadges.textContent.includes("1 already filled"));
    assert(resultsBadges.textContent.includes("1 ambiguous"));
    assert(resultsBadges.textContent.includes("1 missing profile value"));
    assert(resultsBadges.textContent.includes("1 failed"));
    assert(resultsBadges.textContent.includes("1 unmatched"));
    assert(!resultsList.textContent.includes("student.demo@gmail.com"));

    // Check Unsupported site badge
    activeUrl = "https://example.com";
    popupApi.initPopup();
    await new Promise((r) => setTimeout(r, 15));
    assert.strictEqual(platformBadge.textContent, "Unsupported website");

    delete global.chrome;
    delete global.FormData;
    delete global.document;
  }

  console.log("3. Testing shared question matching & exclusions...");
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
    ["1. Full Name *", "fullName"],
    ["Candidate Name", "fullName"],
    ["Roll Number", "rollNumber"],
    ["Registration Number", "rollNumber"],
    ["College Name", "college"],
    ["Institution Name", "college"],
    ["Branch", "branch"],
    ["Department", "branch"],
    ["Joining Year", "startYear"],
    ["Passing Year", "endYear"],
    ["Graduation Year", "endYear"],
    ["Mobile Number", "mobile"],
    ["Phone Number", "mobile"],
    ["Email Address", "email"],
    ["Gmail ID", "email"],
    ["Student Gmail ID", "email"],
    ["College Email or Personal Gmail", "email"],
    ["Location", "location"]
  ];
  for (const [q, expected] of positiveCases) {
    const res = matcherApi.matchProfileField(q, fullProfile);
    assert.strictEqual(res.status, "matched", `Expected matched for "${q}", got ${JSON.stringify(res)}`);
    assert.strictEqual(res.field, expected);
  }

  for (const bad of ["Parent Email", "Alternate Email", "Father's Name", "Emergency Contact", "College Email ID", "10th Passing Year", "Preferred Location", "Email or Phone Number"]) {
    assert.notStrictEqual(matcherApi.matchProfileField(bad, fullProfile).status, "matched", `Should skip "${bad}"`);
  }

  console.log("4. Testing Microsoft Forms DOM autofill suite (all controls + edge cases)...");
  {
    const doc = createMockDocument();
    global.document = doc;
    global.Event = MockEvent;
    global.MouseEvent = MockMouseEvent;
    global.InputEvent = MockInputEvent;
    global.KeyboardEvent = MockKeyboardEvent;
    global.window = { getComputedStyle: (el) => el.style || {} };

    const qMsName = makeMsTextQuestion("1. Full Name", { subtitle: "As per university records" });
    const qMsBio = makeMsTextQuestion("2. Roll Number", { textarea: true });
    const qMsEmail = makeMsTextQuestion("3. Email Address");
    const qMsPreFilled = makeMsTextQuestion("4. College Name", { value: "Existing College" });
    const qMsParent = makeMsTextQuestion("5. Parent Mobile Number");
    const qMsAmbig = makeMsTextQuestion("6. Email or Phone Number");
    const qMsMissingVal = makeMsTextQuestion("7. Current Location");
    const qMsRadio = makeMsRadioQuestion("8. Department", ["CSE", "Information Technology", "ECE"]);
    const qMsAriaRadioPre = makeMsRadioQuestion("9. Branch", ["IT", "CSE"], { preselectedIndex: 0, useAriaRole: true });
    const qMsCheckbox = makeMsCheckboxQuestion("10. Engineering Stream", ["CSE", "IT", "ECE", "Unrelated"]);
    const qMsCheckboxPre = makeMsCheckboxQuestion("11. Branch", ["CSE", "IT"], { preselected: ["CSE"] });
    const qMsDropdown = makeMsDropdownQuestion("12. Branch", ["IT", "CSE", "ECE", "Mechanical"], { doc, asyncDelayMs: 40 });
    const qMsDropdownPre = makeMsDropdownQuestion("13. Graduation Year", ["2026", "2027"], { preselected: "2027", doc, asyncDelayMs: 30 });
    const qMsDropdownMiss = makeMsDropdownQuestion("14. Branch", ["Biotech", "Civil"], { doc, asyncDelayMs: 30 });
    const qMsDropdownAmbig = makeMsDropdownQuestion("15. Branch", ["Information Technology (B.Tech)", "Information Technology (M.Tech)"], { doc, asyncDelayMs: 30 });
    const qMsDropdownFailVerify = makeMsDropdownQuestion("16. Branch", ["IT", "CSE"], { doc, asyncDelayMs: 30, failSelection: true });

    // Submit/Next buttons must NEVER be clicked
    let submitClicked = false;
    const submitBtn = new MockElement("button", { "data-automation-id": "submitButton" }, "Submit");
    submitBtn._onClick = () => {
      submitClicked = true;
    };

    for (const node of [
      qMsName.item,
      qMsBio.item,
      qMsEmail.item,
      qMsPreFilled.item,
      qMsParent.item,
      qMsAmbig.item,
      qMsMissingVal.item,
      qMsRadio.item,
      qMsAriaRadioPre.item,
      qMsCheckbox.item,
      qMsCheckboxPre.item,
      qMsDropdown.item,
      qMsDropdownPre.item,
      qMsDropdownMiss.item,
      qMsDropdownAmbig.item,
      qMsDropdownFailVerify.item,
      submitBtn
    ]) {
      doc.body.appendChild(node);
    }

    const resMs1 = await msApi.runAutofill({
      ...fullProfile,
      location: "" // test empty profile value handling
    });

    assert.strictEqual(submitClicked, false);
    assert.strictEqual(qMsName.input.value, "Aarav Sharma");
    assert(qMsName.input.eventsDispatched.includes("input"));
    assert(qMsName.input.eventsDispatched.includes("change"));
    assert(qMsName.input.eventsDispatched.includes("blur"));
    assert.strictEqual(qMsBio.input.value, "23DEMO1001");
    assert.strictEqual(qMsEmail.input.value, "student.demo@gmail.com");
    assert.strictEqual(qMsPreFilled.input.value, "Existing College");
    assert.strictEqual(qMsParent.input.value, "");
    assert.strictEqual(qMsAmbig.input.value, "");
    assert.strictEqual(qMsRadio.radios[1].checked, true);
    assert.strictEqual(qMsAriaRadioPre.radios[0].getAttribute("aria-checked"), "true");

    // Already filled by runAutofill with branch="Information Technology" -> IT checked
    assert.strictEqual(qMsCheckbox.boxes[1].checked, true);
    assert.strictEqual(qMsCheckbox.boxes[0].checked, false);
    assert.strictEqual(qMsCheckbox.boxes[3].checked, false);

    // Multi-checkbox test with comma-separated value on fresh checkbox question
    const qMsCheckboxMulti = makeMsCheckboxQuestion("Engineering Stream", ["CSE", "IT", "ECE", "Unrelated"]);
    doc.body.appendChild(qMsCheckboxMulti.item);
    const cbOutcome = msApi.fillCheckboxControl(qMsCheckboxMulti.item, "CSE, IT", "branch");
    assert.strictEqual(cbOutcome.status, "filled");
    assert.strictEqual(qMsCheckboxMulti.boxes[0].checked, true);
    assert.strictEqual(qMsCheckboxMulti.boxes[1].checked, true);
    assert.strictEqual(qMsCheckboxMulti.boxes[2].checked, false);
    assert.strictEqual(qMsCheckboxMulti.boxes[3].checked, false);
    // Repeated fill on multi-checkbox must preserve selections and report skipped_filled
    assert.strictEqual(msApi.fillCheckboxControl(qMsCheckboxMulti.item, "CSE, IT", "branch").status, "skipped_filled");

    // Pre-checked checkbox must remain untouched
    assert.strictEqual(qMsCheckboxPre.boxes[0].checked, true);
    assert.strictEqual(qMsCheckboxPre.boxes[1].checked, false);

    // Dropdown branch alias Information Technology -> IT + closed + verified
    assert.strictEqual(qMsDropdown.getSelected(), "IT");
    assert.strictEqual(qMsDropdown.isOpen(), false);
    // Already selected dropdown untouched
    assert.strictEqual(qMsDropdownPre.getSelected(), "2027");
    // Missing/ambiguous/failed dropdowns did not select anything and closed
    assert.strictEqual(qMsDropdownMiss.getSelected(), "");
    assert.strictEqual(qMsDropdownMiss.isOpen(), false);
    assert.strictEqual(qMsDropdownAmbig.getSelected(), "");
    assert.strictEqual(qMsDropdownAmbig.isOpen(), false);
    assert.strictEqual(qMsDropdownFailVerify.getSelected(), "");
    assert.strictEqual(qMsDropdownFailVerify.isOpen(), false);

    // Verify IT -> Information Technology dropdown
    const qMsShortBranch = makeMsDropdownQuestion("Branch", ["Information Technology", "Computer Science"], { doc, asyncDelayMs: 30 });
    doc.body.appendChild(qMsShortBranch.item);
    const shortRes = await msApi.fillMicrosoftDropdown(qMsShortBranch.trigger, "IT", "branch");
    assert.strictEqual(shortRes.status, "filled");
    assert.strictEqual(qMsShortBranch.getSelected(), "Information Technology");

    // Verify dynamic question mounted after initial scan is picked up on next Autofill
    const qMsDynamic = makeMsTextQuestion("Joining Year");
    doc.body.appendChild(qMsDynamic.item);
    const resMs2 = await msApi.runAutofill({ ...fullProfile, location: "" });
    assert.strictEqual(qMsDynamic.input.value, "2023");
    assert.strictEqual(resMs1.summary.ambiguous, 1);
    assert.strictEqual(resMs1.summary.missingProfileValue, 1);
    assert.strictEqual(resMs2.summary.filled, 1); // only the new dynamic Joining Year filled!
    assert.strictEqual(submitClicked, false);

    // Verify failed radio verification
    const qMsRadioFail = makeMsRadioQuestion("Branch", ["IT", "CSE"], { failSelection: true });
    assert.strictEqual(msApi.fillRadioControl(qMsRadioFail.item, "Information Technology", "branch").status, "failed");

    console.log("   Microsoft Forms summary:", resMs1.summary);
    delete global.document;
    delete global.Event;
    delete global.MouseEvent;
    delete global.InputEvent;
    delete global.KeyboardEvent;
    delete global.window;
  }

  console.log("5. Running Google Forms v1.1.1 full regression suite...");
  {
    const doc = createMockDocument();
    global.document = doc;
    global.Event = MockEvent;
    global.MouseEvent = MockMouseEvent;
    global.InputEvent = MockInputEvent;
    global.KeyboardEvent = MockKeyboardEvent;
    global.window = { getComputedStyle: (el) => el.style || {} };

    const recHeader = makeEmailRecordingBlock(
      "Record student.demo@gmail.com as the email to be included with my response"
    );
    const recDiff = makeEmailRecordingBlock(
      "Record other.user@gmail.com as the email to be included with my response"
    );
    const topEmail = makeTopEmailCard();
    const qName = makeTextQuestion("Enter your full name *");
    const qPreFilledEmail = makeTextQuestion("Email Address *", { value: "existing@example.com" });
    const qParentEmail = makeTextQuestion("Parent Email");
    const qBranch = makeRealisticGoogleDropdown("Branch *", ["IT", "CSE", "ECE"], { doc, asyncDelayMs: 35 });
    const qGradYear = makeRealisticGoogleDropdown("Expected Graduation Year *", ["2025", "2026", "2027"], { doc, asyncDelayMs: 35 });
    const qRadio = makeRadioQuestion("Department *", ["CSE", "IT"]);
    const qSkills = makeCheckboxQuestion("Engineering Stream *", ["CSE", "IT", "ECE"]);

    for (const node of [
      recHeader.container,
      recDiff.container,
      topEmail.card,
      qName.item,
      qPreFilledEmail.item,
      qParentEmail.item,
      qBranch.item,
      qGradYear.item,
      qRadio.item,
      qSkills.item
    ]) {
      doc.body.appendChild(node);
    }

    const resG1 = await googleApi.runAutofill(fullProfile);
    assert.strictEqual(recHeader.checkbox.getAttribute("aria-checked"), "true");
    assert.strictEqual(recDiff.checkbox.getAttribute("aria-checked"), "false");
    assert.strictEqual(topEmail.input.value, "student.demo@gmail.com");
    assert.strictEqual(qName.input.value, "Aarav Sharma");
    assert.strictEqual(qPreFilledEmail.input.value, "existing@example.com");
    assert.strictEqual(qParentEmail.input.value, "");
    assert.strictEqual(qBranch.getSelected(), "IT");
    assert.strictEqual(qGradYear.getSelected(), "2027");
    assert.strictEqual(qRadio.radios[1].getAttribute("aria-checked"), "true");
    assert.strictEqual(qSkills.boxes[1].getAttribute("aria-checked"), "true");

    assert.strictEqual(resG1.summary.totalQuestions, 10);
    assert.strictEqual(resG1.summary.filled, 7);
    assert.strictEqual(resG1.summary.skippedAlreadyFilled, 1);
    assert.strictEqual(resG1.summary.unmatched, 1);
    assert.strictEqual(resG1.summary.failed, 1);

    // Repeated autofill preserves everything
    const resG2 = await googleApi.runAutofill(fullProfile);
    assert.strictEqual(resG2.summary.filled, 0);
    assert.strictEqual(resG2.summary.skippedAlreadyFilled, 8);

    // Date input safety
    const qDate = makeTextQuestion("Year of Admission", { type: "date" });
    assert.strictEqual(domApi.fillTextControl(qDate.input, "2023").status, "failed");

    // Verify PII-free formatted response
    const formatted = resultsApi.formatAutofillResponse(resG1, "google_forms");
    assert(!JSON.stringify(formatted).includes("student.demo@gmail.com"));

    console.log("   Google Forms regression summary:", resG1.summary);
    delete global.document;
    delete global.Event;
    delete global.MouseEvent;
    delete global.InputEvent;
    delete global.KeyboardEvent;
    delete global.window;
  }

  console.log("6. Verifying duplicate listener guards...");
  {
    let googleListeners = 0;
    let msListeners = 0;
    global.chrome = {
      runtime: {
        onMessage: {
          addListener() {
            if (global.location?.hostname === "docs.google.com") googleListeners++;
            else msListeners++;
          }
        }
      }
    };

    global.location = { hostname: "docs.google.com", pathname: "/forms/d/e/123/viewform" };
    delete global.__smartFormGoogleListenerRegistered;
    delete require.cache[require.resolve(path.join(EXT_DIR, "content", "google-forms.js"))];
    require(path.join(EXT_DIR, "content", "google-forms.js"));
    delete require.cache[require.resolve(path.join(EXT_DIR, "content", "google-forms.js"))];
    require(path.join(EXT_DIR, "content", "google-forms.js"));
    assert.strictEqual(googleListeners, 1);

    global.location = { hostname: "forms.office.com", pathname: "/r/Abc" };
    delete global.__smartFormMicrosoftListenerRegistered;
    delete require.cache[require.resolve(path.join(EXT_DIR, "content", "microsoft-forms.js"))];
    require(path.join(EXT_DIR, "content", "microsoft-forms.js"));
    delete require.cache[require.resolve(path.join(EXT_DIR, "content", "microsoft-forms.js"))];
    require(path.join(EXT_DIR, "content", "microsoft-forms.js"));
    assert.strictEqual(msListeners, 1);

    delete global.chrome;
    delete global.location;
    delete global.__smartFormGoogleListenerRegistered;
    delete global.__smartFormMicrosoftListenerRegistered;
  }

  console.log("ALL TESTS PASSED!");
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});

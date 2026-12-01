(() => {
  const shared = (typeof globalThis !== "undefined" && globalThis.SmartFormShared) || {};
  const matcher = shared.matcher || (typeof require === "function" ? require("./shared/matcher") : null);
  const dom = shared.dom || (typeof require === "function" ? require("./shared/dom-utils") : null);
  const results = shared.results || (typeof require === "function" ? require("./shared/results") : null);

  const DROPDOWN_POLL_MS = 40;
  const DROPDOWN_TIMEOUT_MS = 700;
  const DROPDOWN_VERIFY_TIMEOUT_MS = 320;

  function isGoogleFormsPage() {
    if (typeof location === "undefined") return true;
    return location.hostname === "docs.google.com" && location.pathname.startsWith("/forms/");
  }

  function isInsideOptionWidget(node) {
    if (!node || typeof node.closest !== "function") return false;
    return Boolean(node.closest('[role="radio"], [role="checkbox"], [role="option"], [role="listbox"], [role="radiogroup"]'));
  }

  function getHeadingTitleText(headingNode) {
    if (!headingNode) return "";
    const primarySpan = headingNode.querySelector?.(".M7eMe");
    if (primarySpan) {
      const spanText = dom.getNodeText(primarySpan);
      if (spanText) return spanText;
    }
    if (typeof headingNode.cloneNode === "function") {
      const clone = headingNode.cloneNode(true);
      if (clone.querySelectorAll) {
        for (const extra of clone.querySelectorAll(".gubaIc, .vnumgf, [aria-label='Required question']")) {
          extra.remove?.();
        }
      }
      const clonedText = dom.getNodeText(clone);
      if (clonedText) return clonedText;
    }
    return dom.getNodeText(headingNode);
  }

  function extractQuestionInfo(container) {
    if (!container) return { title: "", description: "" };

    const descNode = container.querySelector?.(".gubaIc, .freebirdFormviewerComponentsQuestionBaseDescription");
    const description = dom.getNodeText(descNode);

    const priorityGetters = [
      () => dom.getNodeText(container.querySelector?.("[role='heading'] .M7eMe")),
      () => dom.getNodeText(container.querySelector?.(".M7eMe")),
      () => getHeadingTitleText(container.querySelector?.("[role='heading']")),
      () => dom.getNodeText(container.querySelector?.(".HoXoMd")),
      () => dom.getNodeText(container.querySelector?.(".foqfDc, .z12JJ")),
      () => {
        const labelledBy = container.getAttribute?.("aria-labelledby");
        if (!labelledBy || typeof document === "undefined") return "";
        return labelledBy
          .split(/\s+/)
          .map((id) => dom.getNodeText(document.getElementById(id)))
          .filter(Boolean)
          .join(" ");
      },
      () => {
        const labels = [...(container.querySelectorAll?.("label") || [])].filter(
          (node) => !isInsideOptionWidget(node)
        );
        for (const label of labels) {
          const text = dom.getNodeText(label);
          if (text && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(text))) return text;
        }
        return "";
      },
      () => {
        const candidates = [
          container.getAttribute?.("aria-label"),
          container.querySelector?.('[role="radiogroup"], [role="listbox"], input, textarea, select')?.getAttribute?.("aria-label")
        ];
        for (const candidate of candidates) {
          const cleaned = matcher.cleanQuestionLabel(candidate);
          if (cleaned && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(cleaned))) {
            return cleaned;
          }
        }
        return "";
      },
      () => {
        const emailInput = container.querySelector?.('input[type="email"]');
        if (emailInput && dom.isElementVisible(emailInput)) {
          return "Email";
        }
        return "";
      }
    ];

    for (const getter of priorityGetters) {
      const title = matcher.cleanQuestionLabel(getter());
      if (title && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(title))) {
        return { title, description };
      }
    }

    return { title: "", description };
  }

  function getOptionLabel(optionNode) {
    if (!optionNode) return "";
    const spanText = dom.getNodeText(optionNode.querySelector?.(".vRMGwf, .aDTYNe"));
    if (spanText) return spanText;
    const text = matcher.cleanQuestionLabel(optionNode.innerText ?? optionNode.textContent ?? "");
    if (text) return text;
    return matcher.cleanQuestionLabel(optionNode.getAttribute?.("data-value") || optionNode.getAttribute?.("aria-label") || "");
  }

  function fillRadioControl(container, value, fieldKey) {
    const ariaRadios = [...(container.querySelectorAll?.('[role="radio"]') || [])].filter(dom.isElementVisible);
    if (ariaRadios.length > 0) {
      if (ariaRadios.some((opt) => opt.getAttribute?.("aria-checked") === "true")) {
        return { status: "skipped_filled" };
      }
      const enabledRadios = ariaRadios.filter((opt) => !dom.isControlDisabled(opt));
      const candidates = enabledRadios.map((el) => ({ element: el, text: getOptionLabel(el) }));
      const match = matcher.matchOption(candidates, value, fieldKey);
      if (!match.matched) {
        return {
          status: "failed",
          reason: match.ambiguous ? "Multiple matching radio options" : "No matching radio option"
        };
      }
      dom.triggerMouseInteraction(match.element);
      return { status: "filled" };
    }

    const nativeRadios = [...(container.querySelectorAll?.('input[type="radio"]') || [])].filter(dom.isElementVisible);
    if (nativeRadios.length > 0) {
      if (nativeRadios.some((opt) => opt.checked)) {
        return { status: "skipped_filled" };
      }
      const enabledRadios = nativeRadios.filter((opt) => !dom.isControlDisabled(opt));
      const candidates = enabledRadios.map((el) => ({
        element: el,
        text: getOptionLabel(el.closest?.("label")) || el.value || el.getAttribute?.("aria-label") || ""
      }));
      const match = matcher.matchOption(candidates, value, fieldKey);
      if (!match.matched) {
        return {
          status: "failed",
          reason: match.ambiguous ? "Multiple matching radio options" : "No matching radio option"
        };
      }
      dom.triggerMouseInteraction(match.element);
      return { status: "filled" };
    }

    return { status: "failed", reason: "No radio options found" };
  }

  function fillCheckboxControl(container, value, fieldKey) {
    const ariaCheckboxes = [...(container.querySelectorAll?.('[role="checkbox"]') || [])].filter(dom.isElementVisible);
    const nativeCheckboxes = ariaCheckboxes.length === 0
      ? [...(container.querySelectorAll?.('input[type="checkbox"]') || [])].filter(dom.isElementVisible)
      : [];

    const isAria = ariaCheckboxes.length > 0;
    const boxes = isAria ? ariaCheckboxes : nativeCheckboxes;
    if (boxes.length === 0) {
      return { status: "failed", reason: "No checkbox options found" };
    }

    const alreadyChecked = boxes.some((box) =>
      isAria ? box.getAttribute?.("aria-checked") === "true" : Boolean(box.checked)
    );
    if (alreadyChecked) {
      return { status: "skipped_filled" };
    }

    const enabledBoxes = boxes.filter((box) => !dom.isControlDisabled(box));
    const candidates = enabledBoxes.map((el) => ({
      element: el,
      text: isAria
        ? getOptionLabel(el)
        : (getOptionLabel(el.closest?.("label")) || el.value || el.getAttribute?.("aria-label") || "")
    }));

    const choices = String(value)
      .split(/[,;|]+/)
      .map((part) => part.trim())
      .filter(Boolean);

    const targetsToClick = new Set();
    for (const choice of choices) {
      const match = matcher.matchOption(candidates, choice, fieldKey);
      if (match.matched && match.element) {
        targetsToClick.add(match.element);
      }
    }

    if (targetsToClick.size === 0) {
      return { status: "failed", reason: "No matching checkbox option" };
    }

    for (const el of targetsToClick) {
      dom.triggerMouseInteraction(el);
    }
    return { status: "filled" };
  }

  function getDropdownSelectedValue(dropdown) {
    if (!dropdown) return "";
    const selectedCandidates = [
      ...(dropdown.querySelectorAll?.('.ry3kXd [role="option"][aria-selected="true"], [role="option"][aria-selected="true"], .MocG8c.KKjvXb[aria-selected="true"], [aria-selected="true"]') || [])
    ].filter((node) => !node.closest?.(".OA0qNb"));

    for (const selectedOption of selectedCandidates) {
      const labelText = getOptionLabel(selectedOption);
      const normLabel = matcher.normalizeText(labelText);
      if (normLabel && !matcher.PLACEHOLDER_LABELS.has(normLabel)) {
        return labelText;
      }
      const dataVal = matcher.cleanQuestionLabel(selectedOption.getAttribute?.("data-value") || "");
      const normData = matcher.normalizeText(dataVal);
      if (normData && !matcher.PLACEHOLDER_LABELS.has(normData)) {
        return dataVal;
      }
    }

    const displayLabel = dom.getNodeText(dropdown.querySelector?.(".KKjvXb .vRMGwf, .MocG8c.KKjvXb"));
    if (displayLabel && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(displayLabel))) {
      return displayLabel;
    }
    return "";
  }

  function isDropdownAlreadyFilled(dropdown) {
    return Boolean(getDropdownSelectedValue(dropdown));
  }

  function dedupeValidOptions(nodes) {
    const seen = new Set();
    const result = [];
    for (const opt of nodes) {
      if (!opt || seen.has(opt)) continue;
      seen.add(opt);
      if (!dom.isElementVisible(opt) || dom.isControlDisabled(opt)) continue;
      const norm = matcher.normalizeText(getOptionLabel(opt));
      if (!norm || matcher.PLACEHOLDER_LABELS.has(norm)) continue;
      result.push(opt);
    }
    return result;
  }

  function collectDropdownOptions(dropdown) {
    if (typeof document === "undefined") return [];

    const controlledId = dropdown.getAttribute?.("aria-controls") || dropdown.getAttribute?.("aria-owns");
    if (controlledId) {
      const controlled = document.getElementById(controlledId);
      if (controlled) {
        const controlledOpts = dedupeValidOptions(
          [...controlled.querySelectorAll('[role="option"]')].filter((opt) => !opt.closest?.(".ry3kXd"))
        );
        if (controlledOpts.length > 0) return controlledOpts;
      }
    }

    const localPortalOpts = dedupeValidOptions(
      [...(dropdown.querySelectorAll?.('.OA0qNb [role="option"]') || [])]
    );
    if (localPortalOpts.length > 0) return localPortalOpts;

    const docPortalOpts = dedupeValidOptions(
      [...document.querySelectorAll('.OA0qNb [role="option"]')]
    );
    if (docPortalOpts.length > 0) return docPortalOpts;

    if (dropdown.getAttribute?.("aria-expanded") === "true") {
      const expandedOpts = dedupeValidOptions(
        [...(dropdown.querySelectorAll?.('[role="option"]') || [])].filter((opt) => !opt.closest?.(".ry3kXd"))
      );
      if (expandedOpts.length > 0) return expandedOpts;
    }

    return dedupeValidOptions(
      [...document.querySelectorAll('[role="option"]')].filter((opt) => {
        if (opt.closest?.(".ry3kXd")) return false;
        const parentListbox = opt.closest?.('[role="listbox"]');
        return !parentListbox || parentListbox === dropdown;
      })
    );
  }

  function closeDropdownSafely(dropdown) {
    dom.closeMenuViaEscape(dropdown);
    if (dropdown.getAttribute?.("aria-expanded") === "true") {
      dom.triggerMouseInteraction(dropdown);
    }
  }

  async function waitForDropdownSelection(dropdown, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() <= deadline) {
      const selected = getDropdownSelectedValue(dropdown);
      if (selected && dropdown.getAttribute?.("aria-expanded") !== "true") {
        return selected;
      }
      await dom.sleep(30);
    }
    return getDropdownSelectedValue(dropdown);
  }

  async function fillAriaDropdown(dropdown, value, fieldKey) {
    if (!dom.isElementVisible(dropdown) || dom.isControlDisabled(dropdown)) {
      return { status: "failed", reason: "Dropdown is hidden or disabled" };
    }

    if (isDropdownAlreadyFilled(dropdown)) {
      return { status: "skipped_filled" };
    }

    dom.triggerMouseInteraction(dropdown);

    let options = [];
    let retriedInnerTrigger = false;
    const openedAt = Date.now();
    const deadline = openedAt + DROPDOWN_TIMEOUT_MS;
    while (Date.now() <= deadline) {
      options = collectDropdownOptions(dropdown);
      if (options.length > 0) break;
      if (
        !retriedInnerTrigger &&
        Date.now() - openedAt >= 120 &&
        dropdown.getAttribute?.("aria-expanded") !== "true"
      ) {
        retriedInnerTrigger = true;
        const innerTrigger = dropdown.querySelector?.('.MocG8c[aria-selected="true"], .ry3kXd, .vRMGwf');
        if (innerTrigger) dom.triggerMouseInteraction(innerTrigger);
      }
      await dom.sleep(DROPDOWN_POLL_MS);
    }

    if (options.length === 0) {
      closeDropdownSafely(dropdown);
      return { status: "failed", reason: "Dropdown options did not appear" };
    }

    const candidates = options.map((el) => ({ element: el, text: getOptionLabel(el) }));
    const match = matcher.matchOption(candidates, value, fieldKey);
    if (!match.matched) {
      closeDropdownSafely(dropdown);
      return {
        status: "failed",
        reason: match.ambiguous ? "Multiple matching dropdown options" : "No matching dropdown option"
      };
    }

    dom.triggerMouseInteraction(match.element);
    let selected = await waitForDropdownSelection(dropdown, Math.floor(DROPDOWN_VERIFY_TIMEOUT_MS / 2));

    if (!selected) {
      const innerLabel = match.element.querySelector?.(".vRMGwf, span");
      if (innerLabel && innerLabel !== match.element) {
        dom.triggerMouseInteraction(innerLabel);
      } else {
        dom.triggerMouseInteraction(match.element);
      }
      selected = await waitForDropdownSelection(dropdown, Math.ceil(DROPDOWN_VERIFY_TIMEOUT_MS / 2));
    }

    if (dropdown.getAttribute?.("aria-expanded") === "true") {
      closeDropdownSafely(dropdown);
    }

    if (!selected) {
      return { status: "failed", reason: "Dropdown selection could not be verified" };
    }
    return { status: "filled" };
  }

  function isCheckboxChecked(box) {
    if (!box) return false;
    if (box.getAttribute?.("role") === "checkbox") {
      return box.getAttribute?.("aria-checked") === "true";
    }
    return Boolean(box.checked || box.getAttribute?.("aria-checked") === "true");
  }

  function parseEmailRecordingLabel(text) {
    const cleaned = matcher.cleanQuestionLabel(text);
    if (!cleaned) return null;
    const match = cleaned.match(
      /\brecord\s+([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\s+as\s+the\s+email\s+to\s+be\s+included\s+with\s+(?:my|your)\s+response\b/i
    );
    return match ? match[1].trim().toLowerCase() : null;
  }

  function getCheckboxLabelText(checkbox) {
    if (!checkbox) return "";
    const parts = [];
    const selfText = dom.getNodeText(checkbox);
    if (selfText) parts.push(selfText);

    const ariaLabel = matcher.cleanQuestionLabel(checkbox.getAttribute?.("aria-label") || "");
    if (ariaLabel) parts.push(ariaLabel);

    const labelledBy = checkbox.getAttribute?.("aria-labelledby");
    if (labelledBy && typeof document !== "undefined") {
      const refText = labelledBy
        .split(/\s+/)
        .map((id) => dom.getNodeText(document.getElementById(id)))
        .filter(Boolean)
        .join(" ");
      if (refText) parts.push(refText);
    }

    const enclosingLabel = checkbox.closest?.("label");
    if (enclosingLabel) {
      const lblText = dom.getNodeText(enclosingLabel);
      if (lblText) parts.push(lblText);
    }

    const rowWrapper = checkbox.closest?.(
      '.docssharedWizToggleLabeledContainer, .geS5n, .mGzJpd, .N0gd6, [role="listitem"]'
    );
    if (rowWrapper) {
      const boxesInWrapper = [...(rowWrapper.querySelectorAll?.('[role="checkbox"], input[type="checkbox"]') || [])];
      if (boxesInWrapper.length <= 1) {
        const wrapperText = dom.getNodeText(rowWrapper);
        if (wrapperText) parts.push(wrapperText);
      }
    }

    return parts.join(" ");
  }

  function handleEmailRecordingCheckboxes(profile, collector) {
    const handledCheckboxes = new Set();
    if (typeof document === "undefined") return handledCheckboxes;

    const allCheckboxes = [
      ...document.querySelectorAll('[role="checkbox"], input[type="checkbox"]')
    ].filter(dom.isElementVisible);

    const savedEmail = String(profile?.email ?? "").trim().toLowerCase();

    for (const cb of allCheckboxes) {
      const labelText = getCheckboxLabelText(cb);
      const displayedEmail = parseEmailRecordingLabel(labelText);
      if (!displayedEmail) continue;

      handledCheckboxes.add(cb);
      collector.summary.totalQuestions++;

      if (dom.isControlDisabled(cb)) {
        results.recordOutcome(collector, "Email recording confirmation", "emailRecording", {
          status: "failed",
          reason: "Checkbox is disabled"
        });
        continue;
      }

      if (isCheckboxChecked(cb)) {
        results.recordOutcome(collector, "Email recording confirmation", "emailRecording", {
          status: "skipped_filled"
        });
        continue;
      }

      if (!savedEmail) {
        collector.summary.missingProfileValue++;
        collector.details.missingProfileValue.push({
          question: "Email recording confirmation",
          field: "email"
        });
        continue;
      }

      if (displayedEmail !== savedEmail) {
        results.recordOutcome(collector, "Email recording confirmation", "emailRecording", {
          status: "failed",
          reason: "Displayed email does not match saved profile"
        });
        continue;
      }

      dom.triggerMouseInteraction(cb);
      if (isCheckboxChecked(cb)) {
        results.recordOutcome(collector, "Email recording confirmation", "emailRecording", {
          status: "filled"
        });
      } else {
        results.recordOutcome(collector, "Email recording confirmation", "emailRecording", {
          status: "failed",
          reason: "Checkbox selection could not be verified"
        });
      }
    }

    return handledCheckboxes;
  }

  function hasInteractiveControl(container, excludedSet = null) {
    return dom.hasVisibleControl(
      container,
      '[role="listbox"], select, [role="radio"], input[type="radio"], [role="checkbox"], input[type="checkbox"], textarea, input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
      excludedSet
    );
  }

  function findQuestionContainers(excludedCheckboxes = null) {
    if (typeof document === "undefined") return [];

    const listItems = [...document.querySelectorAll('[role="listitem"]')].filter((node) => {
      if (!dom.isElementVisible(node)) return false;
      const nestedParent = node.parentElement?.closest?.('[role="listitem"]');
      return !nestedParent;
    });

    const extraCandidates = [...document.querySelectorAll(".Qr7Oae, .geS5n, .mGzJpd, .N0gd6")].filter((node) => {
      if (!dom.isElementVisible(node)) return false;
      if (node.closest?.('[role="listitem"]')) return false;
      if (listItems.some((li) => dom.isAncestorOf(node, li))) return false;
      if (node.querySelector?.(".Qr7Oae, .geS5n")) return false;
      return true;
    });

    const combined = [...listItems];
    for (const extra of extraCandidates) {
      if (!combined.some((existing) => existing === extra || dom.isAncestorOf(existing, extra) || dom.isAncestorOf(extra, existing))) {
        combined.push(extra);
      }
    }

    return combined.filter((node) => hasInteractiveControl(node, excludedCheckboxes));
  }

  async function fillQuestionContainer(container, fieldKey, value, excludedCheckboxes = null) {
    if (dom.hasVisibleControl(container, '[role="listbox"]')) {
      const listbox = [...container.querySelectorAll('[role="listbox"]')].find(dom.isElementVisible);
      return fillAriaDropdown(listbox, value, fieldKey);
    }

    if (dom.hasVisibleControl(container, "select")) {
      const select = [...container.querySelectorAll("select")].find(dom.isElementVisible);
      return dom.fillNativeSelect(select, value, fieldKey);
    }

    if (dom.hasVisibleControl(container, '[role="radio"], input[type="radio"]')) {
      return fillRadioControl(container, value, fieldKey);
    }

    if (dom.hasVisibleControl(container, '[role="checkbox"], input[type="checkbox"]', excludedCheckboxes)) {
      return fillCheckboxControl(container, value, fieldKey);
    }

    const textInput = [...container.querySelectorAll(
      'textarea, input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]):not([type="reset"])'
    )].find(dom.isElementVisible);
    return dom.fillTextControl(textInput, value);
  }

  async function runAutofill(profile = {}) {
    const collector = results.createResultCollector();
    const handledCheckboxes = handleEmailRecordingCheckboxes(profile, collector);
    const containers = findQuestionContainers(handledCheckboxes);
    collector.summary.totalQuestions += containers.length;

    for (const container of containers) {
      const { title } = extractQuestionInfo(container);
      const label = title || "Untitled question";
      const match = matcher.matchProfileField(title, profile);

      if (match.status === "unmatched") {
        collector.summary.unmatched++;
        collector.details.unmatched.push(label);
        continue;
      }

      if (match.status === "ambiguous") {
        collector.summary.ambiguous++;
        collector.details.ambiguous.push(label);
        continue;
      }

      if (match.status === "missing_profile_value") {
        collector.summary.missingProfileValue++;
        collector.details.missingProfileValue.push({ question: label, field: match.field });
        continue;
      }

      const outcome = await fillQuestionContainer(container, match.field, match.value, handledCheckboxes);
      results.recordOutcome(collector, label, match.field, outcome);
    }

    return collector;
  }

  if (
    typeof chrome !== "undefined" &&
    chrome.runtime?.onMessage &&
    isGoogleFormsPage() &&
    !globalThis.__smartFormGoogleListenerRegistered
  ) {
    globalThis.__smartFormGoogleListenerRegistered = true;
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request?.type !== "SMARTFORM_AUTOFILL") return;
      if (!isGoogleFormsPage()) return;
      runAutofill(request.profile || {})
        .then((result) => sendResponse(results.formatAutofillResponse(result, "google_forms")))
        .catch(() => {
          sendResponse({
            platform: "google_forms",
            message: "An error occurred while reading this form. Please refresh and try again.",
            summary: null
          });
        });
      return true;
    });
  }

  const api = {
    extractQuestionInfo,
    getOptionLabel,
    parseEmailRecordingLabel,
    getDropdownSelectedValue,
    handleEmailRecordingCheckboxes,
    fillRadioControl,
    fillCheckboxControl,
    fillAriaDropdown,
    runAutofill
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

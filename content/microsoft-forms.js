(() => {
  const shared = (typeof globalThis !== "undefined" && globalThis.SmartFormShared) || {};
  const profileUtil = shared.profile || (typeof require === "function" ? require("./shared/profile") : null);
  const matcher = shared.matcher || (typeof require === "function" ? require("./shared/matcher") : null);
  const dom = shared.dom || (typeof require === "function" ? require("./shared/dom-utils") : null);
  const results = shared.results || (typeof require === "function" ? require("./shared/results") : null);

  const DROPDOWN_POLL_MS = 40;
  const DROPDOWN_TIMEOUT_MS = 700;
  const DROPDOWN_VERIFY_TIMEOUT_MS = 320;

  function isMicrosoftFormsPage() {
    if (typeof location === "undefined") return true;
    return profileUtil.MICROSOFT_FORMS_HOST_RE.test(location.hostname);
  }

  function isInsideOptionWidget(node) {
    if (!node || typeof node.closest !== "function") return false;
    return Boolean(
      node.closest(
        '[role="radio"], [role="checkbox"], [role="option"], [role="listbox"], [role="radiogroup"], [data-automation-id="choiceItem"], [data-automation-id="radioChoiceField"]'
      )
    );
  }

  function getTitleNodeCleanText(titleNode) {
    if (!titleNode) return "";
    if (typeof titleNode.cloneNode === "function") {
      const clone = titleNode.cloneNode(true);
      if (clone.querySelectorAll) {
        for (const extra of clone.querySelectorAll('[data-automation-id="questionSubtitle"], [aria-label*="Required"], .required-star')) {
          extra.remove?.();
        }
      }
      const text = dom.getNodeText(clone);
      if (text) return text;
    }
    return dom.getNodeText(titleNode);
  }

  function extractQuestionInfo(container) {
    if (!container) return { title: "", description: "" };

    const subtitleNode = container.querySelector?.('[data-automation-id="questionSubtitle"]');
    const description = dom.getNodeText(subtitleNode);

    const priorityGetters = [
      () => getTitleNodeCleanText(container.querySelector?.('[data-automation-id="questionTitle"]')),
      () => getTitleNodeCleanText(container.querySelector?.('[role="heading"]')),
      () => {
        const labelledSource = container.querySelector?.('[role="radiogroup"], [role="listbox"], [role="combobox"], [aria-haspopup="listbox"], input, textarea, select') || container;
        const labelledBy = labelledSource?.getAttribute?.("aria-labelledby") || container.getAttribute?.("aria-labelledby");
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
          container.querySelector?.('[role="radiogroup"], [role="listbox"], [role="combobox"], [aria-haspopup="listbox"], input, textarea, select')?.getAttribute?.("aria-label")
        ];
        for (const candidate of candidates) {
          const cleaned = matcher.cleanQuestionLabel(candidate);
          if (cleaned && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(cleaned))) {
            return cleaned;
          }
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

  function getChoiceOptionText(optionNode) {
    if (!optionNode) return "";
    const choiceLabel = optionNode.querySelector?.('[data-automation-id="choiceLabel"]');
    if (choiceLabel) {
      const text = dom.getNodeText(choiceLabel);
      if (text) return text;
    }

    const wrapper = optionNode.closest?.('label, [data-automation-id="choiceItem"], [data-automation-id="radioChoiceField"]');
    if (wrapper) {
      const siblingInputs = wrapper.querySelectorAll?.('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]') || [];
      if (siblingInputs.length <= 1) {
        const wrapperLabel = wrapper.querySelector?.('[data-automation-id="choiceLabel"]') || wrapper;
        const text = dom.getNodeText(wrapperLabel);
        if (text) return text;
      }
    }

    const spanText = dom.getNodeText(optionNode.querySelector?.("span"));
    if (spanText) return spanText;

    const text = dom.getNodeText(optionNode);
    if (text) return text;

    return matcher.cleanQuestionLabel(
      optionNode.getAttribute?.("aria-label") ||
      optionNode.getAttribute?.("data-value") ||
      optionNode.value ||
      ""
    );
  }

  function isChoiceChecked(node, isAria) {
    if (!node) return false;
    if (isAria) return node.getAttribute?.("aria-checked") === "true";
    return Boolean(node.checked || node.getAttribute?.("aria-checked") === "true");
  }

  function clickAndVerifyChoice(node, isAria, desiredState = true) {
    dom.triggerMouseInteraction(node);
    if (isChoiceChecked(node, isAria) === desiredState) return true;

    const wrapper = node.closest?.('label, [data-automation-id="choiceItem"], [data-automation-id="radioChoiceField"]');
    if (wrapper && wrapper !== node) {
      dom.triggerMouseInteraction(wrapper);
      if (isChoiceChecked(node, isAria) === desiredState) return true;
    }
    return false;
  }

  function fillRadioControl(container, value, fieldKey) {
    const ariaRadios = [...(container.querySelectorAll?.('[role="radio"]') || [])].filter(dom.isElementVisible);
    const nativeRadios = ariaRadios.length === 0
      ? [...(container.querySelectorAll?.('input[type="radio"]') || [])].filter(dom.isElementVisible)
      : [];

    const isAria = ariaRadios.length > 0;
    const radios = isAria ? ariaRadios : nativeRadios;
    if (radios.length === 0) {
      return { status: "failed", reason: "No radio options found" };
    }

    if (radios.some((opt) => isChoiceChecked(opt, isAria))) {
      return { status: "skipped_filled" };
    }

    const enabledRadios = radios.filter((opt) => !dom.isControlDisabled(opt));
    const candidates = enabledRadios.map((el) => ({
      element: el,
      text: getChoiceOptionText(el)
    }));

    const match = matcher.matchOption(candidates, value, fieldKey);
    if (!match.matched) {
      return {
        status: "failed",
        reason: match.ambiguous ? "Multiple matching radio options" : "No matching radio option"
      };
    }

    if (!clickAndVerifyChoice(match.element, isAria, true)) {
      return { status: "failed", reason: "Radio selection could not be verified" };
    }
    return { status: "filled" };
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

    if (boxes.some((box) => isChoiceChecked(box, isAria))) {
      return { status: "skipped_filled" };
    }

    const enabledBoxes = boxes.filter((box) => !dom.isControlDisabled(box));
    const candidates = enabledBoxes.map((el) => ({
      element: el,
      text: getChoiceOptionText(el)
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

    let verifiedCount = 0;
    for (const el of targetsToClick) {
      if (clickAndVerifyChoice(el, isAria, true)) {
        verifiedCount++;
      }
    }

    if (verifiedCount === 0) {
      return { status: "failed", reason: "Checkbox selection could not be verified" };
    }
    return { status: "filled" };
  }

  function getDropdownOptionLabel(opt) {
    if (!opt) return "";
    const text = dom.getNodeText(opt.querySelector?.("span") || opt);
    if (text) return text;
    return matcher.cleanQuestionLabel(opt.getAttribute?.("aria-label") || opt.getAttribute?.("data-value") || "");
  }

  function getDropdownSelectedValue(trigger) {
    if (!trigger) return "";

    const selectedOpt = trigger.querySelector?.('[role="option"][aria-selected="true"]');
    if (selectedOpt) {
      const optText = getDropdownOptionLabel(selectedOpt);
      if (optText && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(optText))) {
        return optText;
      }
    }

    const directValue = matcher.cleanQuestionLabel(trigger.value || trigger.getAttribute?.("data-value") || "");
    if (directValue && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(directValue))) {
      return directValue;
    }

    const displayNode = trigger.querySelector?.('[data-automation-id="dropdownLabel"], .Select-value-label, span') || trigger;
    const displayText = dom.getNodeText(displayNode);
    if (displayText && !matcher.PLACEHOLDER_LABELS.has(matcher.normalizeText(displayText))) {
      return displayText;
    }

    return "";
  }

  function dedupeValidOptions(nodes) {
    const seen = new Set();
    const result = [];
    for (const opt of nodes) {
      if (!opt || seen.has(opt)) continue;
      seen.add(opt);
      if (!dom.isElementVisible(opt) || dom.isControlDisabled(opt)) continue;
      const norm = matcher.normalizeText(getDropdownOptionLabel(opt));
      if (!norm || matcher.PLACEHOLDER_LABELS.has(norm)) continue;
      result.push(opt);
    }
    return result;
  }

  function collectDropdownOptions(trigger) {
    if (typeof document === "undefined") return [];

    const controlledId = trigger.getAttribute?.("aria-controls") || trigger.getAttribute?.("aria-owns");
    if (controlledId) {
      const controlled = document.getElementById(controlledId);
      if (controlled) {
        const controlledOpts = dedupeValidOptions([...controlled.querySelectorAll('[role="option"]')]);
        if (controlledOpts.length > 0) return controlledOpts;
      }
    }

    const ownerQuestion = trigger.closest?.('[data-automation-id="questionItem"], [role="listitem"]');
    const visibleListboxes = [...document.querySelectorAll('[role="listbox"]')].filter((lb) => {
      if (!dom.isElementVisible(lb)) return false;
      const lbQuestion = lb.closest?.('[data-automation-id="questionItem"], [role="listitem"]');
      return !lbQuestion || !ownerQuestion || lbQuestion === ownerQuestion;
    });

    for (const lb of visibleListboxes) {
      const lbOpts = dedupeValidOptions([...lb.querySelectorAll('[role="option"]')]);
      if (lbOpts.length > 0) return lbOpts;
    }

    return dedupeValidOptions(
      [...document.querySelectorAll('[role="option"]')].filter((opt) => {
        const optQuestion = opt.closest?.('[data-automation-id="questionItem"], [role="listitem"]');
        return !optQuestion || !ownerQuestion || optQuestion === ownerQuestion;
      })
    );
  }

  function closeDropdownSafely(trigger) {
    dom.closeMenuViaEscape(trigger);
    if (trigger.getAttribute?.("aria-expanded") === "true") {
      dom.triggerMouseInteraction(trigger);
    }
  }

  async function waitForDropdownSelection(trigger, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() <= deadline) {
      const selected = getDropdownSelectedValue(trigger);
      if (selected && trigger.getAttribute?.("aria-expanded") !== "true") {
        return selected;
      }
      await dom.sleep(30);
    }
    return getDropdownSelectedValue(trigger);
  }

  async function fillMicrosoftDropdown(trigger, value, fieldKey) {
    if (!dom.isElementVisible(trigger) || dom.isControlDisabled(trigger)) {
      return { status: "failed", reason: "Dropdown is hidden or disabled" };
    }

    if (getDropdownSelectedValue(trigger)) {
      return { status: "skipped_filled" };
    }

    dom.triggerMouseInteraction(trigger);

    let options = [];
    const deadline = Date.now() + DROPDOWN_TIMEOUT_MS;
    while (Date.now() <= deadline) {
      options = collectDropdownOptions(trigger);
      if (options.length > 0) break;
      await dom.sleep(DROPDOWN_POLL_MS);
    }

    if (options.length === 0) {
      closeDropdownSafely(trigger);
      return { status: "failed", reason: "Dropdown options did not appear" };
    }

    const candidates = options.map((el) => ({ element: el, text: getDropdownOptionLabel(el) }));
    const match = matcher.matchOption(candidates, value, fieldKey);
    if (!match.matched) {
      closeDropdownSafely(trigger);
      return {
        status: "failed",
        reason: match.ambiguous ? "Multiple matching dropdown options" : "No matching dropdown option"
      };
    }

    dom.triggerMouseInteraction(match.element);
    let selected = await waitForDropdownSelection(trigger, Math.floor(DROPDOWN_VERIFY_TIMEOUT_MS / 2));

    if (!selected) {
      const innerSpan = match.element.querySelector?.("span");
      if (innerSpan && innerSpan !== match.element) {
        dom.triggerMouseInteraction(innerSpan);
      } else {
        dom.triggerMouseInteraction(match.element);
      }
      selected = await waitForDropdownSelection(trigger, Math.ceil(DROPDOWN_VERIFY_TIMEOUT_MS / 2));
    }

    if (trigger.getAttribute?.("aria-expanded") === "true") {
      closeDropdownSafely(trigger);
    }

    if (!selected) {
      return { status: "failed", reason: "Dropdown selection could not be verified" };
    }
    return { status: "filled" };
  }

  function hasInteractiveControl(container) {
    return dom.hasVisibleControl(
      container,
      'select, [data-automation-id="dropdownElement"], [aria-haspopup="listbox"], [role="combobox"], [role="listbox"], [role="radio"], input[type="radio"], [role="checkbox"], input[type="checkbox"], textarea, input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])'
    );
  }

  function findQuestionContainers() {
    if (typeof document === "undefined") return [];
    let raw = [...document.querySelectorAll('[data-automation-id="questionItem"]')];
    if (raw.length === 0) {
      raw = [...document.querySelectorAll('[role="listitem"], .office-form-question')];
    }

    return raw.filter((node) => {
      if (!dom.isElementVisible(node)) return false;
      if (!hasInteractiveControl(node)) return false;
      return !raw.some((other) => other !== node && dom.isAncestorOf(other, node));
    });
  }

  async function fillQuestionContainer(container, fieldKey, value) {
    if (dom.hasVisibleControl(container, "select")) {
      const select = [...container.querySelectorAll("select")].find(dom.isElementVisible);
      return dom.fillNativeSelect(select, value, fieldKey);
    }

    const dropdownSelector = '[data-automation-id="dropdownElement"], [aria-haspopup="listbox"], [role="combobox"], [role="listbox"]';
    if (dom.hasVisibleControl(container, dropdownSelector)) {
      const trigger = [...container.querySelectorAll(dropdownSelector)].find(dom.isElementVisible);
      return fillMicrosoftDropdown(trigger, value, fieldKey);
    }

    if (dom.hasVisibleControl(container, '[role="radio"], input[type="radio"]')) {
      return fillRadioControl(container, value, fieldKey);
    }

    if (dom.hasVisibleControl(container, '[role="checkbox"], input[type="checkbox"]')) {
      return fillCheckboxControl(container, value, fieldKey);
    }

    const textInput = [...container.querySelectorAll(
      'textarea[data-automation-id="textInput"], input[data-automation-id="textInput"], textarea, input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]):not([type="reset"])'
    )].find(dom.isElementVisible);
    return dom.fillTextControl(textInput, value);
  }

  async function runAutofill(profile = {}) {
    const collector = results.createResultCollector();
    const containers = findQuestionContainers();
    collector.summary.totalQuestions = containers.length;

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

      const outcome = await fillQuestionContainer(container, match.field, match.value);
      results.recordOutcome(collector, label, match.field, outcome);
    }

    return collector;
  }

  if (
    typeof chrome !== "undefined" &&
    chrome.runtime?.onMessage &&
    isMicrosoftFormsPage() &&
    !globalThis.__smartFormMicrosoftListenerRegistered
  ) {
    globalThis.__smartFormMicrosoftListenerRegistered = true;
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request?.type !== "SMARTFORM_AUTOFILL") return;
      if (!isMicrosoftFormsPage()) return;
      runAutofill(request.profile || {})
        .then((result) => sendResponse(results.formatAutofillResponse(result, "microsoft_forms")))
        .catch(() => {
          sendResponse({
            platform: "microsoft_forms",
            message: "An error occurred while reading this form. Please refresh and try again.",
            summary: null
          });
        });
      return true;
    });
  }

  const api = {
    isMicrosoftFormsPage,
    extractQuestionInfo,
    getDropdownSelectedValue,
    fillRadioControl,
    fillCheckboxControl,
    fillMicrosoftDropdown,
    findQuestionContainers,
    runAutofill
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

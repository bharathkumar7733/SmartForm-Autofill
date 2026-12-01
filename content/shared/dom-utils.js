(() => {
  const matcher = (typeof globalThis !== "undefined" && globalThis.SmartFormShared?.matcher) ||
    (typeof require === "function" ? require("./matcher") : null);

  function getNodeText(node) {
    if (!node) return "";
    return matcher.cleanQuestionLabel(node.innerText ?? node.textContent ?? "");
  }

  function isElementVisible(element) {
    if (!element) return false;
    if (element.hidden) return false;
    if (typeof element.closest === "function") {
      if (element.closest('[hidden], [aria-hidden="true"]')) return false;
    }
    if (element.style?.display === "none" || element.style?.visibility === "hidden" || element.style?.opacity === "0") {
      return false;
    }
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      let current = element;
      while (current && current.nodeType === 1) {
        const style = window.getComputedStyle(current);
        if (style && (style.display === "none" || style.visibility === "hidden" || style.opacity === "0")) {
          return false;
        }
        current = current.parentElement;
      }
      if (
        typeof document !== "undefined" &&
        document.body &&
        document.body.offsetWidth > 0 &&
        typeof element.getClientRects === "function"
      ) {
        const style = window.getComputedStyle(element);
        if (style?.position !== "fixed" && element.getClientRects().length === 0) {
          return false;
        }
        if (typeof element.getBoundingClientRect === "function") {
          const rect = element.getBoundingClientRect();
          if (rect && (rect.width <= 0 || rect.height <= 0)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  function isControlDisabled(element) {
    if (!element) return true;
    return Boolean(
      element.disabled ||
      element.readOnly ||
      element.getAttribute?.("aria-disabled") === "true"
    );
  }

  function triggerMouseInteraction(element) {
    if (!element) return;
    const view = typeof window !== "undefined" ? window : undefined;
    const MouseCtor = typeof MouseEvent !== "undefined" ? MouseEvent : (typeof Event !== "undefined" ? Event : null);
    if (MouseCtor && typeof element.dispatchEvent === "function") {
      for (const type of ["mousedown", "mouseup"]) {
        element.dispatchEvent(new MouseCtor(type, { bubbles: true, cancelable: true, view }));
      }
    }
    if (typeof element.click === "function") {
      element.click();
    } else if (MouseCtor && typeof element.dispatchEvent === "function") {
      element.dispatchEvent(new MouseCtor("click", { bubbles: true, cancelable: true, view }));
    }
  }

  function setNativeValue(element, value) {
    const isTextarea = element.tagName === "TEXTAREA" ||
      (typeof HTMLTextAreaElement !== "undefined" && element instanceof HTMLTextAreaElement);
    const prototype = isTextarea && typeof HTMLTextAreaElement !== "undefined"
      ? HTMLTextAreaElement.prototype
      : typeof HTMLInputElement !== "undefined"
        ? HTMLInputElement.prototype
        : null;

    const setter = prototype ? Object.getOwnPropertyDescriptor(prototype, "value")?.set : null;
    try {
      element.focus?.({ preventScroll: true });
    } catch (_) {
      element.focus?.();
    }

    const prevValue = element.value ?? "";
    if (setter) setter.call(element, value);
    else element.value = value;

    // Ensure React controlled inputs detect value updates via _valueTracker.
    if (element._valueTracker && typeof element._valueTracker.setValue === "function") {
      element._valueTracker.setValue(prevValue === value ? "" : prevValue);
    }

    if (typeof element.dispatchEvent === "function") {
      let inputEvent = null;
      if (typeof InputEvent !== "undefined") {
        try {
          inputEvent = new InputEvent("input", {
            bubbles: true,
            cancelable: true,
            inputType: "insertText",
            data: String(value)
          });
        } catch (_) {
          inputEvent = null;
        }
      }
      const EventCtor = typeof Event !== "undefined" ? Event : null;
      if (!inputEvent && EventCtor) {
        inputEvent = new EventCtor("input", { bubbles: true });
      }
      if (inputEvent) element.dispatchEvent(inputEvent);
      if (EventCtor) {
        element.dispatchEvent(new EventCtor("change", { bubbles: true }));
        element.dispatchEvent(new EventCtor("blur", { bubbles: true }));
      }
    }
  }

  function fillTextControl(input, value) {
    if (!input || !isElementVisible(input) || isControlDisabled(input)) {
      return { status: "failed", reason: "Field is hidden or disabled" };
    }

    const inputType = String(input.type || "text").toLowerCase();
    const unsupportedTypes = new Set([
      "date",
      "datetime-local",
      "time",
      "month",
      "week",
      "file",
      "color",
      "range",
      "hidden",
      "radio",
      "checkbox",
      "button",
      "submit",
      "reset"
    ]);
    if (unsupportedTypes.has(inputType)) {
      return { status: "failed", reason: "Unsupported input type" };
    }

    if (String(input.value ?? "").trim().length > 0) {
      return { status: "skipped_filled" };
    }

    if (inputType === "number" && Number.isNaN(Number(value))) {
      return { status: "failed", reason: "Profile value is not numeric" };
    }

    setNativeValue(input, value);
    return { status: "filled" };
  }

  function fillNativeSelect(select, value, fieldKey) {
    if (!isElementVisible(select) || isControlDisabled(select)) {
      return { status: "failed", reason: "Dropdown is hidden or disabled" };
    }
    const selectedOpt = select.options?.[select.selectedIndex];
    const selectedNorm = matcher.normalizeText(selectedOpt?.textContent || select.value);
    if (select.value && !matcher.PLACEHOLDER_LABELS.has(selectedNorm)) {
      return { status: "skipped_filled" };
    }

    const candidates = [...(select.options || [])]
      .filter((opt) => !opt.disabled)
      .map((opt) => ({ element: opt, text: opt.textContent || opt.value || "" }));

    const match = matcher.matchOption(candidates, value, fieldKey);
    if (!match.matched) {
      return {
        status: "failed",
        reason: match.ambiguous ? "Multiple matching dropdown options" : "No matching dropdown option"
      };
    }

    select.value = match.element.value;
    if (typeof Event !== "undefined") {
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return { status: "filled" };
  }

  function closeMenuViaEscape(target) {
    if (typeof document === "undefined" || typeof KeyboardEvent === "undefined") return;
    const escEvent = new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true
    });
    (document.activeElement || target)?.dispatchEvent?.(escEvent);
    document.dispatchEvent(escEvent);
  }

  function isAncestorOf(ancestor, node) {
    let cur = node?.parentElement || null;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function hasVisibleControl(container, selector, excludedSet = null) {
    if (!container?.querySelectorAll) return false;
    return [...container.querySelectorAll(selector)].some(
      (node) => isElementVisible(node) && !(excludedSet && excludedSet.has(node))
    );
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  const api = {
    getNodeText,
    isElementVisible,
    isControlDisabled,
    triggerMouseInteraction,
    setNativeValue,
    fillTextControl,
    fillNativeSelect,
    closeMenuViaEscape,
    isAncestorOf,
    hasVisibleControl,
    sleep
  };

  if (typeof globalThis !== "undefined") {
    globalThis.SmartFormShared = globalThis.SmartFormShared || {};
    globalThis.SmartFormShared.dom = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

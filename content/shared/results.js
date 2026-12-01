(() => {
  function createResultCollector() {
    const summary = {
      totalQuestions: 0,
      filled: 0,
      skippedAlreadyFilled: 0,
      ambiguous: 0,
      missingProfileValue: 0,
      unmatched: 0,
      failed: 0
    };
    const details = {
      filled: [],
      skippedAlreadyFilled: [],
      ambiguous: [],
      missingProfileValue: [],
      unmatched: [],
      failed: []
    };
    return { summary, details };
  }

  function recordOutcome(collector, label, field, outcome) {
    const { summary, details } = collector;
    if (outcome.status === "filled") {
      summary.filled++;
      details.filled.push({ question: label, field });
    } else if (outcome.status === "skipped_filled") {
      summary.skippedAlreadyFilled++;
      details.skippedAlreadyFilled.push({ question: label, field });
    } else {
      summary.failed++;
      details.failed.push({
        question: label,
        field,
        reason: outcome.reason || "Could not fill"
      });
    }
  }

  function formatAutofillResponse(result, platform = "unknown") {
    const { summary, details } = result;
    if (summary.totalQuestions === 0) {
      return {
        platform,
        message: "No fillable questions detected on this page yet.",
        summary,
        details
      };
    }

    const parts = [];
    if (summary.filled > 0) {
      parts.push(`Filled ${summary.filled} question${summary.filled === 1 ? "" : "s"}`);
    }
    if (summary.skippedAlreadyFilled > 0) {
      parts.push(`${summary.skippedAlreadyFilled} already filled`);
    }
    const attentionCount = summary.failed + summary.ambiguous + summary.missingProfileValue;
    if (attentionCount > 0) {
      parts.push(`${attentionCount} need${attentionCount === 1 ? "s" : ""} review`);
    }

    let message;
    if (summary.filled > 0) {
      message = `${parts.join(" · ")}. Review before submitting.`;
    } else if (summary.skippedAlreadyFilled > 0) {
      message = `${parts.join(" · ")}. No empty fields were overwritten.`;
    } else if (attentionCount > 0) {
      message = `Matched ${attentionCount} question${attentionCount === 1 ? "" : "s"} that need manual attention.`;
    } else {
      message = "No matching profile questions were found on this page.";
    }

    return { platform, message, summary, details };
  }

  const api = {
    createResultCollector,
    recordOutcome,
    formatAutofillResponse
  };

  if (typeof globalThis !== "undefined") {
    globalThis.SmartFormShared = globalThis.SmartFormShared || {};
    globalThis.SmartFormShared.results = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

(() => {
  const MIN_MATCH_SCORE = 35;
  const AMBIGUITY_MARGIN = 20;
  const DROPDOWN_POLL_MS = 40;
  const DROPDOWN_TIMEOUT_MS = 700;
  const DROPDOWN_VERIFY_TIMEOUT_MS = 320;

  const PLACEHOLDER_LABELS = new Set([
    "",
    "choose",
    "select",
    "select an option",
    "please select",
    "your answer",
    "none"
  ]);

  const PROFILE_FIELDS = {
    fullName: {
      strong: [
        "full name",
        "candidate name",
        "student name",
        "applicant name",
        "participant name",
        "learner name",
        "your name",
        "your full name",
        "enter your name",
        "enter full name",
        "first and last name",
        "name of student",
        "name of the student",
        "name of candidate",
        "name of the candidate",
        "name of applicant",
        "name of the applicant",
        "name of participant",
        "name of the participant",
        "name as per"
      ],
      medium: ["student full name", "candidate full name"],
      weak: ["name"],
      weakAvoid: [
        "first name",
        "last name",
        "middle name",
        "surname",
        "given name",
        "family name",
        "college",
        "school",
        "institute",
        "institution",
        "university",
        "organization",
        "organisation",
        "company",
        "firm",
        "employer",
        "department",
        "branch",
        "course",
        "program",
        "programme",
        "degree",
        "subject",
        "event",
        "hackathon",
        "workshop",
        "exam",
        "city",
        "state",
        "district",
        "location",
        "hometown",
        "place",
        "stream",
        "major",
        "discipline",
        "specialization",
        "specialisation",
        "hostel",
        "bank",
        "account",
        "file",
        "document",
        "domain",
        "user",
        "nick"
      ],
      hardAvoid: [
        "father",
        "mother",
        "parent",
        "guardian",
        "spouse",
        "husband",
        "wife",
        "emergency",
        "mentor",
        "guide",
        "faculty",
        "teacher",
        "professor",
        "coordinator",
        "hod",
        "principal",
        "alternate",
        "alternative",
        "secondary",
        "reference",
        "referee",
        "nominee",
        "friend",
        "sibling",
        "brother",
        "sister",
        "team",
        "project",
        "company",
        "employer",
        "startup",
        "club",
        "username",
        "user name",
        "nickname",
        "pet name",
        "college name",
        "institution name",
        "institute name",
        "university name",
        "school name",
        "organization name",
        "organisation name",
        "event name",
        "hackathon name",
        "workshop name",
        "course name",
        "branch name",
        "department name",
        "city name",
        "state name",
        "hostel name"
      ]
    },
    rollNumber: {
      strong: [
        "roll number",
        "roll no",
        "university roll number",
        "university roll no",
        "college roll number",
        "college roll no",
        "student roll number",
        "registration number",
        "registration no",
        "university registration number",
        "college registration number",
        "registration id",
        "reg id",
        "reg number",
        "reg no",
        "register number",
        "register no",
        "enrollment number",
        "enrollment no",
        "enrolment number",
        "enrolment no",
        "enrollment id",
        "enrolment id",
        "student id",
        "university id",
        "college id",
        "hall ticket number",
        "hall ticket no",
        "hall ticket id",
        "hall ticket",
        "admit card number",
        "usn",
        "prn",
        "htno",
        "ht no"
      ],
      medium: ["id number", "student roll", "roll id"],
      weak: [],
      weakAvoid: [],
      hardAvoid: [
        "father",
        "mother",
        "parent",
        "guardian",
        "aadhar",
        "aadhaar",
        "pan",
        "passport",
        "bank",
        "account",
        "ifsc",
        "gst",
        "transaction",
        "payment",
        "utr",
        "upi",
        "receipt",
        "invoice",
        "order",
        "reference",
        "referral",
        "team",
        "serial",
        "otp",
        "license",
        "licence",
        "voter",
        "ration",
        "pin",
        "postal",
        "zip",
        "mobile",
        "phone",
        "contact",
        "whatsapp",
        "email",
        "mail",
        "gmail",
        "employee",
        "staff",
        "faculty"
      ]
    },
    college: {
      strong: [
        "college name",
        "name of college",
        "name of the college",
        "current college",
        "present college",
        "college institution",
        "college or institution",
        "institution name",
        "name of institution",
        "name of the institution",
        "current institution",
        "present institution",
        "educational institution",
        "institute name",
        "name of institute",
        "name of the institute",
        "university name",
        "name of university",
        "name of the university",
        "college university",
        "college or university",
        "school or college",
        "school college",
        "name of school college",
        "affiliating university"
      ],
      medium: ["college", "institution", "institute", "university"],
      weak: [],
      weakAvoid: [],
      hardAvoid: [
        "roll",
        "registration",
        "enrollment",
        "enrolment",
        "hall ticket",
        "student id",
        "college id",
        "university id",
        "email",
        "mail",
        "gmail",
        "mobile",
        "phone",
        "contact",
        "address",
        "location",
        "city",
        "state",
        "district",
        "pin",
        "postal",
        "zip",
        "code",
        "website",
        "url",
        "link",
        "portal",
        "fees",
        "fee",
        "type",
        "tier",
        "10th",
        "12th",
        "tenth",
        "twelfth",
        "ssc",
        "hsc",
        "matric",
        "intermediate",
        "high school",
        "previous",
        "former",
        "last"
      ]
    },
    branch: {
      strong: [
        "branch",
        "department",
        "engineering stream",
        "academic stream",
        "course specialization",
        "course specialisation",
        "specialization",
        "specialisation",
        "discipline",
        "field of study",
        "branch department",
        "department branch",
        "branch of study",
        "branch of engineering",
        "course branch",
        "program branch",
        "programme branch",
        "stream branch",
        "your branch",
        "your department"
      ],
      medium: ["stream", "major", "trade"],
      weak: [],
      weakAvoid: [],
      hardAvoid: [
        "bank",
        "ifsc",
        "branch code",
        "branch address",
        "branch location",
        "office",
        "company",
        "sales",
        "police",
        "delivery",
        "preferred",
        "live stream",
        "streaming",
        "income"
      ]
    },
    startYear: {
      strong: [
        "start year",
        "starting year",
        "year of joining",
        "joining year",
        "admission year",
        "year of admission",
        "admitted year",
        "enrollment year",
        "enrolment year",
        "year of enrollment",
        "year of enrolment",
        "batch start",
        "course start year",
        "degree start year",
        "academic start year",
        "commencement year"
      ],
      medium: ["year of entry", "entry year"],
      weak: ["from year"],
      weakAvoid: ["experience", "work", "job", "employment", "internship", "company", "residence", "living", "stay"],
      hardAvoid: [
        "birth",
        "dob",
        "date of birth",
        "10th",
        "12th",
        "tenth",
        "twelfth",
        "ssc",
        "hsc",
        "matric",
        "intermediate",
        "high school",
        "class 10",
        "class 12",
        "passing",
        "graduation",
        "completion",
        "end",
        "passout",
        "pass out",
        "valid",
        "expiry",
        "expire",
        "experience",
        "employment",
        "work",
        "internship"
      ]
    },
    endYear: {
      strong: [
        "end year",
        "ending year",
        "graduation year",
        "year of graduation",
        "expected graduation",
        "expected year of graduation",
        "expected graduation year",
        "passing year",
        "year of passing",
        "passout year",
        "pass out year",
        "year of passout",
        "year of completion",
        "completion year",
        "expected completion",
        "expected year of completion",
        "graduating year",
        "batch end",
        "course end year",
        "degree end year",
        "expected passout",
        "expected pass out"
      ],
      medium: ["year of grad", "grad year"],
      weak: [],
      weakAvoid: [],
      hardAvoid: [
        "birth",
        "dob",
        "date of birth",
        "10th",
        "12th",
        "tenth",
        "twelfth",
        "ssc",
        "hsc",
        "matric",
        "intermediate",
        "high school",
        "class 10",
        "class 12",
        "admission",
        "joining",
        "start",
        "starting",
        "enrollment",
        "enrolment",
        "valid",
        "expiry",
        "expire",
        "experience",
        "previous"
      ]
    },
    mobile: {
      strong: [
        "mobile number",
        "phone number",
        "contact number",
        "telephone number",
        "whatsapp number",
        "cell number",
        "cell phone number",
        "mobile no",
        "phone no",
        "contact no",
        "whatsapp no",
        "your mobile",
        "your phone",
        "personal mobile",
        "personal phone",
        "candidate mobile",
        "student mobile",
        "candidate phone",
        "student phone"
      ],
      medium: ["mobile", "telephone", "cell phone", "whatsapp", "phone"],
      weak: [],
      weakAvoid: [],
      hardAvoid: [
        "parent",
        "father",
        "mother",
        "guardian",
        "spouse",
        "emergency",
        "alternate",
        "alternative",
        "secondary",
        "other",
        "friend",
        "sibling",
        "mentor",
        "guide",
        "faculty",
        "hr",
        "recruiter",
        "reference",
        "referee",
        "office",
        "landline",
        "college phone",
        "college contact",
        "home phone",
        "family",
        "fax"
      ]
    },
    email: {
      strong: [
        "email address",
        "email id",
        "mail id",
        "gmail id",
        "gmail address",
        "gmail",
        "personal email",
        "personal gmail",
        "student email",
        "student gmail",
        "candidate email",
        "applicant email",
        "your email",
        "enter your email",
        "contact email",
        "primary email"
      ],
      medium: ["email"],
      weak: [],
      weakAvoid: [],
      institutionalAvoid: [
        "college email",
        "university email",
        "institute email",
        "institutional",
        "official",
        "work",
        "company",
        "employer",
        "organization email",
        "organisation email"
      ],
      hardAvoid: [
        "parent",
        "father",
        "mother",
        "guardian",
        "spouse",
        "emergency",
        "alternate",
        "alternative",
        "secondary",
        "other email",
        "any other email",
        "mentor",
        "guide",
        "faculty",
        "hr",
        "recruiter",
        "reference",
        "referee",
        "friend",
        "team"
      ]
    },
    location: {
      strong: [
        "current location",
        "present location",
        "your location",
        "current city",
        "present city",
        "city of residence",
        "residential city",
        "residential location",
        "place of residence",
        "hometown",
        "home town",
        "city and state",
        "city state",
        "current address city"
      ],
      medium: ["location", "city", "district", "state"],
      weak: ["place"],
      weakAvoid: [
        "work",
        "job",
        "office",
        "test",
        "exam",
        "center",
        "centre",
        "venue",
        "interview",
        "preferred",
        "college",
        "campus",
        "university",
        "school",
        "institute",
        "birth",
        "native",
        "event",
        "internship",
        "training",
        "posting"
      ],
      hardAvoid: [
        "birth",
        "native",
        "preferred",
        "preference",
        "work location",
        "job location",
        "office location",
        "exam",
        "test",
        "center",
        "centre",
        "venue",
        "interview",
        "college",
        "campus",
        "university",
        "school",
        "institute",
        "relocate",
        "relocation",
        "posting",
        "branch location",
        "company",
        "event",
        "destination",
        "origin",
        "permanent",
        "pin",
        "zip",
        "postal",
        "country",
        "nationality",
        "hostel",
        "seat",
        "rank",
        "1st",
        "2nd",
        "3rd",
        "first",
        "second",
        "third",
        "place of birth"
      ]
    }
  };

  const BRANCH_ALIAS_GROUPS = [
    ["it", "information technology", "info tech", "information tech"],
    ["cse", "cs", "computer science and engineering", "computer science engineering", "computer science", "comp sci"],
    ["ece", "electronics and communication engineering", "electronics and communication", "electronics communication"],
    ["eee", "electrical and electronics engineering", "electrical and electronics", "electrical engineering"],
    ["mech", "me", "mechanical engineering", "mechanical"],
    ["civil", "civil engineering"],
    ["aiml", "ai ml", "ai and ml", "artificial intelligence and machine learning", "cse aiml", "cse ai ml"],
    ["aids", "ai ds", "ai and ds", "artificial intelligence and data science"],
    ["csd", "computer science and design"],
    ["csm", "computer science and machine learning"],
    ["csbs", "computer science and business systems"],
    ["ds", "data science"],
    ["iot", "internet of things"],
    ["chemical", "chemical engineering", "che"],
    ["biotech", "biotechnology", "bt"],
    ["aerospace", "aerospace engineering", "aeronautical", "aeronautical engineering"]
  ];

  function normalizeText(value) {
    let text = String(value || "");
    if (typeof text.normalize === "function") {
      text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    return text
      .toLowerCase()
      .replace(/['’]s\b/g, "")
      .replace(/\be[\s-]*mail\b/g, "email")
      .replace(/\bph\.?\s*no\.?\b/g, "phone number")
      .replace(/\bmob\.?\s*no\.?\b/g, "mobile number")
      .replace(/\breg\.?\s*no\.?\b/g, "registration number")
      .replace(/\broll\.?\s*no\.?\b/g, "roll number")
      .replace(/\bdept\.?\b/g, "department")
      .replace(/\buniv\.?\b/g, "university")
      .replace(/\bpass[\s-]*out\b/g, "passout")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function hasPhrase(haystack, phrase) {
    if (!haystack || !phrase) return false;
    return (` ${haystack} `).includes(` ${phrase} `);
  }

  function buildScoringText(rawTitle) {
    const withoutParentheticalRefs = String(rawTitle || "").replace(
      /\((?:[^)]*(?:as per|same as|according to|e\.g\.|eg\.|example)[^)]*)\)/gi,
      " "
    );
    const stripped = normalizeText(withoutParentheticalRefs)
      .replace(/\b(?:as per|according to|same as)\b.*$/g, "")
      .trim();
    return stripped || normalizeText(rawTitle);
  }

  function cleanQuestionLabel(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .replace(/\s*\*\s*$/, "")
      .trim();
  }

  function getNodeText(node) {
    if (!node) return "";
    return cleanQuestionLabel(node.innerText ?? node.textContent ?? "");
  }

  function isInsideOptionWidget(node) {
    if (!node || typeof node.closest !== "function") return false;
    return Boolean(node.closest('[role="radio"], [role="checkbox"], [role="option"], [role="listbox"], [role="radiogroup"]'));
  }

  function isElementVisible(element) {
    if (!element) return false;
    if (element.hidden) return false;
    if (typeof element.closest === "function") {
      if (element.closest('[hidden], [aria-hidden="true"]')) return false;
    }
    if (element.style?.display === "none" || element.style?.visibility === "hidden") {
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

  function getHeadingTitleText(headingNode) {
    if (!headingNode) return "";
    const primarySpan = headingNode.querySelector?.(".M7eMe");
    if (primarySpan) {
      const spanText = getNodeText(primarySpan);
      if (spanText) return spanText;
    }
    if (typeof headingNode.cloneNode === "function") {
      const clone = headingNode.cloneNode(true);
      if (clone.querySelectorAll) {
        for (const extra of clone.querySelectorAll(".gubaIc, .vnumgf, [aria-label='Required question']")) {
          extra.remove?.();
        }
      }
      const clonedText = getNodeText(clone);
      if (clonedText) return clonedText;
    }
    return getNodeText(headingNode);
  }

  function extractQuestionInfo(container) {
    if (!container) return { title: "", description: "" };

    const descNode = container.querySelector?.(".gubaIc, .freebirdFormviewerComponentsQuestionBaseDescription");
    const description = getNodeText(descNode);

    const priorityGetters = [
      () => getNodeText(container.querySelector?.("[role='heading'] .M7eMe")),
      () => getNodeText(container.querySelector?.(".M7eMe")),
      () => getHeadingTitleText(container.querySelector?.("[role='heading']")),
      () => getNodeText(container.querySelector?.(".HoXoMd")),
      () => getNodeText(container.querySelector?.(".foqfDc, .z12JJ")),
      () => {
        const labelledBy = container.getAttribute?.("aria-labelledby");
        if (!labelledBy || typeof document === "undefined") return "";
        return labelledBy
          .split(/\s+/)
          .map((id) => getNodeText(document.getElementById(id)))
          .filter(Boolean)
          .join(" ");
      },
      () => {
        const labels = [...(container.querySelectorAll?.("label") || [])].filter(
          (node) => !isInsideOptionWidget(node)
        );
        for (const label of labels) {
          const text = getNodeText(label);
          if (text && !PLACEHOLDER_LABELS.has(normalizeText(text))) return text;
        }
        return "";
      },
      () => {
        const candidates = [
          container.getAttribute?.("aria-label"),
          container.querySelector?.('[role="radiogroup"], [role="listbox"], input, textarea, select')?.getAttribute?.("aria-label")
        ];
        for (const candidate of candidates) {
          const cleaned = cleanQuestionLabel(candidate);
          if (cleaned && !PLACEHOLDER_LABELS.has(normalizeText(cleaned))) {
            return cleaned;
          }
        }
        return "";
      },
      () => {
        // Fallback for Google Forms top Responder-Input email header cards without a .M7eMe span.
        const emailInput = container.querySelector?.('input[type="email"]');
        if (emailInput && isElementVisible(emailInput)) {
          return "Email";
        }
        return "";
      }
    ];

    for (const getter of priorityGetters) {
      const title = cleanQuestionLabel(getter());
      if (title && !PLACEHOLDER_LABELS.has(normalizeText(title))) {
        return { title, description };
      }
    }

    return { title: "", description };
  }

  function scoreField(rawNorm, scoringNorm, config) {
    if (config.hardAvoid.some((term) => hasPhrase(rawNorm, term))) {
      return 0;
    }

    if (
      Array.isArray(config.institutionalAvoid) &&
      config.institutionalAvoid.some((term) => hasPhrase(rawNorm, term)) &&
      !hasPhrase(rawNorm, "gmail") &&
      !hasPhrase(rawNorm, "personal email") &&
      !hasPhrase(rawNorm, "personal gmail")
    ) {
      return 0;
    }

    let best = 0;
    for (const phrase of config.strong) {
      if (hasPhrase(scoringNorm, phrase) || (phrase === "name as per" && hasPhrase(rawNorm, phrase))) {
        best = Math.max(best, 100);
      }
    }
    for (const phrase of config.medium) {
      if (hasPhrase(scoringNorm, phrase)) {
        best = Math.max(best, 65);
      }
    }
    if (best === 0 && config.weak.length > 0) {
      const blockedByWeakAvoid = config.weakAvoid.some((term) => hasPhrase(rawNorm, term));
      if (!blockedByWeakAvoid) {
        for (const phrase of config.weak) {
          if (hasPhrase(scoringNorm, phrase)) {
            best = Math.max(best, 40);
          }
        }
      }
    }
    return best;
  }

  function matchProfileField(questionTitle, profile = {}) {
    const rawNorm = normalizeText(questionTitle);
    if (!rawNorm) return { status: "unmatched", field: null };

    const scoringNorm = buildScoringText(questionTitle);
    const scored = [];

    for (const [key, config] of Object.entries(PROFILE_FIELDS)) {
      const score = scoreField(rawNorm, scoringNorm, config);
      if (score >= MIN_MATCH_SCORE) {
        scored.push({ key, score });
      }
    }

    if (scored.length === 0) {
      return { status: "unmatched", field: null };
    }

    scored.sort((a, b) => b.score - a.score);
    const top = scored[0];
    const second = scored[1];

    if (second && (second.score >= MIN_MATCH_SCORE || top.score - second.score < AMBIGUITY_MARGIN)) {
      return {
        status: "ambiguous",
        field: null,
        candidates: [top.key, second.key]
      };
    }

    const value = String(profile[top.key] ?? "").trim();
    if (!value) {
      return {
        status: "missing_profile_value",
        field: top.key
      };
    }

    return {
      status: "matched",
      field: top.key,
      value,
      score: top.score
    };
  }

  function getBranchAliases(normValue) {
    const aliases = new Set();
    for (const group of BRANCH_ALIAS_GROUPS) {
      const matchesGroup = group.some(
        (term) => normValue === term || (term.length >= 4 && hasPhrase(normValue, term))
      );
      if (matchesGroup) {
        for (const term of group) aliases.add(term);
      }
    }
    aliases.delete(normValue);
    return [...aliases];
  }

  function buildTargetVariants(rawValue, fieldKey) {
    const primary = normalizeText(rawValue);
    if (!primary) return { primary: "", aliases: [], subParts: [] };

    const aliases = fieldKey === "branch" ? getBranchAliases(primary) : [];
    const subParts = [];

    if (fieldKey === "location" && /[,/|]/.test(String(rawValue))) {
      for (const part of String(rawValue).split(/[,/|]+/)) {
        const normPart = normalizeText(part);
        if (normPart && normPart !== primary && normPart.length >= 3) {
          subParts.push(normPart);
        }
      }
    }

    return { primary, aliases, subParts };
  }

  function findUniqueMatch(items, predicate) {
    const matches = items.filter(predicate);
    if (matches.length === 1) return { status: "matched", item: matches[0] };
    if (matches.length > 1) return { status: "ambiguous", item: null };
    return { status: "none", item: null };
  }

  function matchOption(rawOptions, rawValue, fieldKey) {
    const options = rawOptions
      .map((entry) => ({
        element: entry.element,
        rawText: cleanQuestionLabel(entry.text),
        norm: normalizeText(entry.text)
      }))
      .filter((entry) => entry.norm && !PLACEHOLDER_LABELS.has(entry.norm));

    const { primary, aliases, subParts } = buildTargetVariants(rawValue, fieldKey);
    if (!primary) return { matched: false, ambiguous: false, element: null };

    // Exclude generic "Other" unless the user explicitly specified "other".
    const filteredOptions = primary === "other"
      ? options
      : options.filter((entry) => entry.norm !== "other");

    // Tier 1: exact match on primary value
    let res = findUniqueMatch(filteredOptions, (opt) => opt.norm === primary);
    if (res.status !== "none") {
      return { matched: res.status === "matched", ambiguous: res.status === "ambiguous", element: res.item?.element || null };
    }

    // Tier 2: exact match on branch alias or location sub-part
    if (aliases.length > 0 || subParts.length > 0) {
      const exactSecondary = [...aliases, ...subParts];
      res = findUniqueMatch(filteredOptions, (opt) => exactSecondary.includes(opt.norm));
      if (res.status !== "none") {
        return { matched: res.status === "matched", ambiguous: res.status === "ambiguous", element: res.item?.element || null };
      }
    }

    // Tier 3: whole-phrase boundary match (avoid short substring collisions)
    const containmentTargets = [primary, ...aliases, ...subParts].filter(
      (target) => target.length >= 3 || (fieldKey === "branch" && aliases.includes(target))
    );
    if (containmentTargets.length > 0) {
      res = findUniqueMatch(filteredOptions, (opt) =>
        containmentTargets.some(
          (target) =>
            hasPhrase(opt.norm, target) ||
            (opt.norm.length >= 3 && hasPhrase(target, opt.norm))
        )
      );
      if (res.status !== "none") {
        return { matched: res.status === "matched", ambiguous: res.status === "ambiguous", element: res.item?.element || null };
      }
    }

    return { matched: false, ambiguous: false, element: null };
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
    if (setter) setter.call(element, value);
    else element.value = value;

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

  function getOptionLabel(optionNode) {
    if (!optionNode) return "";
    const spanText = getNodeText(optionNode.querySelector?.(".vRMGwf, .aDTYNe"));
    if (spanText) return spanText;
    const text = cleanQuestionLabel(optionNode.innerText ?? optionNode.textContent ?? "");
    if (text) return text;
    return cleanQuestionLabel(optionNode.getAttribute?.("data-value") || optionNode.getAttribute?.("aria-label") || "");
  }

  function fillRadioControl(container, value, fieldKey) {
    const ariaRadios = [...(container.querySelectorAll?.('[role="radio"]') || [])].filter(isElementVisible);
    if (ariaRadios.length > 0) {
      if (ariaRadios.some((opt) => opt.getAttribute?.("aria-checked") === "true")) {
        return { status: "skipped_filled" };
      }
      const enabledRadios = ariaRadios.filter((opt) => !isControlDisabled(opt));
      const candidates = enabledRadios.map((el) => ({ element: el, text: getOptionLabel(el) }));
      const match = matchOption(candidates, value, fieldKey);
      if (!match.matched) {
        return {
          status: "failed",
          reason: match.ambiguous ? "Multiple matching radio options" : "No matching radio option"
        };
      }
      triggerMouseInteraction(match.element);
      return { status: "filled" };
    }

    const nativeRadios = [...(container.querySelectorAll?.('input[type="radio"]') || [])].filter(isElementVisible);
    if (nativeRadios.length > 0) {
      if (nativeRadios.some((opt) => opt.checked)) {
        return { status: "skipped_filled" };
      }
      const enabledRadios = nativeRadios.filter((opt) => !isControlDisabled(opt));
      const candidates = enabledRadios.map((el) => ({
        element: el,
        text: getOptionLabel(el.closest?.("label")) || el.value || el.getAttribute?.("aria-label") || ""
      }));
      const match = matchOption(candidates, value, fieldKey);
      if (!match.matched) {
        return {
          status: "failed",
          reason: match.ambiguous ? "Multiple matching radio options" : "No matching radio option"
        };
      }
      triggerMouseInteraction(match.element);
      return { status: "filled" };
    }

    return { status: "failed", reason: "No radio options found" };
  }

  function fillCheckboxControl(container, value, fieldKey) {
    const ariaCheckboxes = [...(container.querySelectorAll?.('[role="checkbox"]') || [])].filter(isElementVisible);
    const nativeCheckboxes = ariaCheckboxes.length === 0
      ? [...(container.querySelectorAll?.('input[type="checkbox"]') || [])].filter(isElementVisible)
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

    const enabledBoxes = boxes.filter((box) => !isControlDisabled(box));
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
      const match = matchOption(candidates, choice, fieldKey);
      if (match.matched && match.element) {
        targetsToClick.add(match.element);
      }
    }

    if (targetsToClick.size === 0) {
      return { status: "failed", reason: "No matching checkbox option" };
    }

    for (const el of targetsToClick) {
      triggerMouseInteraction(el);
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
      const normLabel = normalizeText(labelText);
      if (normLabel && !PLACEHOLDER_LABELS.has(normLabel)) {
        return labelText;
      }
      const dataVal = cleanQuestionLabel(selectedOption.getAttribute?.("data-value") || "");
      const normData = normalizeText(dataVal);
      if (normData && !PLACEHOLDER_LABELS.has(normData)) {
        return dataVal;
      }
    }

    const displayLabel = getNodeText(dropdown.querySelector?.(".KKjvXb .vRMGwf, .MocG8c.KKjvXb"));
    if (displayLabel && !PLACEHOLDER_LABELS.has(normalizeText(displayLabel))) {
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
      if (!isElementVisible(opt) || isControlDisabled(opt)) continue;
      const norm = normalizeText(getOptionLabel(opt));
      if (!norm || PLACEHOLDER_LABELS.has(norm)) continue;
      result.push(opt);
    }
    return result;
  }

  function collectDropdownOptions(dropdown) {
    if (typeof document === "undefined") return [];

    // 1. Explicit aria-controls / aria-owns menu container (excluding collapsed .ry3kXd clones).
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

    // 2. Google Forms active dropdown popup portal (.OA0qNb) inside this dropdown first, then document-wide.
    const localPortalOpts = dedupeValidOptions(
      [...(dropdown.querySelectorAll?.('.OA0qNb [role="option"]') || [])]
    );
    if (localPortalOpts.length > 0) return localPortalOpts;

    const docPortalOpts = dedupeValidOptions(
      [...document.querySelectorAll('.OA0qNb [role="option"]')]
    );
    if (docPortalOpts.length > 0) return docPortalOpts;

    // 3. Expanded listbox options excluding static collapsed .ry3kXd copies.
    if (dropdown.getAttribute?.("aria-expanded") === "true") {
      const expandedOpts = dedupeValidOptions(
        [...(dropdown.querySelectorAll?.('[role="option"]') || [])].filter((opt) => !opt.closest?.(".ry3kXd"))
      );
      if (expandedOpts.length > 0) return expandedOpts;
    }

    // 4. Fallback for minimal or non-.OA0qNb DOMs: visible options in this dropdown or unowned portals (never static .ry3kXd clones).
    return dedupeValidOptions(
      [...document.querySelectorAll('[role="option"]')].filter((opt) => {
        if (opt.closest?.(".ry3kXd")) return false;
        const parentListbox = opt.closest?.('[role="listbox"]');
        return !parentListbox || parentListbox === dropdown;
      })
    );
  }

  function closeDropdownSafely(dropdown) {
    if (typeof document === "undefined") return;
    if (typeof KeyboardEvent !== "undefined") {
      const escEvent = new KeyboardEvent("keydown", {
        key: "Escape",
        code: "Escape",
        keyCode: 27,
        which: 27,
        bubbles: true
      });
      (document.activeElement || dropdown).dispatchEvent(escEvent);
      document.dispatchEvent(escEvent);
    }
    if (dropdown.getAttribute?.("aria-expanded") === "true") {
      triggerMouseInteraction(dropdown);
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function waitForDropdownSelection(dropdown, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() <= deadline) {
      const selected = getDropdownSelectedValue(dropdown);
      if (selected && dropdown.getAttribute?.("aria-expanded") !== "true") {
        return selected;
      }
      await sleep(30);
    }
    return getDropdownSelectedValue(dropdown);
  }

  async function fillAriaDropdown(dropdown, value, fieldKey) {
    if (!isElementVisible(dropdown) || isControlDisabled(dropdown)) {
      return { status: "failed", reason: "Dropdown is hidden or disabled" };
    }

    if (isDropdownAlreadyFilled(dropdown)) {
      return { status: "skipped_filled" };
    }

    triggerMouseInteraction(dropdown);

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
        if (innerTrigger) triggerMouseInteraction(innerTrigger);
      }
      await sleep(DROPDOWN_POLL_MS);
    }

    if (options.length === 0) {
      closeDropdownSafely(dropdown);
      return { status: "failed", reason: "Dropdown options did not appear" };
    }

    const candidates = options.map((el) => ({ element: el, text: getOptionLabel(el) }));
    const match = matchOption(candidates, value, fieldKey);
    if (!match.matched) {
      closeDropdownSafely(dropdown);
      return {
        status: "failed",
        reason: match.ambiguous ? "Multiple matching dropdown options" : "No matching dropdown option"
      };
    }

    triggerMouseInteraction(match.element);
    let selected = await waitForDropdownSelection(dropdown, Math.floor(DROPDOWN_VERIFY_TIMEOUT_MS / 2));

    if (!selected) {
      const innerLabel = match.element.querySelector?.(".vRMGwf, span");
      if (innerLabel && innerLabel !== match.element) {
        triggerMouseInteraction(innerLabel);
      } else {
        triggerMouseInteraction(match.element);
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

  function fillNativeSelect(select, value, fieldKey) {
    if (!isElementVisible(select) || isControlDisabled(select)) {
      return { status: "failed", reason: "Dropdown is hidden or disabled" };
    }
    const selectedOpt = select.options?.[select.selectedIndex];
    const selectedNorm = normalizeText(selectedOpt?.textContent || select.value);
    if (select.value && !PLACEHOLDER_LABELS.has(selectedNorm)) {
      return { status: "skipped_filled" };
    }

    const candidates = [...(select.options || [])]
      .filter((opt) => !opt.disabled)
      .map((opt) => ({ element: opt, text: opt.textContent || opt.value || "" }));

    const match = matchOption(candidates, value, fieldKey);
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

  function isCheckboxChecked(box) {
    if (!box) return false;
    if (box.getAttribute?.("role") === "checkbox") {
      return box.getAttribute?.("aria-checked") === "true";
    }
    return Boolean(box.checked || box.getAttribute?.("aria-checked") === "true");
  }

  function parseEmailRecordingLabel(text) {
    const cleaned = cleanQuestionLabel(text);
    if (!cleaned) return null;
    const match = cleaned.match(
      /\brecord\s+([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\s+as\s+the\s+email\s+to\s+be\s+included\s+with\s+(?:my|your)\s+response\b/i
    );
    return match ? match[1].trim().toLowerCase() : null;
  }

  function getCheckboxLabelText(checkbox) {
    if (!checkbox) return "";
    const parts = [];
    const selfText = getNodeText(checkbox);
    if (selfText) parts.push(selfText);

    const ariaLabel = cleanQuestionLabel(checkbox.getAttribute?.("aria-label") || "");
    if (ariaLabel) parts.push(ariaLabel);

    const labelledBy = checkbox.getAttribute?.("aria-labelledby");
    if (labelledBy && typeof document !== "undefined") {
      const refText = labelledBy
        .split(/\s+/)
        .map((id) => getNodeText(document.getElementById(id)))
        .filter(Boolean)
        .join(" ");
      if (refText) parts.push(refText);
    }

    const enclosingLabel = checkbox.closest?.("label");
    if (enclosingLabel) {
      const lblText = getNodeText(enclosingLabel);
      if (lblText) parts.push(lblText);
    }

    const rowWrapper = checkbox.closest?.(
      '.docssharedWizToggleLabeledContainer, .geS5n, .mGzJpd, .N0gd6, [role="listitem"]'
    );
    if (rowWrapper) {
      const boxesInWrapper = [...(rowWrapper.querySelectorAll?.('[role="checkbox"], input[type="checkbox"]') || [])];
      if (boxesInWrapper.length <= 1) {
        const wrapperText = getNodeText(rowWrapper);
        if (wrapperText) parts.push(wrapperText);
      }
    }

    return parts.join(" ");
  }

  function handleEmailRecordingCheckboxes(profile, summary, details) {
    const handledCheckboxes = new Set();
    if (typeof document === "undefined") return handledCheckboxes;

    const allCheckboxes = [
      ...document.querySelectorAll('[role="checkbox"], input[type="checkbox"]')
    ].filter(isElementVisible);

    const savedEmail = String(profile?.email ?? "").trim().toLowerCase();

    for (const cb of allCheckboxes) {
      const labelText = getCheckboxLabelText(cb);
      const displayedEmail = parseEmailRecordingLabel(labelText);
      if (!displayedEmail) continue;

      handledCheckboxes.add(cb);
      summary.totalQuestions++;

      if (isControlDisabled(cb)) {
        summary.failed++;
        details.failed.push({
          question: "Email recording confirmation",
          field: "emailRecording",
          reason: "Checkbox is disabled"
        });
        continue;
      }

      if (isCheckboxChecked(cb)) {
        summary.skippedAlreadyFilled++;
        details.skippedAlreadyFilled.push({
          question: "Email recording confirmation",
          field: "emailRecording"
        });
        continue;
      }

      if (!savedEmail) {
        summary.missingProfileValue++;
        details.missingProfileValue.push({
          question: "Email recording confirmation",
          field: "email"
        });
        continue;
      }

      if (displayedEmail !== savedEmail) {
        summary.failed++;
        details.failed.push({
          question: "Email recording confirmation",
          field: "emailRecording",
          reason: "Displayed email does not match saved profile"
        });
        continue;
      }

      triggerMouseInteraction(cb);
      if (isCheckboxChecked(cb)) {
        summary.filled++;
        details.filled.push({
          question: "Email recording confirmation",
          field: "emailRecording"
        });
      } else {
        summary.failed++;
        details.failed.push({
          question: "Email recording confirmation",
          field: "emailRecording",
          reason: "Checkbox selection could not be verified"
        });
      }
    }

    return handledCheckboxes;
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

  function hasInteractiveControl(container, excludedSet = null) {
    return hasVisibleControl(
      container,
      '[role="listbox"], select, [role="radio"], input[type="radio"], [role="checkbox"], input[type="checkbox"], textarea, input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
      excludedSet
    );
  }

  function findQuestionContainers(excludedCheckboxes = null) {
    if (typeof document === "undefined") return [];

    const listItems = [...document.querySelectorAll('[role="listitem"]')].filter((node) => {
      if (!isElementVisible(node)) return false;
      const nestedParent = node.parentElement?.closest?.('[role="listitem"]');
      return !nestedParent;
    });

    // Also inspect top-card containers (e.g. Google Forms Responder-Input email header outside [role="listitem"]).
    const extraCandidates = [...document.querySelectorAll(".Qr7Oae, .geS5n, .mGzJpd, .N0gd6")].filter((node) => {
      if (!isElementVisible(node)) return false;
      if (node.closest?.('[role="listitem"]')) return false;
      if (listItems.some((li) => isAncestorOf(node, li))) return false;
      if (node.querySelector?.(".Qr7Oae, .geS5n")) return false;
      return true;
    });

    const combined = [...listItems];
    for (const extra of extraCandidates) {
      if (!combined.some((existing) => existing === extra || isAncestorOf(existing, extra) || isAncestorOf(extra, existing))) {
        combined.push(extra);
      }
    }

    return combined.filter((node) => hasInteractiveControl(node, excludedCheckboxes));
  }

  async function fillQuestionContainer(container, fieldKey, value, excludedCheckboxes = null) {
    if (hasVisibleControl(container, '[role="listbox"]')) {
      const listbox = [...container.querySelectorAll('[role="listbox"]')].find(isElementVisible);
      return fillAriaDropdown(listbox, value, fieldKey);
    }

    if (hasVisibleControl(container, "select")) {
      const select = [...container.querySelectorAll("select")].find(isElementVisible);
      return fillNativeSelect(select, value, fieldKey);
    }

    if (hasVisibleControl(container, '[role="radio"], input[type="radio"]')) {
      return fillRadioControl(container, value, fieldKey);
    }

    if (hasVisibleControl(container, '[role="checkbox"], input[type="checkbox"]', excludedCheckboxes)) {
      return fillCheckboxControl(container, value, fieldKey);
    }

    const textInput = [...container.querySelectorAll(
      'textarea, input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="button"]):not([type="submit"]):not([type="reset"])'
    )].find(isElementVisible);
    return fillTextControl(textInput, value);
  }

  async function runAutofill(profile = {}) {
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

    const handledCheckboxes = handleEmailRecordingCheckboxes(profile, summary, details);
    const containers = findQuestionContainers(handledCheckboxes);
    summary.totalQuestions += containers.length;

    for (const container of containers) {
      const { title } = extractQuestionInfo(container);
      const label = title || "Untitled question";
      const match = matchProfileField(title, profile);

      if (match.status === "unmatched") {
        summary.unmatched++;
        details.unmatched.push(label);
        continue;
      }

      if (match.status === "ambiguous") {
        summary.ambiguous++;
        details.ambiguous.push(label);
        continue;
      }

      if (match.status === "missing_profile_value") {
        summary.missingProfileValue++;
        details.missingProfileValue.push({ question: label, field: match.field });
        continue;
      }

      const outcome = await fillQuestionContainer(container, match.field, match.value, handledCheckboxes);
      if (outcome.status === "filled") {
        summary.filled++;
        details.filled.push({ question: label, field: match.field });
      } else if (outcome.status === "skipped_filled") {
        summary.skippedAlreadyFilled++;
        details.skippedAlreadyFilled.push({ question: label, field: match.field });
      } else {
        summary.failed++;
        details.failed.push({
          question: label,
          field: match.field,
          reason: outcome.reason || "Could not fill"
        });
      }
    }

    return { summary, details };
  }

  function formatAutofillResponse(result) {
    const { summary, details } = result;
    if (summary.totalQuestions === 0) {
      return {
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

    return { message, summary, details };
  }

  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage && !globalThis.__smartFormAutofillListenerRegistered) {
    globalThis.__smartFormAutofillListenerRegistered = true;
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request?.type !== "SMARTFORM_AUTOFILL") return;
      runAutofill(request.profile || {})
        .then((result) => sendResponse(formatAutofillResponse(result)))
        .catch(() => {
          sendResponse({
            message: "An error occurred while reading this form. Please refresh and try again.",
            summary: null
          });
        });
      return true;
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      PROFILE_FIELDS,
      BRANCH_ALIAS_GROUPS,
      normalizeText,
      hasPhrase,
      extractQuestionInfo,
      matchProfileField,
      matchOption,
      parseEmailRecordingLabel,
      getDropdownSelectedValue,
      handleEmailRecordingCheckboxes,
      fillTextControl,
      fillRadioControl,
      fillCheckboxControl,
      fillAriaDropdown,
      fillNativeSelect,
      runAutofill,
      formatAutofillResponse
    };
  }
})();

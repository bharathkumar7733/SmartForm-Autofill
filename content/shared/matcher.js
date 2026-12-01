(() => {
  const MIN_MATCH_SCORE = 35;
  const AMBIGUITY_MARGIN = 20;

  const PLACEHOLDER_LABELS = new Set([
    "",
    "choose",
    "choose an option",
    "select",
    "select an option",
    "select your answer",
    "please select",
    "your answer",
    "enter your answer",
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
      .replace(/^\d{1,3}\s*[.)]\s+/, "")
      .replace(/\s*\*\s*$/, "")
      .trim();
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

    const filteredOptions = primary === "other"
      ? options
      : options.filter((entry) => entry.norm !== "other");

    // Tier 1: exact normalized match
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

    // Tier 3: whole-phrase boundary match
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

  const api = {
    MIN_MATCH_SCORE,
    AMBIGUITY_MARGIN,
    PLACEHOLDER_LABELS,
    PROFILE_FIELDS,
    BRANCH_ALIAS_GROUPS,
    normalizeText,
    hasPhrase,
    buildScoringText,
    cleanQuestionLabel,
    scoreField,
    matchProfileField,
    getBranchAliases,
    matchOption
  };

  if (typeof globalThis !== "undefined") {
    globalThis.SmartFormShared = globalThis.SmartFormShared || {};
    globalThis.SmartFormShared.matcher = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();

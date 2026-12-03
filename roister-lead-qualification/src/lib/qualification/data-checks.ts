
const PERSONAL_EMAIL_PROVIDERS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
]);

const NAME_PREFIXES = [
  "professor",
  "prof",
  "dr",
  "mr",
  "mrs",
  "ms",
  "miss",
  "sir",
];

export function cleanPersonName(name: string | null): string | null {
  if (!name) return null;

  let cleaned = name.trim();

  const hadLeadingSymbols = /^[^a-zA-Z0-9]/.test(cleaned);

  cleaned = cleaned.replace(/^[^a-zA-Z0-9]+/, "");

  const words = cleaned.split(/\s+/).filter(Boolean);

  if (words.length === 0) return null;

  const firstWord = words[0].toLowerCase().replace(/[^a-z]/g, "");

  if (NAME_PREFIXES.includes(firstWord)) {
    words.shift();

    return words[0] || null;
  }

  // If leading symbols were removed, retain only the first remaining word.
  if (hadLeadingSymbols && words.length > 1) {
    return words[0];
  }

  return words.join(" ");
}

const COMPANY_SUFFIXES = [
  "private limited",
  "public limited",
  "pvt ltd",
  "pte ltd",
  "co ltd",
  "limited",
  "ltd",
  "incorporated",
  "inc",
  "llc",
  "llp",
  "plc",
  "corp",
  "corporation",
  "company",
  "co",
];

export function cleanCompanyName(
  companyName: string | null
): string | null {
  if (!companyName) return null;

  let cleaned = companyName.trim();

  // Remove headlines such as " - Powered by AI".
  cleaned = cleaned.replace(/\s*[-|–—]\s*powered by.*$/i, "").trim();

  // Prefer the parenthetical trading name when present.
  const parenthetical = cleaned.match(/\(([^()]*)\)\s*$/);

  if (parenthetical) {
    const inside = parenthetical[1].trim();

    if (inside) {
      cleaned = inside;
    }
  }

  // Remove trailing legal suffixes.
  let previous: string;

  do {
    previous = cleaned;

    for (const suffix of COMPANY_SUFFIXES) {
      const pattern = new RegExp(
        `[,\\s]+${suffix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.?$`,
        "i"
      );

      cleaned = cleaned.replace(pattern, "").trim();
    }
  } while (cleaned !== previous);

  cleaned = cleaned.replace(/[,\s]+$/, "").trim();

  return cleaned || null;
}

function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0]
    .replace(/\.$/, "");
}

const MULTI_PART_PUBLIC_SUFFIXES = new Set([
  "co.uk",
  "org.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.in",
  "firm.in",
  "net.in",
  "org.in",
  "co.nz",
  "com.sg",
  "com.br",
  "com.mx",
  "com.cn",
  "com.hk",
  "com.tw",
  "co.jp",
  "co.za",
]);

function getDomainRoot(domain: string): string {
  const labels = domain.split(".").filter(Boolean);

  if (labels.length < 2) {
    return labels[0] ?? "";
  }

  const publicSuffix = labels.slice(-2).join(".");

  const rootIndex = MULTI_PART_PUBLIC_SUFFIXES.has(publicSuffix)
    ? labels.length - 3
    : labels.length - 2;

  return labels[Math.max(0, rootIndex)] ?? "";
}

export function isPersonalEmail(email: string | null): boolean {
  if (!email) return false;

  const domain = email.split("@")[1]?.toLowerCase().trim();

  return domain ? PERSONAL_EMAIL_PROVIDERS.has(domain) : false;
}

export function isCompanyDomainMatched(
  email: string | null,
  companyDomain: string | null
): boolean {
  if (!email || !companyDomain) return false;

  const emailDomain = normalizeDomain(email.split("@")[1] ?? "");
  const normalizedCompanyDomain = normalizeDomain(companyDomain);

  if (!emailDomain || !normalizedCompanyDomain) return false;

  // Exact match.
  if (emailDomain === normalizedCompanyDomain) return true;

  // Allow subdomains of the company domain.
  if (emailDomain.endsWith(`.${normalizedCompanyDomain}`)) {
    return true;
  }

  // Allow matching company names across different TLDs.
  // Exact root-label comparison avoids matching "acme" with "acme-support".
  return getDomainRoot(emailDomain) === getDomainRoot(normalizedCompanyDomain);
}


import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  cleanPersonName,
  cleanCompanyName,
  isPersonalEmail,
  isCompanyDomainMatched,
} from "./data-checks";

describe("cleanPersonName", () => {
  const cases: [string | null, string | null][] = [
    ["Dr. John Smith", "John"],
    ["Prof John Smith", "John"],
    ["Professor John Smith", "John"],
    ["Mr. John Smith", "John"],
    ["Mrs John Smith", "John"],
    ["Ms. John Smith", "John"],
    ["Miss John Smith", "John"],
    ["Sir John Smith", "John"],
    ["John Smith", "John Smith"],
    ["!!John Smith", "John"],
    ["John", "John"],
    ["", null],
    [null, null],
  ];

  for (const [input, expected] of cases) {
    it(`cleans "${input}"`, () => {
      assert.equal(cleanPersonName(input), expected);
    });
  }
});

describe("cleanCompanyName", () => {
  const cases: [string | null, string | null][] = [
    ["Acme Inc", "Acme"],
    ["Acme Ltd.", "Acme"],
    ["Acme Pte Ltd", "Acme"],
    ["Acme LLP", "Acme"],
    ["Acme Private Limited", "Acme"],
    [
      "Forceget Supply Chain Logistics - Powered by AI",
      "Forceget Supply Chain Logistics",
    ],
    ["TFWW, Inc (TForce Worldwide)", "TForce Worldwide"],
    ["Acme", "Acme"],
    ["", null],
    [null, null],
  ];

  for (const [input, expected] of cases) {
    it(`cleans "${input}"`, () => {
      assert.equal(cleanCompanyName(input), expected);
    });
  }
});

describe("isPersonalEmail", () => {
  it("identifies personal email providers", () => {
    assert.equal(isPersonalEmail("person@gmail.com"), true);
    assert.equal(isPersonalEmail("person@proton.me"), true);
    assert.equal(isPersonalEmail("person@yahoo.com"), true);
  });

  it("does not reject company email providers", () => {
    assert.equal(isPersonalEmail("person@acme.com"), false);
  });
});

describe("isCompanyDomainMatched", () => {
  it("accepts exact domain matches", () => {
    assert.equal(
      isCompanyDomainMatched("john@acme.com", "acme.com"),
      true
    );
  });

  it("accepts subdomains", () => {
    assert.equal(
      isCompanyDomainMatched("john@mail.acme.com", "acme.com"),
      true
    );
  });

  it("accepts reasonable TLD variations", () => {
    assert.equal(
      isCompanyDomainMatched("john@acme.co.uk", "acme.com"),
      true
    );
  });

  it("rejects unrelated domains with similar prefixes", () => {
    assert.equal(
      isCompanyDomainMatched("john@acme-support.com", "acme.com"),
      false
    );
  });

  it("rejects missing domains", () => {
    assert.equal(
      isCompanyDomainMatched("john@gmail.com", null),
      false
    );
  });
});

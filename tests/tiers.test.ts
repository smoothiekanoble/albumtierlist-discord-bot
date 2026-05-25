import { describe, expect, it } from "vitest";
import { normalizeTier } from "../src/tiers.js";

describe("normalizeTier", () => {
  it("accepts lowercase and uppercase tier letters", () => {
    expect(normalizeTier("s")).toBe("S");
    expect(normalizeTier("A")).toBe("A");
    expect(normalizeTier(" f ")).toBe("F");
  });

  it("rejects unsupported tier letters", () => {
    expect(normalizeTier("E")).toBeNull();
    expect(normalizeTier("SS")).toBeNull();
    expect(normalizeTier("")).toBeNull();
  });
});

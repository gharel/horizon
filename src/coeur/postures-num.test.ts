import { describe, expect, it } from "vitest";
import { POSTURES } from "../contenus";

describe("numéros des postures", () => {
  it("chaque posture a un numéro entier positif, unique", () => {
    const nums = POSTURES.map((p) => p.num);
    for (const n of nums) expect(Number.isInteger(n) && n > 0).toBe(true);
    expect(new Set(nums).size).toBe(nums.length);
  });
});

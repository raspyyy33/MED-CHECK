// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";

import { validateDrugNames, saveDrugNames, getDrugNames } from "./client.js";

beforeEach(() => {
  sessionStorage.clear();
});

describe("MedCheck client.js tests", () => {
  // Test Function 1: validateDrugNames()
  describe("validateDrugNames()", () => {
    it("should return true when both drug names are entered", () => {
      expect(validateDrugNames("Warfarin", "Ibuprofen")).toBe(true);
    });

    it("should return false when one drug name is missing", () => {
      expect(validateDrugNames("Warfarin", "")).toBe(false);
    });

    it("should return false when both names are empty", () => {
      expect(validateDrugNames("", "")).toBe(false);
    });
  });

  // Test Function 2: saveDrugNames()
  describe("saveDrugNames()", () => {
    it("should save both drug names", () => {
      saveDrugNames("Warfarin", "Ibuprofen");

      expect(sessionStorage.getItem("drug1")).toBe("Warfarin");
      expect(sessionStorage.getItem("drug2")).toBe("Ibuprofen");
    });

    it("should remove unnecessary spaces", () => {
      saveDrugNames(" Warfarin ", " Ibuprofen ");

      expect(sessionStorage.getItem("drug1")).toBe("Warfarin");
      expect(sessionStorage.getItem("drug2")).toBe("Ibuprofen");
    });
  });

  // Test Function 3: getDrugNames()
  describe("getDrugNames()", () => {
    it("should retrieve saved drug names", () => {
      sessionStorage.setItem("drug1", "Warfarin");
      sessionStorage.setItem("drug2", "Ibuprofen");

      const result = getDrugNames();

      expect(result.drug1).toBe("Warfarin");
      expect(result.drug2).toBe("Ibuprofen");
    });

    it("should return null if no names are saved", () => {
      const result = getDrugNames();

      expect(result.drug1).toBeNull();
      expect(result.drug2).toBeNull();
    });
  });
});

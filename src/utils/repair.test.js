import { describe, expect, it } from "vitest";
import {
  REPAIR_ISSUES,
  REPAIR_SERVICE_KINDS,
  VEHICLE_TYPES,
  buildRepairMessage,
  isValidRepairPhone,
  normalizeChoice,
  normalizeRepairPhone,
  sortServicesForPlace,
  telLink,
  waMeLink,
} from "./repair";

describe("roadside assistance helpers", () => {
  it("normalizes phones and validates lengths", () => {
    expect(normalizeRepairPhone(" +91 98765 43210 ")).toBe("919876543210");
    expect(isValidRepairPhone("9876543210")).toBe(true);
    expect(isValidRepairPhone("919876543210")).toBe(true);
    expect(isValidRepairPhone("12345")).toBe(false);
    expect(isValidRepairPhone("abc")).toBe(false);
  });

  it("normalizes choices against whitelists", () => {
    expect(normalizeChoice(" Flat_Tyre ", REPAIR_ISSUES)).toBe("flat_tyre");
    expect(normalizeChoice("volcano", REPAIR_ISSUES)).toBe("");
    expect(normalizeChoice("TOWING", REPAIR_SERVICE_KINDS)).toBe("towing");
    expect(normalizeChoice("Bike", VEHICLE_TYPES)).toBe("bike");
  });

  it("builds a clean emergency brief from translated lines", () => {
    const message = buildRepairMessage({
      emergencyLine: "Vehicle emergency: Bike — Flat tyre",
      locationLine: "Location: Saat Rasta",
      noteLine: "",
      viaLine: "Sent via Speedo. Please send help to this location.",
    });
    expect(message).toBe(
      "Vehicle emergency: Bike — Flat tyre. Location: Saat Rasta. Sent via Speedo. Please send help to this location."
    );
    expect(buildRepairMessage({})).toBe("");
  });

  it("builds Indian wa.me and tel links with country codes", () => {
    expect(waMeLink("9876543210", "need tow")).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("need tow")}`
    );
    expect(waMeLink("+91 98765 43210", "hi")).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("hi")}`
    );
    expect(waMeLink("12345", "hi")).toBe("");
    expect(telLink("9876543210")).toBe("tel:+919876543210");
    expect(telLink("919876543210")).toBe("tel:+919876543210");
    expect(telLink("12345")).toBe("");
  });

  it("sorts services for the chosen place, live first, then by name", () => {
    const sorted = sortServicesForPlace(
      [
        { name: "Zeta Works", place: "Park Chowk", isLive: true },
        { name: "Alpha Towing", place: "Saat Rasta", isLive: false },
        { name: "Moto Care", place: "Saat Rasta", isLive: true },
        { name: "Beta Tyres", place: "Saat Rasta", isLive: true },
      ],
      "Saat Rasta"
    );
    expect(sorted.map((service) => service.name)).toEqual([
      "Beta Tyres",
      "Moto Care",
      "Alpha Towing",
      "Zeta Works",
    ]);
  });
});

import { toDate, isWithin } from "./dates";
import {
  isValidEmail,
  isValidPhone,
  isValidPassword,
  normalizeVehicleReg,
  isValidVehicleReg,
  isValidSlotNumber,
  normalizeSlotNumber,
  isValidRating,
  isValidTimeWindow,
  isValidLicenceFile,
} from "./validation";
import { trafficPlace, isActiveTraffic } from "./traffic";
import { normalizeRoles, hasAnyRole } from "./roles";
import { parkingIdFromName, parkingDisplayName } from "./parking";

describe("date helpers", () => {
  it("converts Dates, Firestore-like timestamps, and strings", () => {
    const date = new Date("2026-01-02T03:04:05.000Z");
    expect(toDate(date)).toBe(date);
    expect(toDate({ toDate: () => date })).toEqual(date);
    expect(toDate(date.toISOString())).toEqual(date);
    expect(toDate("not a date")).toBeNull();
    expect(toDate(null)).toBeNull();
  });

  it("checks ranges and tolerates missing bounds", () => {
    const start = new Date("2026-01-01T10:00:00Z");
    const end = new Date("2026-01-01T12:00:00Z");
    expect(isWithin(new Date("2026-01-01T11:00:00Z"), start, end)).toBe(true);
    expect(isWithin(new Date("2026-01-01T13:00:00Z"), start, end)).toBe(false);
    expect(isWithin(null, start, end)).toBe(true);
  });
});

describe("validation helpers", () => {
  it("validates account and vehicle inputs", () => {
    expect(isValidEmail("rider@example.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidPhone("+91 98765 43210")).toBe(true);
    expect(isValidPhone("123")).toBe(false);
    expect(isValidPassword("long-enough")).toBe(true);
    expect(isValidPassword("short")).toBe(false);
    expect(normalizeVehicleReg("mh-13 ab-1234")).toBe("MH13AB1234");
    expect(isValidVehicleReg("MH-13-AB-1234")).toBe(true);
    expect(isValidVehicleReg("???")).toBe(false);
  });

  it("accepts realistic slot numbers", () => {
    expect(isValidSlotNumber("A-12")).toBe(true);
    expect(isValidSlotNumber("s-21")).toBe(true);
    expect(isValidSlotNumber("A 12")).toBe(false);
    expect(normalizeSlotNumber(" a-12 ")).toBe("A-12");
    expect(normalizeSlotNumber("bad slot")).toBe("");
  });

  it("validates ratings, time windows, and licence files", () => {
    expect(isValidRating(3)).toBe(true);
    expect(isValidRating(6)).toBe(false);
    const start = new Date();
    start.setDate(start.getDate() + 1);
    start.setHours(10, 0, 0, 0);
    const end = new Date(start);
    end.setHours(11, 0, 0, 0);
    expect(isValidTimeWindow(start, end)).toBe(true);
    expect(isValidTimeWindow(end, start)).toBe(false);
    expect(isValidLicenceFile(null)).toBe(true);
    expect(
      isValidLicenceFile({ type: "image/png", size: 1024 })
    ).toBe(true);
    expect(
      isValidLicenceFile({ type: "application/zip", size: 1024 })
    ).toBe(false);
    expect(
      isValidLicenceFile({ type: "image/png", size: 6 * 1024 * 1024 })
    ).toBe(false);
  });
});

describe("traffic helpers", () => {
  it("normalizes place names and filters expired updates", () => {
    expect(trafficPlace({ place: "Shivaji Chowk" })).toBe("Shivaji Chowk");
    expect(trafficPlace({ hotspot: "Saat Rasta" })).toBe("Saat Rasta");
    expect(trafficPlace({})).toBe("");
    expect(isActiveTraffic({})).toBe(true);
    expect(isActiveTraffic({ expiresAt: new Date(Date.now() + 60_000) })).toBe(true);
    expect(isActiveTraffic({ expiresAt: new Date(Date.now() - 60_000) })).toBe(false);
  });
});

describe("role helpers", () => {
  it("normalizes custom claims and checks required roles", () => {
    expect(normalizeRoles({ role: "police", admin: true })).toEqual(["admin", "police"]);
    expect(normalizeRoles({ roles: ["parkingAdmin", "parkingAdmin"] })).toEqual([
      "parkingAdmin",
    ]);
    expect(hasAnyRole(["police"], ["police"])).toBe(true);
    expect(hasAnyRole(["admin"], ["police"])).toBe(true);
    expect(hasAnyRole([], ["police"])).toBe(false);
  });
});

describe("parking helpers", () => {
  it("creates stable parking IDs and display names", () => {
    expect(parkingIdFromName("Central Bus Stand – Shivaji Chowk")).toBe(
      "central-bus-stand-shivaji-chowk"
    );
    expect(parkingIdFromName("")).toBe("unknown-parking");
    expect(parkingDisplayName("central-bus-stand")).toBe("Central Bus Stand");
  });
});

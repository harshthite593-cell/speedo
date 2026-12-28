import { describe, expect, it } from "vitest";
import {
  CROWD_KINDS,
  crowdReportWeight,
  crowdSeverityWeight,
  crowdSignalForPlace,
  crowdStatus,
  isActiveCrowdReport,
  isValidCrowdNote,
  normalizeCrowdDuration,
  normalizeCrowdKind,
  normalizeCrowdSeverity,
} from "./crowd";

describe("crowd report helpers", () => {
  const now = new Date("2026-12-14T17:30:00.000Z");
  const soon = new Date(now.getTime() + 30 * 60 * 1000);

  it("normalizes kinds, severities, and durations", () => {
    expect(normalizeCrowdKind(" JAM ")).toBe("jam");
    expect(normalizeCrowdKind("volcano")).toBe("");
    expect(CROWD_KINDS).toContain("jam");
    expect(normalizeCrowdSeverity("High")).toBe("high");
    expect(normalizeCrowdSeverity("extreme")).toBe("");
    expect(normalizeCrowdDuration(30)).toBe(30);
    expect(normalizeCrowdDuration(10)).toBe(0);
    expect(normalizeCrowdDuration(1440)).toBe(0);
    expect(normalizeCrowdDuration(360)).toBe(360);
    expect(normalizeCrowdDuration("abc")).toBe(0);
    expect(isValidCrowdNote("water logging")).toBe(true);
    expect(isValidCrowdNote("x".repeat(201))).toBe(false);
  });

  it("down-weights pending reports and ignores rejected or expired ones", () => {
    const verified = { status: "verified", severity: "high", expiresAt: soon };
    const pending = { status: "pending", severity: "high", expiresAt: soon };
    const rejected = { status: "rejected", severity: "high", expiresAt: soon };
    const expired = { status: "verified", severity: "high", expiresAt: new Date(now.getTime() - 1) };

    expect(crowdReportWeight(verified, now)).toBe(2);
    expect(crowdReportWeight(pending, now)).toBe(1);
    expect(crowdReportWeight(rejected, now)).toBe(0);
    expect(crowdReportWeight(expired, now)).toBe(0);
    expect(isActiveCrowdReport({ status: "unknown" }, now)).toBe(true);
    expect(crowdStatus({})).toBe("pending");
    expect(crowdSeverityWeight("bogus")).toBe(1);
  });

  it("aggregates a per-place signal with a cap and counts", () => {
    const reports = [
      { place: "Saat Rasta", status: "verified", severity: "medium", expiresAt: soon },
      { place: "Saat Rasta", status: "pending", severity: "high", expiresAt: soon },
      { place: "Shivaji Chowk", status: "verified", severity: "high", expiresAt: soon },
    ];
    const saatrastra = crowdSignalForPlace(reports, "Saat Rasta", now);
    expect(saatrastra).toEqual({ signal: 2.5, verifiedCount: 1, pendingCount: 1 });

    const flood = Array.from({ length: 10 }, () => ({
      place: "Saat Rasta",
      status: "verified",
      severity: "high",
      expiresAt: soon,
    }));
    expect(crowdSignalForPlace(flood, "Saat Rasta", now).signal).toBe(4);
    expect(crowdSignalForPlace(reports, "Missing Place", now).signal).toBe(0);
  });
});

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ai = require("./core.cjs");
const llm = require("./llm.cjs");

describe("AI command parsing", () => {
  it("maps spoken aliases to fixed places", () => {
    expect(ai.canonicalPlace("satrasta")).toBe("Saat Rasta");
    expect(ai.canonicalPlace("shivaji chowk")).toBe("Shivaji Chowk");
    expect(ai.canonicalPlace("central bus stand")).toBe("Central Bus Stand Shivaji Chowk");
    expect(ai.canonicalPlace("unknown planet")).toBeNull();
  });

  it("parses English, Hinglish, and typo booking commands", () => {
    expect(
      ai.parseAiCommand("I want to book the ride form the Shivaji Chowk to satrasta")
    ).toMatchObject({
      intent: "book_ride",
      startArea: "Shivaji Chowk",
      endArea: "Saat Rasta",
    });
    expect(
      ai.parseAiCommand("Shivaji Chowk se Saat Rasta tak ride book karo")
    ).toMatchObject({
      intent: "book_ride",
      startArea: "Shivaji Chowk",
      endArea: "Saat Rasta",
    });
  });

  it("recognizes confirm, cancel, and safety commands", () => {
    expect(ai.parseAiCommand("yes book it")).toMatchObject({ intent: "confirm", confirm: true });
    expect(ai.parseAiCommand("नाही, रद्द करा")).toMatchObject({ intent: "cancel", cancel: true });
    expect(ai.parseAiCommand("Accident near Saat Rasta, help")).toMatchObject({ intent: "safety" });
    expect(ai.parseAiCommand("help me book a ride").intent).not.toBe("safety");
  });

  it("validates untrusted LLM output", () => {
    expect(llm.extractJson('```json\n{"intent":"book_ride"}\n```')).toEqual({ intent: "book_ride" });
    expect(llm.extractJson("not json")).toBeNull();
    expect(
      ai.validateAiCommand({
        intent: "book_ride",
        startArea: "satrasta",
        endArea: "Shivaji Chowk",
      })
    ).toMatchObject({
      intent: "book_ride",
      startArea: "Saat Rasta",
      endArea: "Shivaji Chowk",
      source: "llm",
    });
    expect(ai.validateAiCommand({ intent: "delete_database" })).toMatchObject({
      intent: "unknown",
    });
  });
});

describe("AI demand and ranking", () => {
  const now = new Date("2026-12-14T17:30:00.000Z");

  function rawData() {
    const start = new Date(now.getTime() + 30 * 60 * 1000);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    return {
      routes: [
        {
          id: "r1",
          riderId: "rider1",
          startArea: "Shivaji Chowk",
          endArea: "Saat Rasta",
          status: "active",
          seatsAvailable: 2,
          charge: 120,
          timeWindowStart: start,
          timeWindowEnd: end,
        },
        {
          id: "r2",
          riderId: "rider2",
          startArea: "Shivaji Chowk",
          endArea: "Saat Rasta",
          status: "active",
          seatsAvailable: 1,
          charge: 200,
          timeWindowStart: start,
          timeWindowEnd: end,
        },
      ],
      rideRequests: Array.from({ length: 6 }, (_, index) => ({
        id: `q${index}`,
        routeId: "r1",
        startArea: "Shivaji Chowk",
        endArea: "Saat Rasta",
        desiredTime: new Date(start.getTime() + index * 60 * 1000),
        status: "completed",
      })),
      trafficUpdates: [
        {
          hotspot: "Shivaji Chowk",
          place: "Shivaji Chowk",
          expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
        },
      ],
      parkingRecords: [
        { place: "Shivaji Chowk", totalSlots: 20, occupiedSlots: 17 },
      ],
      riderProfiles: [
        { id: "rider1", name: "Asha", ratingAvg: 4.8, vehicleRegNo: "MH13AB1234" },
        { id: "rider2", name: "Ravi", ratingAvg: 4.1, vehicleRegNo: "MH13CD5678" },
      ],
    };
  }

  it("builds a demand response with insights, traffic, parking, and a route catalog", () => {
    const response = ai.buildDemandResponse(rawData(), { now, source: "live" });
    expect(response.source).toBe("live");
    expect(response.insights.length).toBeGreaterThan(0);
    expect(response.routeCatalog).toHaveLength(2);
    expect(response.trafficSummary.activeCount).toBe(1);
    expect(response.parkingForecast[0].occupancyPct).toBe(85);
    expect(response.kpis.hotspots).toBe(ai.TRAFFIC_HOTSPOTS.length);
  });

  it("ranks cheaper, better-rated routes first and explains the score", () => {
    const ranked = ai.rankRoutes({ ...rawData(), now });
    expect(ranked[0].id).toBe("r1");
    expect(ranked[0].aiScore).toBeGreaterThan(ranked[1].aiScore);
    expect(ranked[0].aiReasons.join(" ")).toContain("Fare");
    expect(ranked[0].aiExplanation).toContain("Rider rating");
  });

  it("simulates rush hour without writing data", () => {
    const raw = ai.buildSimulationData("rush", now);
    const response = ai.buildDemandResponse(raw, { now, source: "simulation", scenario: "rush" });
    expect(response.scenario).toBe("rush");
    expect(response.source).toBe("simulation");
    expect(response.trafficSummary.activeCount).toBeGreaterThan(0);
    expect(response.crowdSummary.activeCount).toBeGreaterThan(0);
    expect(response.insights.some((insight) => insight.gap > 0)).toBe(true);
  });

  it("boosts demand for verified crowd reports, down-weights pending ones, and explains it", () => {
    const baseline = ai.buildDemandResponse(rawData(), { now, source: "live" });
    const expiresSoon = new Date(now.getTime() + 30 * 60 * 1000);
    const withCrowd = ai.buildDemandResponse(
      {
        ...rawData(),
        crowdReports: [
          { place: "Shivaji Chowk", kind: "jam", severity: "high", status: "verified", expiresAt: expiresSoon },
          { place: "Shivaji Chowk", kind: "jam", severity: "high", status: "pending", expiresAt: expiresSoon },
          { place: "Shivaji Chowk", kind: "jam", severity: "high", status: "rejected", expiresAt: expiresSoon },
          { place: "Saat Rasta", kind: "jam", severity: "medium", status: "verified", expiresAt: new Date(now.getTime() - 1000) },
        ],
      },
      { now, source: "live" }
    );

    const before = new Map(
      baseline.insights
        .filter((insight) => insight.hotspot === "Shivaji Chowk")
        .map((insight) => [insight.timeBucket, insight])
    );
    const after = withCrowd.insights.filter((insight) => insight.hotspot === "Shivaji Chowk");
    expect(after.length).toBe(before.size);
    for (const insight of after) {
      // high verified (2) + high pending at half weight (1) = +3; rejected and expired never count.
      expect(insight.demandScore).toBe(before.get(insight.timeBucket).demandScore + 3);
      expect(insight.reasons.join(" ")).toContain("verified community report");
    }
    expect(withCrowd.crowdSummary.verifiedCount).toBe(1);
    expect(withCrowd.crowdSummary.pendingCount).toBe(1);
    expect(withCrowd.crowdSummary.topKinds[0]).toEqual({ kind: "jam", count: 2 });
    expect(withCrowd.modelVersion).toBe("speedo-ai-dispatcher-v2");
  });

  it("detects high-severity safety signals but ignores ordinary help phrasing", () => {
    expect(ai.detectSafetySignal("There was an accident").triggered).toBe(true);
    expect(ai.detectSafetySignal("help me book a ride").triggered).toBe(false);
    expect(ai.detectSafetySignal("everything is fine").triggered).toBe(false);
  });
});

import { createRequire } from "node:module";
import request from "supertest";
const require = createRequire(import.meta.url);
const { historicalEta, errorMetrics } = require("./evaluation.cjs");
const { app } = require("../server.cjs");
const from = "Shivaji Chowk", to = "Saat Rasta";
const trip = minutes => ({ status: "completed", startArea: from, endArea: to, startedAt: new Date("2026-01-01T00:00:00Z"), endedAt: new Date(Date.parse("2026-01-01T00:00:00Z") + minutes * 60000) });
describe("historical ETA", () => {
  it("requires canonical, distinct locations", () => {
    expect(historicalEta([], "anything", to).error).toBeTruthy();
    expect(historicalEta([], to, to).error).toBeTruthy();
  });
  it("withholds estimates below five valid completed rides", () => {
    expect(historicalEta([trip(10), trip(10), trip(10), trip(10), trip(500)], from, to)).toEqual({ available: false, minimumSamples: 5 });
  });
  it("uses the median only for the requested route and filters invalid durations", () => {
    const rows = [8, 12, 15, 20, 100].map(trip);
    rows.push({ ...trip(30), startArea: to }, { ...trip(20), status: "accepted" });
    expect(historicalEta(rows, from, to)).toMatchObject({ available: true, minutes: 15, sampleSize: 5 });
  });
  it("validates the public endpoint", async () => {
    expect((await request(app).get("/api/ai/eta?from=unknown&to=Saat%20Rasta")).status).toBe(400);
  });
});
describe("measurement transparency", () => {
  it("calculates actual absolute error and signed bias, not fake percentages", () => {
    expect(errorMetrics([{ actual: 3, predicted: 5 }, { actual: 5, predicted: 4 }])).toEqual({ count: 2, mae: 1.5, bias: 0.5 });
    expect(errorMetrics([])).toEqual({ count: 0, mae: null, bias: null });
  });
  it("labels the example synthetic and does not claim real metrics", async () => {
    const r = await request(app).get("/api/ai/evaluation");
    expect(r.body).toMatchObject({ source: "synthetic_example", productionMetricsAvailable: false, metrics: { count: 4 } });
  });
});

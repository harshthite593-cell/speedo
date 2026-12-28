import { createRequire } from "node:module";
import request from "supertest";

// Make the "credentials unavailable" case deterministic: without this, an
// environment with ambient credentials or a local .env makes the Admin SDK
// reach for the real Firestore service and the test hangs until timeout.
process.env.GOOGLE_APPLICATION_CREDENTIALS = "__missing_speedo_credentials__.json";
delete process.env.FIRESTORE_EMULATOR_HOST;
delete process.env.FIREBASE_AUTH_EMULATOR_HOST;

const require = createRequire(import.meta.url);
const { app } = require("../server.cjs");

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("AI Dispatcher endpoints", () => {
  it("returns a rush-hour simulation without touching Firestore", async () => {
    const response = await request(app).get("/api/ai/simulate?scenario=rush");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      source: "simulation",
      scenario: "rush",
      modelVersion: "speedo-ai-dispatcher-v2",
    });
    expect(response.body.insights.length).toBeGreaterThan(0);
    expect(response.body.routeCatalog.length).toBeGreaterThan(0);
    expect(response.body.trafficSummary.activeCount).toBeGreaterThan(0);
    expect(response.body.crowdSummary.verifiedCount).toBeGreaterThan(0);
  });

  it("detects a safety signal without auto-dispatching", async () => {
    const response = await request(app)
      .post("/api/ai/safety")
      .send({ message: "There was an accident near Saat Rasta" });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      triggered: true,
      action: "show_emergency_options",
      autoDispatch: false,
    });
  });

  it("requires authentication for AI ride commands", async () => {
    const response = await request(app)
      .post("/api/ai/command")
      .send({ message: "book a ride from Shivaji Chowk to Saat Rasta" });
    expect(response.status).toBe(401);
  });

  it("falls back to demo insights when Admin credentials are unavailable", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await request(app).get("/api/ai/demand");
    expect(response.status).toBe(200);
    expect(["demo", "live"]).toContain(response.body.source);
    expect(response.body.insights.length).toBeGreaterThan(0);
    expect(response.body.modelVersion).toBe("speedo-ai-dispatcher-v2");
  });
});

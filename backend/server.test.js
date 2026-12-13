import { createRequire } from "node:module";
import request from "supertest";

const require = createRequire(import.meta.url);
const { app, parkingCache } = require("./server.cjs");

afterEach(() => {
  parkingCache.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Speedo API", () => {
  it("exposes a health check", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ ok: true, service: "speedo-api" });
  });

  it("serves cached parking data without calling Overpass", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    parkingCache.set("solapur-parking", {
      data: { elements: [{ id: 1, lat: 17.66, lon: 75.9 }] },
      storedAt: Date.now(),
    });

    const response = await request(app).get("/api/parking");
    expect(response.status).toBe(200);
    expect(response.body.elements).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 when every Overpass endpoint fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline"))
    );

    const response = await request(app).get("/api/parking");
    expect(response.status).toBe(502);
    expect(response.body).toHaveProperty("error");
  });

  it("requires Firebase authentication for the AI endpoint", async () => {
    const response = await request(app)
      .post("/api/speedo-ai-text")
      .send({ message: "hello" });
    expect(response.status).toBe(401);
  });

  it("requires Firebase authentication for ratings", async () => {
    const response = await request(app)
      .post("/api/ratings")
      .send({ requestId: "req1", rating: 5 });
    expect(response.status).toBe(401);
  });

  it("returns a JSON 404 for unknown API routes", async () => {
    const response = await request(app).get("/api/does-not-exist");
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: "Not found." });
  });
});

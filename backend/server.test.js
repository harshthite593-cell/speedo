import { createRequire } from "node:module";
import request from "supertest";

const require = createRequire(import.meta.url);
const { app, parkingCache } = require("./server.cjs");

afterEach(() => {
  parkingCache.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  delete app.locals.createPoliceCustomToken;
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

  it("falls back to the curated city parking list when Overpass is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const response = await request(app).get("/api/parking");
    expect(response.status).toBe(200);
    expect(response.body.source).toBe("catalog");
    expect(response.body.elements.length).toBeGreaterThan(0);
    expect(response.body.elements[0]).toEqual(
      expect.objectContaining({ lat: expect.any(Number), lon: expect.any(Number) })
    );
  });

  it("returns 502 when every Overpass endpoint fails outside Solapur", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline"))
    );

    const response = await request(app)
      .get("/api/parking")
      .query({ lat: 19.076, lon: 72.8777 });
    expect(response.status).toBe(502);
    expect(response.body).toHaveProperty("error");
  });

  it("queries parking around the requested location and radius", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          elements: [
            { id: 10, type: "way", center: { lat: 18.52, lon: 73.85 }, tags: { name: "Nearby lot" } },
          ],
        }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await request(app)
      .get("/api/parking")
      .query({ lat: 18.5204, lon: 73.8567, radius: 1500 });
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    const queryText = decodeURIComponent(String(options.body).replace(/^data=/, ""));
    expect(queryText).toContain("around:1500, 18.5204, 73.8567");
    expect(response.body.elements).toEqual([
      expect.objectContaining({ id: 10, lat: 18.52, lon: 73.85 }),
    ]);
  });

  it("rejects invalid coordinates", async () => {
    const response = await request(app).get("/api/parking").query({ lat: 200, lon: 75 });
    expect(response.status).toBe(400);
  });

  it("requires Firebase authentication to prepare a parking lot", async () => {
    const response = await request(app)
      .post("/api/parking/lots/saat-rasta/prepare")
      .send({ name: "Saat Rasta Parking" });
    expect(response.status).toBe(401);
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

describe("Police service login", () => {
  const login = (body) => request(app).post("/api/police/login").send(body);

  function stubConfigured() {
    vi.stubEnv("POLICE_PASSWORD", "police123");
    vi.stubEnv("POLICE_AUTH_UID", "police-account");
  }

  it("validates the request body", async () => {
    expect((await login({})).status).toBe(400);
    expect((await login({ policeId: "", password: "x" })).status).toBe(400);
    expect((await login({ policeId: "ab", password: "police123" })).status).toBe(400);
    expect((await login({ policeId: "PC-1234", password: "" })).status).toBe(400);
    expect(
      (await login({ policeId: "PC-1234", password: "x".repeat(129) })).status
    ).toBe(400);
  });

  it("returns 503 when the police login is not configured", async () => {
    vi.stubEnv("POLICE_PASSWORD", "");
    vi.stubEnv("POLICE_AUTH_UID", "");
    const response = await login({
      policeId: "PC-1234",
      password: "police123",
    });
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      error: "Police sign-in is not configured on this server.",
    });
  });

  it("rejects a wrong password without touching Firebase", async () => {
    stubConfigured();
    expect(
      (await login({ policeId: "PC-1234", password: "wrong-pass" })).status
    ).toBe(401);
  });

  it("accepts any officer ID with the shared password and mints the token", async () => {
    stubConfigured();
    const mint = vi.fn().mockResolvedValue("custom-token-abc");
    app.locals.createPoliceCustomToken = mint;

    for (const policeId of ["PC-1234", "OFF 77/MR", "solapur-traffic-9"]) {
      const response = await login({ policeId, password: "police123" });
      expect(response.status).toBe(200);
      expect(response.body.customToken).toBe("custom-token-abc");
      expect(response.body.policeId).toBe(policeId);
    }
    expect(mint).toHaveBeenCalledWith("police-account", {
      purpose: "police-service-login",
      policeId: "solapur-traffic-9",
    });
  });
});

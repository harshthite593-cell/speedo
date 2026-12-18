import { createRequire } from "node:module";
import request from "supertest";
const require = createRequire(import.meta.url);
const { issueCode, verifyCode, CODE_LIFETIME_MS } = require("./ride-security.cjs");
const share = require("./live-share.cjs");
const { app } = require("./server.cjs");

// A transactional in-memory adapter exercises the same reads/writes without Firebase credentials.
function fakeDb(initial = {}) {
  const records = new Map(Object.entries(initial));
  function ref(key) { return { key, async get() { return snapshot(key); } }; }
  function snapshot(key) {
    const data = records.get(key);
    return { exists: data !== undefined, data: () => data };
  }
  const convert = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v instanceof Date ? { toMillis: () => v.getTime() } : v]));
  return {
    records,
    collection: name => ({ doc: id => ref(`${name}/${id}`) }),
    async runTransaction(fn) {
      const writes = [];
      const tx = {
        get: async r => snapshot(r.key),
        set: (r, v) => writes.push(() => records.set(r.key, convert(v))),
        update: (r, v) => writes.push(() => records.set(r.key, { ...records.get(r.key), ...convert(v) })),
        delete: r => writes.push(() => records.delete(r.key)),
      };
      const result = await fn(tx);
      writes.forEach(write => write());
      return result;
    },
  };
}
const fv = { serverTimestamp: () => "server-time" };
const ride = { passengerId: "passenger", riderId: "rider", routeId: "route", status: "accepted" };

describe("ride verification", () => {
  it("limits access to the passenger and checks the rider before advancing", async () => {
    const db = fakeDb({ "rideRequests/ride": ride });
    expect((await issueCode(db, "other", "ride")).status).toBe(404);
    const code = await issueCode(db, "passenger", "ride", 1000);
    expect(code.code).toMatch(/^\d{6}$/);
    expect((await verifyCode(db, fv, "other", "ride", code.code, 1001)).status).toBe(404);
    expect((await verifyCode(db, fv, "rider", "ride", code.code, 1001)).status).toBe("in_progress");
    expect((await verifyCode(db, fv, "rider", "ride", code.code, 1002)).status).toBe(409);
    const end = await issueCode(db, "passenger", "ride", 1003);
    expect(end.phase).toBe("end");
    expect((await verifyCode(db, fv, "rider", "ride", end.code, 1004)).status).toBe("completed");
    expect(db.records.get("rideRequestLocks/route_passenger").activeRequestId).toBe("");
  });
  it("does not reset failed attempts when a passenger reopens the code", async () => {
    const db = fakeDb({ "rideRequests/ride": ride });
    const { code } = await issueCode(db, "passenger", "ride", 1000);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let n = 0; n < 5; n++) await verifyCode(db, fv, "rider", "ride", wrong, 1001);
    expect((await issueCode(db, "passenger", "ride", 1002)).status).toBe(429);
    expect((await verifyCode(db, fv, "rider", "ride", code, 1002)).status).toBe(429);
    expect((await issueCode(db, "passenger", "ride", 1000 + CODE_LIFETIME_MS)).phase).toBe("start");
  });
  it("rejects expired codes and protects the endpoints", async () => {
    const db = fakeDb({ "rideRequests/ride": ride });
    const { code } = await issueCode(db, "passenger", "ride", 1);
    expect((await verifyCode(db, fv, "rider", "ride", code, CODE_LIFETIME_MS + 1)).status).toBe(409);
    expect((await request(app).post("/api/rides/ride/code")).status).toBe(401);
    expect((await request(app).post("/api/rides/ride/verify-code").send({ code })).status).toBe(401);
  });
});

describe("live location consent", () => {
  it("shares only during a ride and revokes access immediately", async () => {
    const db = fakeDb({ "rideRequests/ride": { ...ride, status: "in_progress" } });
    expect(await share.createShare(db, "other", "ride", 1000)).toBeNull();
    const result = await share.createShare(db, "passenger", "ride", 1000);
    expect(result.token).toMatch(/^[0-9a-f]{64}$/);
    expect(await share.updateShare(db, "other", "ride", { lat: 17, lng: 75, accuracy: 5 }, 1001)).toBe(false);
    expect(await share.updateShare(db, "passenger", "ride", { lat: 17, lng: 75, accuracy: 5 }, 1001)).toBe(true);
    expect(await share.viewShare(db, result.token, 1002)).toMatchObject({ lat: 17, lng: 75, accuracy: 5 });
    expect(await share.viewShare(db, result.token, 1000 + share.SHARE_MS)).toBeNull();
    expect(await share.stopShare(db, "other", "ride")).toBe(false);
    expect(await share.stopShare(db, "passenger", "ride")).toBe(true);
    expect(await share.viewShare(db, result.token, 1003)).toBeNull();
  });
  it("replaces old links and deletes the share when a ride ends", async () => {
    const db = fakeDb({ "rideRequests/ride": { ...ride, status: "in_progress" } });
    const first = await share.createShare(db, "passenger", "ride", 1000);
    const second = await share.createShare(db, "passenger", "ride", 1001);
    expect(await share.viewShare(db, first.token, 1002)).toBeNull();
    const code = await issueCode(db, "passenger", "ride", 1003);
    await verifyCode(db, fv, "rider", "ride", code.code, 1004);
    expect(await share.viewShare(db, second.token, 1005)).toBeNull();
    expect([...db.records.keys()].some(key => key.startsWith("rideShares/"))).toBe(false);
  });
});

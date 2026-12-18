import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

describe("offline worker privacy", () => {
  it("only intercepts same-origin navigation and never API requests", () => {
    const listeners = {};
    const self = { location: { origin: "https://speedo.test" }, addEventListener: (type, callback) => { listeners[type] = callback; } };
    runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL, caches: {}, fetch: () => Promise.resolve("network") });
    const api = { request: { mode: "navigate", url: "https://speedo.test/api/rides" }, respondWith: vi.fn() };
    listeners.fetch(api);
    expect(api.respondWith).not.toHaveBeenCalled();
    const other = { request: { mode: "navigate", url: "https://other.test/" }, respondWith: vi.fn() };
    listeners.fetch(other);
    expect(other.respondWith).not.toHaveBeenCalled();
    const asset = { request: { mode: "cors", url: "https://speedo.test/api/ride" }, respondWith: vi.fn() };
    listeners.fetch(asset);
    expect(asset.respondWith).not.toHaveBeenCalled();
    const page = { request: { mode: "navigate", url: "https://speedo.test/passengerpage" }, respondWith: vi.fn() };
    listeners.fetch(page);
    expect(page.respondWith).toHaveBeenCalledOnce();
  });
});

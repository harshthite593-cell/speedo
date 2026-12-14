const mocks = vi.hoisted(() => ({
  collection: vi.fn((_db, name) => ({ name })),
  doc: vi.fn((...args) => {
    if (args.length === 1) return { id: "auto-id", path: "rideRequests/auto-id" };
    const parts = args.slice(1);
    return { id: parts[parts.length - 1], path: parts.join("/") };
  }),
  query: vi.fn((...args) => args),
  where: vi.fn((...args) => args),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => "SERVER_TIMESTAMP"),
  Timestamp: { fromDate: vi.fn((date) => date) },
  transaction: {
    get: vi.fn(),
    set: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("firebase/firestore", () => mocks);
vi.mock("../Firebase", () => ({ db: {} }));

import {
  ACTIVE_RIDE_STATUSES,
  activeRideRequestQuery,
  createRideRequest,
  pendingRideRequestQuery,
  searchRoutes,
  submitRideRating,
  searchVoiceRoutes,
  chooseVoiceDesiredTime,
} from "./rides";

function futureWindow() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(10, 0, 0, 0);
  const end = new Date(start);
  end.setHours(12, 0, 0, 0);
  const desired = new Date(start);
  desired.setHours(11, 0, 0, 0);
  return { start, end, desired };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.runTransaction.mockImplementation(async (_db, callback) =>
    callback(mocks.transaction)
  );
  mocks.transaction.get.mockResolvedValue({ exists: () => false });
  mocks.getDocs.mockResolvedValue({ docs: [] });
  mocks.getDoc.mockResolvedValue({ exists: () => false });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ride queries", () => {
  it("constrains active requests to the passenger and active statuses", () => {
    activeRideRequestQuery("passenger1");
    expect(mocks.where).toHaveBeenCalledWith("passengerId", "==", "passenger1");
    expect(mocks.where).toHaveBeenCalledWith("status", "in", ACTIVE_RIDE_STATUSES);
  });

  it("constrains pending requests to the rider", () => {
    pendingRideRequestQuery("rider1");
    expect(mocks.where).toHaveBeenCalledWith("riderId", "==", "rider1");
    expect(mocks.where).toHaveBeenCalledWith("status", "==", "pending");
  });
});

describe("searchRoutes", () => {
  it("filters active routes and enriches them with public rider profiles", async () => {
    const { start, end, desired } = futureWindow();
    mocks.getDocs.mockResolvedValue({
      docs: [
        {
          id: "route1",
          data: () => ({
            riderId: "rider1",
            startArea: "A",
            endArea: "B",
            status: "active",
            seatsAvailable: 2,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        },
        {
          id: "route2",
          data: () => ({
            riderId: "rider2",
            startArea: "A",
            endArea: "B",
            status: "active",
            seatsAvailable: 0,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        },
      ],
    });
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ name: "Alice", vehicleRegNo: "MH13AB1234", ratingAvg: 4.5 }),
    });

    const routes = await searchRoutes({
      startArea: "A",
      endArea: "B",
      desiredTime: desired,
    });
    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({
      id: "route1",
      riderName: "Alice",
      vehicleRegNo: "MH13AB1234",
      riderRatingAvg: 4.5,
    });
  });
});

describe("voice ride search", () => {
  it("returns only available future routes sorted by charge", async () => {
    const { start, end } = futureWindow();
    const pastStart = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const pastEnd = new Date(Date.now() - 24 * 60 * 60 * 1000);
    mocks.getDocs.mockResolvedValue({
      docs: [
        {
          id: "expensive",
          data: () => ({
            riderId: "rider1",
            startArea: "Shivaji Chowk",
            endArea: "Saat Rasta",
            status: "active",
            seatsAvailable: 2,
            charge: 180,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        },
        {
          id: "cheap",
          data: () => ({
            riderId: "rider2",
            startArea: "Shivaji Chowk",
            endArea: "Saat Rasta",
            status: "active",
            seatsAvailable: 1,
            charge: 120,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        },
        {
          id: "past",
          data: () => ({
            riderId: "rider3",
            startArea: "Shivaji Chowk",
            endArea: "Saat Rasta",
            status: "active",
            seatsAvailable: 4,
            charge: 50,
            timeWindowStart: pastStart,
            timeWindowEnd: pastEnd,
          }),
        },
        {
          id: "full",
          data: () => ({
            riderId: "rider4",
            startArea: "Shivaji Chowk",
            endArea: "Saat Rasta",
            status: "active",
            seatsAvailable: 0,
            charge: 10,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        },
      ],
    });
    mocks.getDoc.mockResolvedValue({ exists: () => false });

    const routes = await searchVoiceRoutes({
      startArea: "Shivaji Chowk",
      endArea: "Saat Rasta",
    });
    expect(routes.map((route) => route.id)).toEqual(["cheap", "expensive"]);
    expect(mocks.where).toHaveBeenCalledWith("startArea", "==", "Shivaji Chowk");
    expect(mocks.where).toHaveBeenCalledWith("endArea", "==", "Saat Rasta");
    expect(mocks.where).toHaveBeenCalledWith("status", "==", "active");
  });

  it("chooses a desired time inside the route window", () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60 * 60 * 1000);
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    const chosen = chooseVoiceDesiredTime({ timeWindowStart: start, timeWindowEnd: end });
    expect(chosen.getTime()).toBeGreaterThanOrEqual(start.getTime());
    expect(chosen.getTime()).toBeLessThanOrEqual(end.getTime());
  });
});

describe("createRideRequest transaction", () => {
  it("writes a pending request and a per-route lock atomically", async () => {
    const { start, end, desired } = futureWindow();
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "routes/route1") {
        return {
          exists: () => true,
          data: () => ({
            riderId: "rider1",
            status: "active",
            seatsAvailable: 3,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        };
      }
      return { exists: () => false };
    });

    const id = await createRideRequest({
      route: { id: "route1" },
      passengerId: "passenger1",
      desiredTime: desired,
    });

    expect(id).toBe("auto-id");
    expect(mocks.transaction.set).toHaveBeenCalledTimes(2);
    const [requestRef, requestData] = mocks.transaction.set.mock.calls[0];
    expect(requestRef.id).toBe("auto-id");
    expect(requestData).toMatchObject({
      routeId: "route1",
      riderId: "rider1",
      passengerId: "passenger1",
      status: "pending",
    });
    const [lockRef, lockData] = mocks.transaction.set.mock.calls[1];
    expect(lockRef.path).toBe("rideRequestLocks/route1_passenger1");
    expect(lockData).toMatchObject({
      routeId: "route1",
      passengerId: "passenger1",
      activeRequestId: "auto-id",
    });
  });

  it("rejects a second active request for the same route", async () => {
    const { start, end, desired } = futureWindow();
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "routes/route1") {
        return {
          exists: () => true,
          data: () => ({
            riderId: "rider1",
            status: "active",
            seatsAvailable: 3,
            timeWindowStart: start,
            timeWindowEnd: end,
          }),
        };
      }
      if (ref.path === "rideRequestLocks/route1_passenger1") {
        return {
          exists: () => true,
          data: () => ({ activeRequestId: "old-request" }),
        };
      }
      if (ref.path === "rideRequests/old-request") {
        return { exists: () => true, data: () => ({ status: "pending" }) };
      }
      return { exists: () => false };
    });

    await expect(
      createRideRequest({
        route: { id: "route1" },
        passengerId: "passenger1",
        desiredTime: desired,
      })
    ).rejects.toThrow("REQUEST_EXISTS");
    expect(mocks.transaction.set).not.toHaveBeenCalled();
  });
});

describe("submitRideRating", () => {
  it("sends an authenticated request to the server-only rating endpoint", async () => {
    const getIdToken = vi.fn().mockResolvedValue("id-token");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, ratingAvg: 5 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await submitRideRating({
      requestId: "req1",
      rating: 5,
      getIdToken,
    });

    expect(result).toMatchObject({ ok: true, ratingAvg: 5 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ratings",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer id-token",
        }),
        body: JSON.stringify({ requestId: "req1", rating: 5 }),
      })
    );
  });

  it("surfaces server validation errors", async () => {
    const getIdToken = vi.fn().mockResolvedValue("id-token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Already rated." }),
      })
    );

    await expect(
      submitRideRating({ requestId: "req1", rating: 5, getIdToken })
    ).rejects.toThrow("Already rated.");
  });
});

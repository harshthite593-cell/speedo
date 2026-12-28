const mocks = vi.hoisted(() => ({
  collection: vi.fn((_db, name) => ({ name })),
  doc: vi.fn((...args) => {
    if (args.length === 1) return { id: "auto-id", path: "vehicles/auto-id" };
    const parts = args.slice(1);
    return { id: parts[parts.length - 1], path: parts.join("/") };
  }),
  query: vi.fn((...args) => args),
  where: vi.fn((...args) => args),
  orderBy: vi.fn((...args) => args),
  getDocs: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => "SERVER_TIMESTAMP"),
  transaction: {
    get: vi.fn(),
    set: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("firebase/firestore", () => mocks);
vi.mock("../Firebase", () => ({ db: {} }));

import {
  addSlot,
  getSlots,
  getVehicles,
  parkVehicle,
  prepareParkingLot,
  releaseVehicle,
} from "./parking";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.runTransaction.mockImplementation(async (_db, callback) =>
    callback(mocks.transaction)
  );
  mocks.transaction.get.mockResolvedValue({ exists: () => false });
  mocks.getDocs.mockResolvedValue({ docs: [] });
});

describe("parking reads", () => {
  it("loads slots in slot-number order", async () => {
    mocks.getDocs.mockResolvedValue({
      docs: [
        { id: "slot2", data: () => ({ slotNumber: "A-2", status: "vacant" }) },
        { id: "slot1", data: () => ({ slotNumber: "A-1", status: "occupied" }) },
      ],
    });
    const slots = await getSlots("parking-1");
    expect(mocks.where).toHaveBeenCalledWith("parkingId", "==", "parking-1");
    expect(mocks.orderBy).toHaveBeenCalledWith("slotNumber");
    expect(slots.map((slot) => slot.slotNumber)).toEqual(["A-2", "A-1"]);
  });

  it("loads vehicles newest first", async () => {
    const older = new Date("2026-01-01T10:00:00Z");
    const newer = new Date("2026-01-02T10:00:00Z");
    mocks.getDocs.mockResolvedValue({
      docs: [
        { id: "v1", data: () => ({ vehicleNumber: "OLD", createdAt: older }) },
        { id: "v2", data: () => ({ vehicleNumber: "NEW", createdAt: newer }) },
      ],
    });
    const vehicles = await getVehicles("parking-1");
    expect(vehicles.map((vehicle) => vehicle.vehicleNumber)).toEqual(["NEW", "OLD"]);
  });
});

describe("slot creation", () => {
  it("creates a deterministic vacant slot document", async () => {
    const slot = await addSlot({ parkingId: "parking-1", slotNumber: "a-12" });
    expect(slot.id).toBe("parking-1_A-12");
    expect(mocks.transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ path: "slots/parking-1_A-12" }),
      expect.objectContaining({
        parkingId: "parking-1",
        slotNumber: "A-12",
        status: "vacant",
      })
    );
  });

  it("rejects duplicate slot numbers", async () => {
    mocks.transaction.get.mockResolvedValue({ exists: () => true });
    await expect(
      addSlot({ parkingId: "parking-1", slotNumber: "A-12" })
    ).rejects.toThrow("SLOT_EXISTS");
    expect(mocks.transaction.set).not.toHaveBeenCalled();
  });
});

describe("parking transactions", () => {
  it("parks a vehicle and marks the slot occupied atomically", async () => {
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "slots/parking-1_A-12") {
        return { exists: () => true, data: () => ({ status: "vacant" }) };
      }
      return { exists: () => false };
    });

    const vehicle = await parkVehicle({
      parkingId: "parking-1",
      vehicleNumber: "MH13AB1234",
      ownerName: "Alice",
      slotNumber: "A-12",
    });

    expect(vehicle.id).toBe("auto-id");
    expect(mocks.transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ id: "auto-id" }),
      expect.objectContaining({ status: "parked", selectedSlot: "A-12" })
    );
    expect(mocks.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: "slots/parking-1_A-12" }),
      expect.objectContaining({ status: "occupied", currentVehicleId: "auto-id" })
    );
  });

  it("does not double-book an occupied slot", async () => {
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "slots/parking-1_A-12") {
        return { exists: () => true, data: () => ({ status: "occupied" }) };
      }
      return { exists: () => false };
    });

    await expect(
      parkVehicle({
        parkingId: "parking-1",
        vehicleNumber: "MH13AB1234",
        ownerName: "Alice",
        slotNumber: "A-12",
      })
    ).rejects.toThrow("SLOT_OCCUPIED");
    expect(mocks.transaction.set).not.toHaveBeenCalled();
    expect(mocks.transaction.update).not.toHaveBeenCalled();
  });

  it("releases a vehicle and frees its slot", async () => {
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "vehicles/v1") {
        return {
          exists: () => true,
          data: () => ({
            parkingId: "parking-1",
            selectedSlot: "A-12",
            status: "parked",
          }),
        };
      }
      if (ref.path === "slots/parking-1_A-12") {
        return { exists: () => true, data: () => ({ status: "occupied" }) };
      }
      return { exists: () => false };
    });

    await releaseVehicle("v1");
    expect(mocks.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: "vehicles/v1" }),
      expect.objectContaining({ status: "left" })
    );
    expect(mocks.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: "slots/parking-1_A-12" }),
      expect.objectContaining({ status: "vacant", currentVehicleId: "" })
    );
  });

  it("is idempotent for a vehicle that already left", async () => {
    mocks.transaction.get.mockResolvedValue({
      exists: () => true,
      data: () => ({
        parkingId: "parking-1",
        selectedSlot: "A-12",
        status: "left",
      }),
    });

    await releaseVehicle("v1");
    expect(mocks.transaction.get).toHaveBeenCalledTimes(1);
    expect(mocks.transaction.update).not.toHaveBeenCalled();
  });

  it("stores the owner uid when a driver self-parks", async () => {
    mocks.transaction.get.mockImplementation(async (ref) => {
      if (ref.path === "slots/parking-1_A-1") {
        return { exists: () => true, data: () => ({ status: "vacant" }) };
      }
      return { exists: () => false };
    });

    await parkVehicle({
      parkingId: "parking-1",
      vehicleNumber: "MH13AB1234",
      ownerName: "Alice",
      slotNumber: "A-1",
      ownerUid: "alice",
    });

    expect(mocks.transaction.set).toHaveBeenCalledWith(
      expect.objectContaining({ id: "auto-id" }),
      expect.objectContaining({ ownerUid: "alice", status: "parked" })
    );
  });
});

describe("parking lot preparation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks the API to provision slots for an empty lot", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ parkingId: "saat-rasta", createdSlots: 6 }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await prepareParkingLot("saat-rasta", {
      name: "Saat Rasta Parking",
      totalSlots: 6,
      getIdToken: async () => "token-123",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/parking/lots/saat-rasta/prepare",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer token-123" }),
      })
    );
    expect(result.createdSlots).toBe(6);
  });

  it("requires a signed-in user token", async () => {
    await expect(prepareParkingLot("saat-rasta", { getIdToken: async () => "" }))
      .rejects.toThrow("Authentication required.");
  });
});

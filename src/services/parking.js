import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../Firebase";
import { normalizeSlotNumber } from "../utils/validation";
import { toDate } from "../utils/dates";

function slotDocId(parkingId, slotNumber) {
  return `${parkingId}_${normalizeSlotNumber(slotNumber)}`;
}

export async function getSlots(parkingId) {
  if (!parkingId) return [];
  const slotsQuery = query(
    collection(db, "slots"),
    where("parkingId", "==", parkingId),
    orderBy("slotNumber")
  );
  const snapshot = await getDocs(slotsQuery);
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function getVehicles(parkingId) {
  if (!parkingId) return [];
  const vehiclesQuery = query(
    collection(db, "vehicles"),
    where("parkingId", "==", parkingId)
  );
  const snapshot = await getDocs(vehiclesQuery);
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
}

export async function addSlot({ parkingId, slotNumber }) {
  const normalized = normalizeSlotNumber(slotNumber);
  if (!parkingId || !normalized) throw new Error("INVALID_SLOT");

  const slotRef = doc(db, "slots", slotDocId(parkingId, normalized));
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(slotRef);
    if (snapshot.exists()) throw new Error("SLOT_EXISTS");

    const data = {
      parkingId,
      slotNumber: normalized,
      status: "vacant",
      currentVehicleId: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    transaction.set(slotRef, data);
    return { id: slotRef.id, ...data };
  });
}

export async function parkVehicle({ parkingId, vehicleNumber, ownerName, slotNumber, ownerUid }) {
  if (!parkingId || !vehicleNumber || !ownerName || !slotNumber) {
    throw new Error("INVALID_VEHICLE");
  }

  const vehicleRef = doc(collection(db, "vehicles"));
  const slotRef = doc(db, "slots", slotDocId(parkingId, slotNumber));

  return runTransaction(db, async (transaction) => {
    const slotSnap = await transaction.get(slotRef);
    if (!slotSnap.exists()) throw new Error("SLOT_NOT_FOUND");
    if (slotSnap.data().status !== "vacant") throw new Error("SLOT_OCCUPIED");

    const data = {
      parkingId,
      vehicleNumber,
      ownerName,
      selectedSlot: slotNumber,
      status: "parked",
      ...(ownerUid ? { ownerUid } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    transaction.set(vehicleRef, data);
    transaction.update(slotRef, {
      status: "occupied",
      currentVehicleId: vehicleRef.id,
      updatedAt: serverTimestamp(),
    });
    return { id: vehicleRef.id, ...data };
  });
}

export async function prepareParkingLot(parkingId, { name, totalSlots, getIdToken } = {}) {
  if (!parkingId) throw new Error("INVALID_PARKING");
  const token = typeof getIdToken === "function" ? await getIdToken() : "";
  if (!token) throw new Error("Authentication required.");

  const response = await fetch(
    `/api/parking/lots/${encodeURIComponent(parkingId)}/prepare`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, totalSlots }),
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Unable to prepare parking lot.");
  return data;
}

export async function releaseVehicle(vehicleId) {
  const vehicleRef = doc(db, "vehicles", vehicleId);

  await runTransaction(db, async (transaction) => {
    const vehicleSnap = await transaction.get(vehicleRef);
    if (!vehicleSnap.exists()) throw new Error("VEHICLE_NOT_FOUND");
    const vehicle = vehicleSnap.data();
    if (vehicle.status === "left") return;

    const slotRef = doc(
      db,
      "slots",
      slotDocId(vehicle.parkingId, vehicle.selectedSlot)
    );
    const slotSnap = await transaction.get(slotRef);

    transaction.update(vehicleRef, {
      status: "left",
      updatedAt: serverTimestamp(),
    });
    if (slotSnap.exists()) {
      transaction.update(slotRef, {
        status: "vacant",
        currentVehicleId: "",
        updatedAt: serverTimestamp(),
      });
    }
  });
}

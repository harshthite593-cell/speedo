// Firebase Admin SDK access for the AI Dispatcher. All writes are aggregate
// insights or audit metadata; raw ride requests never leave the server.

function toPlain(doc) {
  return { id: doc.id, ...(doc.data() || {}) };
}

async function readCollection(firestore, name, limit = 500) {
  try {
    const snapshot = await firestore.collection(name).limit(limit).get();
    return snapshot.docs.map(toPlain);
  } catch (error) {
    console.warn(`AI snapshot could not read ${name}: ${error.message}`);
    return [];
  }
}

function buildParkingRecords(slots, vehicles) {
  const byPlace = new Map();
  for (const slot of slots || []) {
    const place = slot.parkingId || "Unknown";
    const record = byPlace.get(place) || { place, totalSlots: 0, occupiedSlots: 0 };
    record.totalSlots += 1;
    if (slot.status === "occupied") record.occupiedSlots += 1;
    byPlace.set(place, record);
  }
  for (const vehicle of vehicles || []) {
    if (vehicle.status !== "parked") continue;
    const place = vehicle.parkingId || "Unknown";
    const record = byPlace.get(place) || { place, totalSlots: 0, occupiedSlots: 0 };
    if (record.totalSlots === 0) record.totalSlots = 1;
    record.occupiedSlots += 1;
    byPlace.set(place, record);
  }
  return [...byPlace.values()];
}

async function loadDispatcherData(firestore) {
  const [routes, rideRequests, trafficUpdates, slots, vehicles, riderProfiles] =
    await Promise.all([
      readCollection(firestore, "routes", 400),
      readCollection(firestore, "rideRequests", 800),
      readCollection(firestore, "trafficUpdates", 200),
      readCollection(firestore, "slots", 400),
      readCollection(firestore, "vehicles", 400),
      readCollection(firestore, "riderProfiles", 400),
    ]);

  const routeById = new Map(routes.map((route) => [route.id, route]));
  const enrichedRequests = rideRequests.map((request) => ({
    ...request,
    startArea: request.startArea || routeById.get(request.routeId)?.startArea || "",
    endArea: request.endArea || routeById.get(request.routeId)?.endArea || "",
  }));

  return {
    routes,
    rideRequests: enrichedRequests,
    trafficUpdates,
    parkingRecords: buildParkingRecords(slots, vehicles),
    riderProfiles,
  };
}

function insightDocId(insight) {
  return `${insight.hotspot}_${insight.timeBucket}`
    .replace(/[^A-Za-z0-9_-]/g, "_")
    .slice(0, 140);
}

async function persistInsights(firestore, insights, generatedAt) {
  if (!insights.length) return;
  const batch = firestore.batch();
  for (const insight of insights) {
    const ref = firestore.collection("aiInsights").doc(insightDocId(insight));
    batch.set(
      ref,
      {
        ...insight,
        generatedAt,
        modelVersion: "speedo-ai-dispatcher-v1",
      },
      { merge: true }
    );
  }
  await batch.commit();
}

async function logAiCommand(firestore, { userUid, intent, source, createdAt }) {
  const ref = firestore.collection("aiCommandAudit").doc();
  await ref.set({
    userUid,
    intent,
    source,
    createdAt,
    modelVersion: "speedo-ai-dispatcher-v1",
  });
}

module.exports = {
  loadDispatcherData,
  persistInsights,
  logAiCommand,
  buildParkingRecords,
  insightDocId,
};

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "../Firebase";
import { isWithin, toDate } from "../utils/dates";

export const ACTIVE_RIDE_STATUSES = ["pending", "accepted", "in_progress"];

function lockDocId(routeId, passengerId) {
  return `${routeId}_${passengerId}`;
}

export function activeRideRequestQuery(passengerId) {
  return query(
    collection(db, "rideRequests"),
    where("passengerId", "==", passengerId),
    where("status", "in", ACTIVE_RIDE_STATUSES)
  );
}

export function pendingRideRequestQuery(riderId) {
  return query(
    collection(db, "rideRequests"),
    where("riderId", "==", riderId),
    where("status", "==", "pending")
  );
}

async function enrichRouteWithRider(route) {
  const profileRef = doc(db, "riderProfiles", route.riderId);
  let profile = {};
  try {
    const profileSnap = await getDoc(profileRef);
    profile = profileSnap.exists() ? profileSnap.data() : {};
  } catch {
    profile = {};
  }
  return {
    ...route,
    riderName: profile.name || route.riderName || "Rider",
    vehicleRegNo: profile.vehicleRegNo || "",
    riderRatingAvg: Number(profile.ratingAvg || 0),
  };
}

export async function searchRoutes({ startArea, endArea, desiredTime }) {
  const routesQuery = query(
    collection(db, "routes"),
    where("startArea", "==", startArea),
    where("endArea", "==", endArea),
    where("status", "==", "active")
  );
  const snapshot = await getDocs(routesQuery);
  const desiredDate = toDate(desiredTime);

  const activeRoutes = snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .filter((route) => Number(route.seatsAvailable) > 0)
    .filter((route) =>
      isWithin(desiredDate, route.timeWindowStart, route.timeWindowEnd)
    );

  return Promise.all(activeRoutes.map(enrichRouteWithRider));
}

export async function searchVoiceRoutes({ startArea, endArea, desiredTime }) {
  const routesQuery = query(
    collection(db, "routes"),
    where("startArea", "==", startArea),
    where("endArea", "==", endArea),
    where("status", "==", "active")
  );
  const snapshot = await getDocs(routesQuery);
  const desiredDate = desiredTime ? toDate(desiredTime) : null;
  const now = new Date();

  const availableRoutes = snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .filter((route) => Number(route.seatsAvailable) > 0)
    .filter((route) => {
      if (desiredDate) {
        return isWithin(desiredDate, route.timeWindowStart, route.timeWindowEnd);
      }
      const until = toDate(route.timeWindowEnd);
      return !until || until >= now;
    });

  const enriched = await Promise.all(availableRoutes.map(enrichRouteWithRider));
  return enriched.sort(
    (a, b) =>
      Number(a.charge || 0) - Number(b.charge || 0) ||
      Number(b.seatsAvailable || 0) - Number(a.seatsAvailable || 0)
  );
}

export function chooseVoiceDesiredTime(route) {
  const now = new Date();
  const start = toDate(route?.timeWindowStart);
  const end = toDate(route?.timeWindowEnd);
  if (start && end) {
    if (now >= start && now <= end) return now;
    if (now < start) return start;
    return end;
  }
  return now;
}

export async function createRideRequest({ route, passengerId, desiredTime }) {
  const desiredDate = toDate(desiredTime);
  if (!route?.id || !passengerId || !desiredDate) {
    throw new Error("INVALID_REQUEST");
  }

  const routeRef = doc(db, "routes", route.id);
  const requestRef = doc(collection(db, "rideRequests"));
  const lockRef = doc(db, "rideRequestLocks", lockDocId(route.id, passengerId));

  return runTransaction(db, async (transaction) => {
    const [routeSnap, lockSnap] = await Promise.all([
      transaction.get(routeRef),
      transaction.get(lockRef),
    ]);

    if (lockSnap.exists()) {
      const activeRequestId = lockSnap.data().activeRequestId;
      if (activeRequestId) {
        const activeSnap = await transaction.get(
          doc(db, "rideRequests", activeRequestId)
        );
        if (
          activeSnap.exists() &&
          ACTIVE_RIDE_STATUSES.includes(activeSnap.data().status)
        ) {
          throw new Error("REQUEST_EXISTS");
        }
      }
    }

    if (!routeSnap.exists()) throw new Error("ROUTE_NOT_FOUND");
    const routeData = routeSnap.data();
    if (routeData.status !== "active" || Number(routeData.seatsAvailable) <= 0) {
      throw new Error("ROUTE_UNAVAILABLE");
    }
    if (!isWithin(desiredDate, routeData.timeWindowStart, routeData.timeWindowEnd)) {
      throw new Error("TIME_UNAVAILABLE");
    }

    transaction.set(requestRef, {
      routeId: route.id,
      riderId: routeData.riderId,
      passengerId,
      status: "pending",
      desiredTime: Timestamp.fromDate(desiredDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    transaction.set(lockRef, {
      routeId: route.id,
      passengerId,
      activeRequestId: requestRef.id,
      updatedAt: serverTimestamp(),
    });

    return requestRef.id;
  });
}

export async function acceptRideRequest(requestId, riderId) {
  const requestRef = doc(db, "rideRequests", requestId);

  await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error("REQUEST_NOT_FOUND");
    const request = requestSnap.data();
    if (request.riderId !== riderId) throw new Error("NOT_AUTHORIZED");
    if (request.status !== "pending") throw new Error("INVALID_STATUS");

    const routeRef = doc(db, "routes", request.routeId);
    const userRef = doc(db, "users", riderId);
    const profileRef = doc(db, "riderProfiles", riderId);
    const [routeSnap, userSnap, profileSnap] = await Promise.all([
      transaction.get(routeRef),
      transaction.get(userRef),
      transaction.get(profileRef),
    ]);

    const route = routeSnap.exists() ? routeSnap.data() : {};
    const user = userSnap.exists() ? userSnap.data() : {};
    const profile = profileSnap.exists() ? profileSnap.data() : {};
    const seats = Number(route.seatsAvailable || 0);
    if (seats <= 0) throw new Error("ROUTE_UNAVAILABLE");

    transaction.update(requestRef, {
      status: "accepted",
      riderName: user.name || profile.name || "Rider",
      riderPhone: user.phone || "",
      vehicleRegNo: user.vehicleRegNo || profile.vehicleRegNo || "",
      riderRatingAvg: Number(user.ratingAvg || profile.ratingAvg || 0),
      charge: Number(route.charge || 0),
      acceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    transaction.update(routeRef, {
      seatsAvailable: seats - 1,
      status: seats - 1 === 0 ? "full" : "active",
      updatedAt: serverTimestamp(),
    });
  });
}

export async function rejectRideRequest(requestId, riderId) {
  const requestRef = doc(db, "rideRequests", requestId);

  await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error("REQUEST_NOT_FOUND");
    const request = requestSnap.data();
    if (request.riderId !== riderId) throw new Error("NOT_AUTHORIZED");
    if (request.status !== "pending") throw new Error("INVALID_STATUS");

    transaction.update(requestRef, {
      status: "rejected",
      rejectedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    transaction.set(
      doc(db, "rideRequestLocks", lockDocId(request.routeId, request.passengerId)),
      {
        routeId: request.routeId,
        passengerId: request.passengerId,
        activeRequestId: "",
        updatedAt: serverTimestamp(),
      }
    );
  });
}

async function transitionRide(requestId, fromStatus, toStatus, fieldName) {
  const requestRef = doc(db, "rideRequests", requestId);

  await runTransaction(db, async (transaction) => {
    const requestSnap = await transaction.get(requestRef);
    if (!requestSnap.exists()) throw new Error("REQUEST_NOT_FOUND");
    const request = requestSnap.data();
    if (request.status !== fromStatus) throw new Error("INVALID_STATUS");

    transaction.update(requestRef, {
      status: toStatus,
      [fieldName]: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (toStatus === "completed") {
      transaction.set(
        doc(db, "rideRequestLocks", lockDocId(request.routeId, request.passengerId)),
        {
          routeId: request.routeId,
          passengerId: request.passengerId,
          activeRequestId: "",
          updatedAt: serverTimestamp(),
        }
      );
    }
  });
}

export function startRide(requestId) {
  return transitionRide(requestId, "accepted", "in_progress", "startedAt");
}

export function endRide(requestId) {
  return transitionRide(requestId, "in_progress", "completed", "endedAt");
}

export async function submitRideRating({ requestId, rating, getIdToken }) {
  const token = await getIdToken();
  if (!token) throw new Error("Authentication required.");

  const response = await fetch("/api/ratings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ requestId, rating }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Unable to save rating.");
  return data;
}

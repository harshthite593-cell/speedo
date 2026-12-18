import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../Firebase";

function publicProfileFields(profile) {
  return {
    name: profile.name || "",
    vehicleRegNo: profile.vehicleRegNo || "",
    riderVerificationStatus: profile.riderVerificationStatus || "none",
    ratingAvg: Number(profile.ratingAvg || 0),
    ratingCount: Number(profile.ratingCount || 0),
  };
}

export async function createUserProfile(user, profile) {
  const userRef = doc(db, "users", user.uid);
  const publicRef = doc(db, "riderProfiles", user.uid);
  const batch = writeBatch(db);
  const fields = {
    name: profile.name || user.displayName || "Speedo user",
    phone: profile.phone || "",
    email: user.email || profile.email || "",
    vehicleRegNo: profile.vehicleRegNo || "",
    gender: profile.gender || "",
    licenceImageUrl: profile.licenceImageUrl || "",
    riderVerificationStatus: profile.riderVerificationStatus || "none",
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(userRef, fields, { merge: true });
  batch.set(
    publicRef,
    { ...publicProfileFields(fields), createdAt: serverTimestamp() },
    { merge: true }
  );
  await batch.commit();
}

export async function ensureUserProfiles(user) {
  const userRef = doc(db, "users", user.uid);
  const publicRef = doc(db, "riderProfiles", user.uid);
  const [userSnap, publicSnap] = await Promise.all([
    getDoc(userRef),
    getDoc(publicRef),
  ]);

  const fields = {
    name: user.displayName || "Speedo user",
    email: user.email || "",
    phone: "",
    vehicleRegNo: "",
    gender: "",
    licenceImageUrl: "",
    riderVerificationStatus: "none",
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  let hasWrites = false;
  if (!userSnap.exists()) {
    batch.set(userRef, fields);
    hasWrites = true;
  }
  if (!publicSnap.exists()) {
    batch.set(publicRef, {
      ...publicProfileFields(userSnap.exists() ? userSnap.data() : fields),
      createdAt: serverTimestamp(),
    });
    hasWrites = true;
  }
  if (hasWrites) await batch.commit();
}

export async function setRiderVerificationStatus(rider, status, verifiedBy) {
  const userRef = doc(db, "users", rider.id);
  const publicRef = doc(db, "riderProfiles", rider.id);
  const publicSnap = await getDoc(publicRef);
  const batch = writeBatch(db);

  batch.update(userRef, {
    riderVerificationStatus: status,
    riderVerifiedAt: status === "verified" ? serverTimestamp() : null,
    riderVerifiedBy: verifiedBy,
  });

  if (publicSnap.exists()) {
    batch.update(publicRef, { riderVerificationStatus: status });
  } else {
    batch.set(publicRef, {
      name: rider.name || "Rider",
      vehicleRegNo: rider.vehicleRegNo || "",
      riderVerificationStatus: status,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

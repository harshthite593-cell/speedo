// src/Firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
} from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getDatabase, ref, set } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyACr6mxqySQU5zQ7PB_l05g15167yi6OrA",
  authDomain: "speedo-f0d5f.firebaseapp.com",
  databaseURL: "https://speedo-f0d5f-default-rtdb.firebaseio.com",
  projectId: "speedo-f0d5f",
  storageBucket: "speedo-f0d5f.firebasestorage.app",
  messagingSenderId: "907975970611",
  appId: "1:907975970611:web:bddf589ccc6174676e7846",
  measurementId: "G-4H6SR63568",
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();

// ✅ Realtime Database instance for emergency buzzer
const rtdb = getDatabase(app);

/* ========== SLOTS HELPERS ========== */

export async function getSlots(parkingId) {
  if (!parkingId) return [];
  const q = query(
    collection(db, "slots"),
    where("parkingId", "==", parkingId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addSlot(slotData) {
  await addDoc(collection(db, "slots"), slotData);
}

export async function updateSlot(id, data) {
  const refDoc = doc(db, "slots", id);
  await updateDoc(refDoc, data);
}

/* ========== VEHICLES HELPERS ========== */

export async function getVehicles(parkingId) {
  if (!parkingId) return [];
  const q = query(
    collection(db, "vehicles"),
    where("parkingId", "==", parkingId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addVehicle(vehicleData) {
  await addDoc(collection(db, "vehicles"), vehicleData);
}

export async function updateVehicle(id, data) {
  const refDoc = doc(db, "vehicles", id);
  await updateDoc(refDoc, data);
}

/* ========== DEFAULT EXPORTS ========== */

export { auth, db, storage, googleProvider, rtdb, ref, set };

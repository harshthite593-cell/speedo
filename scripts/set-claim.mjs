#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(scriptDir, "../backend/.env") });

const [uid, role, ...rest] = process.argv.slice(2);
const validRoles = new Set(["admin", "police", "parkingAdmin"]);

if (!uid || !validRoles.has(role)) {
  console.error(
    "Usage: npm run claim:role -- <user-uid> <admin|police|parkingAdmin> [--remove]"
  );
  process.exit(1);
}

const remove = rest.includes("--remove");
const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const credential = serviceAccountPath
  ? cert(JSON.parse(readFileSync(serviceAccountPath, "utf8")))
  : applicationDefault();

if (getApps().length === 0) {
  initializeApp({
    credential,
    projectId: process.env.FIREBASE_PROJECT_ID || undefined,
  });
}

const auth = getAuth();
const user = await auth.getUser(uid);
const previousClaims = user.customClaims || {};
const roles = new Set(
  Array.isArray(previousClaims.roles) ? previousClaims.roles : []
);

if (previousClaims.role) roles.add(previousClaims.role);
if (previousClaims.admin) roles.add("admin");
if (previousClaims.police) roles.add("police");
if (previousClaims.parkingAdmin) roles.add("parkingAdmin");

if (remove) roles.delete(role);
else roles.add(role);

const nextClaims = {
  ...previousClaims,
  roles: [...roles].sort(),
};

await auth.setCustomUserClaims(uid, nextClaims);
console.log(
  `${remove ? "Removed" : "Granted"} role "${role}" for ${uid}. Current roles: ${
    nextClaims.roles.join(", ") || "(none)"
  }`
);
console.log("The user must refresh their ID token or sign in again.");

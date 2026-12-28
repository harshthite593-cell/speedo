import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { translations } from "../src/i18n.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const languages = Object.keys(translations);
const englishKeys = new Set(Object.keys(translations.en));

function collectSourceFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && /\.(js|jsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const literalKeys = new Set();
for (const file of collectSourceFiles(srcDir)) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(/\bt\(\s*(['"])([^'"]+)\1/g)) {
    literalKeys.add(match[2]);
  }
}

const dynamicKeys = [
  ...Array.from({ length: 3 }, (_, i) => `snapshot_hotspot_${i + 1}`),
  ...Array.from({ length: 4 }, (_, i) => `hotspot_${i + 1}_title`),
  ...Array.from({ length: 4 }, (_, i) => `hotspot_${i + 1}_description`),
  ...[
    "accident",
    "vehicle_jam",
    "roadwork",
    "public_function",
    "weather_disaster",
    "checkpoint",
    "other",
  ].map((reason) => `police_reason_${reason}`),
  ...["jam", "construction", "event", "hazard", "other"].map((kind) => `crowd_kind_${kind}`),
  ...["low", "medium", "high"].map((severity) => `crowd_severity_${severity}`),
  ...["pending", "verified", "rejected"].map((status) => `crowd_status_${status}`),
  ...[
    "flat_tyre",
    "battery",
    "fuel",
    "engine",
    "brakes",
    "accident",
    "towing",
    "other",
  ].map((issue) => `roadside_issue_${issue}`),
  ...["bike", "car", "auto", "other"].map((vehicle) => `roadside_vehicle_${vehicle}`),
  ...["repair", "towing", "tyre", "battery", "fuel", "other"].map((service) => `roadside_service_${service}`),
  "rider_status_none",
  "rider_status_pending",
  "rider_status_verified",
  "rider_status_rejected",
  "profile_verif_none",
  "profile_verif_pending",
  "profile_verif_verified",
  "profile_verif_rejected",
];

const requiredKeys = [...new Set([...literalKeys, ...dynamicKeys])];
const problems = [];

for (const key of requiredKeys) {
  if (/\s/.test(key)) problems.push(`key contains whitespace: "${key}"`);
  for (const language of languages) {
    if (!(key in translations[language])) {
      problems.push(`${language}: missing "${key}"`);
    }
  }
}

function placeholders(value) {
  return [...String(value).matchAll(/\{\{\s*(\w+)\s*\}\}/g)]
    .map((match) => match[1])
    .sort()
    .join(",");
}

for (const key of englishKeys) {
  const baseline = placeholders(translations.en[key]);
  if (/\s/.test(key)) problems.push(`English key contains whitespace: "${key}"`);
  for (const language of languages.slice(1)) {
    if (placeholders(translations[language][key] || "") !== baseline) {
      problems.push(`${language}: interpolation placeholders differ for "${key}"`);
    }
  }
}

for (const language of languages.slice(1)) {
  const extra = Object.keys(translations[language]).filter(
    (key) => !englishKeys.has(key)
  );
  const missing = [...englishKeys].filter(
    (key) => !(key in translations[language])
  );
  for (const key of extra) problems.push(`${language}: extra key "${key}"`);
  for (const key of missing) problems.push(`${language}: missing English key "${key}"`);
}

if (problems.length > 0) {
  console.error(`i18n check failed with ${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 100)) console.error(` - ${problem}`);
  process.exit(1);
}

console.log(
  `i18n check passed: ${requiredKeys.length} required keys across ${languages.length} languages.`
);

// Firestore REST facade exposing the subset of the firebase-admin Firestore API
// that the Speedo backend modules use. Lets the existing ride-security,
// live-share and ai/store modules run unchanged on Cloudflare Workers (no gRPC).

import { ConfigError, getAccessToken, resolveProjectId } from "./google-auth.js";

const API_ROOT = "https://firestore.googleapis.com/v1";
const SERVER_TIMESTAMP = Symbol("serverTimestamp");
const MAX_TX_ATTEMPTS = 5;

export const FieldValue = {
  serverTimestamp: () => SERVER_TIMESTAMP,
};

export class PreconditionFailedError extends Error {}

export class RestTimestamp {
  constructor(iso) {
    this.iso = iso;
    this.ms = Date.parse(iso);
  }
  toMillis() {
    return this.ms;
  }
  toDate() {
    return new Date(this.ms);
  }
  toJSON() {
    return this.iso;
  }
  valueOf() {
    return this.ms;
  }
  toString() {
    return this.iso;
  }
}

function encodeValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (value instanceof RestTimestamp) return { timestampValue: value.iso };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === "object") {
    const fields = {};
    for (const [key, nested] of Object.entries(value)) {
      if (nested !== undefined) fields[key] = encodeValue(nested);
    }
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

function decodeValue(value) {
  if (!value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return Boolean(value.booleanValue);
  if ("timestampValue" in value) return new RestTimestamp(value.timestampValue);
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) return (value.arrayValue?.values || []).map(decodeValue);
  if ("mapValue" in value) {
    const out = {};
    for (const [key, nested] of Object.entries(value.mapValue?.fields || {})) {
      out[key] = decodeValue(nested);
    }
    return out;
  }
  if ("geoPointValue" in value) return value.geoPointValue;
  if ("referenceValue" in value) return value.referenceValue;
  return null;
}

function decodeFields(fields) {
  const out = {};
  for (const [key, value] of Object.entries(fields || {})) out[key] = decodeValue(value);
  return out;
}

function snapshotFromDocument(doc) {
  const decoded = decodeFields(doc.fields);
  return {
    exists: true,
    id: doc.name.split("/").pop(),
    name: doc.name,
    updateTime: doc.updateTime || null,
    data: () => decoded,
  };
}

function missingSnapshot(name) {
  const id = name.split("/").pop();
  return { exists: false, id, name, updateTime: null, data: () => undefined };
}

function autoId() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  let id = "";
  for (const byte of bytes) id += alphabet[byte % alphabet.length];
  return id;
}

const OP_MAP = {
  "==": "EQUAL",
  "!=": "NOT_EQUAL",
  "<": "LESS_THAN",
  "<=": "LESS_THAN_OR_EQUAL",
  ">": "GREATER_THAN",
  ">=": "GREATER_THAN_OR_EQUAL",
  "array-contains": "ARRAY_CONTAINS",
  in: "IN",
  "not-in": "NOT_IN",
};

class DocSnapshotList {
  constructor(docs) {
    this.docs = docs;
  }
}

class DocRef {
  constructor(db, collectionName, id) {
    this.db = db;
    this.collectionName = collectionName;
    this.id = id;
  }
  async get() {
    await this.db._init();
    return this.db._getDoc(this);
  }
  async set(data, options = {}) {
    await this.db._init();
    await this.db._commitWrites([buildWrite(this.db, this, "set", data, options)]);
  }
  async update(data) {
    await this.db._init();
    await this.db._commitWrites([buildWrite(this.db, this, "update", data)]);
  }
  async delete() {
    await this.db._init();
    await this.db._commitWrites([
      { delete: this.db._documentUrl(`${this.collectionName}/${this.id}`) },
    ]);
  }
}

class Query {
  constructor(db, name, state = {}) {
    this.db = db;
    this.name = name;
    this._limit = state.limit ?? null;
    this._wheres = state.wheres || [];
    this._select = state.select || null;
  }
  _clone(patch) {
    return new Query(this.db, this.name, {
      limit: this._limit,
      wheres: this._wheres,
      select: this._select,
      ...patch,
    });
  }
  limit(n) {
    return this._clone({ limit: n });
  }
  where(field, op, value) {
    return this._clone({ wheres: [...this._wheres, { field, op, value }] });
  }
  select(...fields) {
    return this._clone({ select: fields });
  }
  async get() {
    await this.db._init();
    if (this._wheres.length) return this._runQuery();
    return this._list();
  }
  async _list() {
    const token = await this.db._token();
    const docs = [];
    let pageToken = "";
    const pageSize = Math.min(this._limit || 300, 300);
    while (true) {
      const params = new URLSearchParams({ pageSize: String(pageSize) });
      if (pageToken) params.set("pageToken", pageToken);
      for (const field of this._select || []) params.append("mask.fieldPaths", field);
      const res = await fetch(
        `${API_ROOT}/${this.db._collectionUrl(this.name)}?${params}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.status === 401 || res.status === 403) {
        throw new ConfigError(`Firestore rejected the credentials (${res.status}).`);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(`Firestore list failed (${res.status}).`);
      }
      for (const doc of data.documents || []) docs.push(snapshotFromDocument(doc));
      pageToken = data.nextPageToken || "";
      if (!pageToken || (this._limit && docs.length >= this._limit)) break;
      if (docs.length >= 1000) break;
    }
    return new DocSnapshotList(this._limit ? docs.slice(0, this._limit) : docs);
  }
  async _runQuery() {
    const token = await this.db._token();
    const filters = this._wheres.map((w) => ({
      fieldFilter: {
        field: { fieldPath: w.field },
        op: OP_MAP[w.op] || "EQUAL",
        value: encodeValue(w.value),
      },
    }));
    const structuredQuery = { from: [{ collectionId: this.name }] };
    if (filters.length === 1) structuredQuery.where = filters[0];
    else if (filters.length > 1) {
      structuredQuery.where = { compositeFilter: { op: "AND", filters } };
    }
    if (this._select) {
      structuredQuery.select = { fields: this._select.map((f) => ({ fieldPath: f })) };
    }
    if (this._limit) {
      structuredQuery.limit = this._limit;
    } else {
      // Admin SDK returns every matching document by default; the REST API
      // treats an omitted limit as unlimited, so no field is needed.
    }
    const res = await fetch(`${API_ROOT}/${this.db._documentsUrl()}:runQuery`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ structuredQuery }),
    });
    if (res.status === 401 || res.status === 403) {
      throw new ConfigError(`Firestore rejected the credentials (${res.status}).`);
    }
    const rows = await res.json().catch(() => []);
    if (!res.ok) {
      throw new Error(`Firestore query failed (${res.status}).`);
    }
    const docs = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      if (row.document) docs.push(snapshotFromDocument(row.document));
    }
    return new DocSnapshotList(docs);
  }
}

class CollectionRef extends Query {
  constructor(db, name) {
    super(db, name);
  }
  doc(id) {
    return new DocRef(this.db, this.name, id ?? autoId());
  }
}

function buildWrite(db, ref, type, data, options = {}) {
  const name = db._documentUrl(`${ref.collectionName}/${ref.id}`);
  const fields = {};
  const transformPaths = [];
  const source = data && typeof data === "object" ? data : {};
  for (const [key, value] of Object.entries(source)) {
    if (value === SERVER_TIMESTAMP) transformPaths.push(key);
    else if (value !== undefined) fields[key] = encodeValue(value);
  }
  const fieldNames = Object.keys(fields);
  const write = { update: { name } };
  if (fieldNames.length) write.update.fields = fields;
  if (type === "set" && options.merge) {
    write.updateMask = {
      fieldPaths: Object.keys(source).filter((key) => source[key] !== undefined && source[key] !== SERVER_TIMESTAMP),
    };
  } else if (type === "update") {
    write.updateMask = { fieldPaths: fieldNames };
  }
  if (transformPaths.length) {
    write.updateTransforms = transformPaths.map((fieldPath) => ({
      fieldPath,
      setToServerTimestamp: {},
    }));
  }
  return write;
}

class Transaction {
  constructor(db) {
    this.db = db;
    this.reads = new Map();
    this.writes = [];
  }
  async get(ref) {
    const snapshot = await this.db._getDoc(ref);
    this.reads.set(snapshot.name, snapshot);
    return snapshot;
  }
  async getAll(...refs) {
    return Promise.all(refs.map((ref) => this.get(ref)));
  }
  set(ref, data, options = {}) {
    this.writes.push(buildWrite(this.db, ref, "set", data, options));
  }
  update(ref, data) {
    this.writes.push(buildWrite(this.db, ref, "update", data));
  }
  delete(ref) {
    this.writes.push({ delete: this.db._documentUrl(`${ref.collectionName}/${ref.id}`) });
  }
  async _commit() {
    const writes = this.writes.map((write) => {
      const name = write.update?.name || write.delete;
      const snapshot = this.reads.get(name);
      if (!snapshot) return write;
      if (snapshot.exists) {
        return { ...write, currentDocument: { updateTime: snapshot.updateTime } };
      }
      return { ...write, currentDocument: { exists: false } };
    });
    await this.db._commitWrites(writes);
  }
}

class WriteBatch {
  constructor(db) {
    this.db = db;
    this.writes = [];
  }
  set(ref, data, options = {}) {
    this.writes.push(buildWrite(this.db, ref, "set", data, options));
    return this;
  }
  update(ref, data) {
    this.writes.push(buildWrite(this.db, ref, "update", data));
    return this;
  }
  delete(ref) {
    this.writes.push({ delete: this.db._documentUrl(`${ref.collectionName}/${ref.id}`) });
    return this;
  }
  async commit() {
    await this.db._init();
    await this.db._commitWrites(this.writes);
  }
}

class WorkerFirestore {
  constructor(env) {
    this.env = env;
    this.projectId = env.FIREBASE_PROJECT_ID ? String(env.FIREBASE_PROJECT_ID) : null;
  }
  async _init() {
    if (!this.projectId) {
      this.projectId = resolveProjectId(this.env);
    }
  }
  _token() {
    return getAccessToken(this.env);
  }
  _documentsUrl() {
    return `projects/${this.projectId}/databases/(default)/documents`;
  }
  _documentUrl(relativePath) {
    if (!this.projectId) throw new ConfigError("Firebase project is not configured.");
    return `${this._documentsUrl()}/${relativePath}`;
  }
  _collectionUrl(name) {
    return this._documentUrl(name);
  }
  collection(name) {
    return new CollectionRef(this, name);
  }
  batch() {
    return new WriteBatch(this);
  }
  async runTransaction(fn) {
    await this._init();
    for (let attempt = 0; attempt < MAX_TX_ATTEMPTS; attempt += 1) {
      const tx = new Transaction(this);
      const result = await fn(tx);
      try {
        await tx._commit();
        return result;
      } catch (error) {
        if (error instanceof PreconditionFailedError) continue;
        throw error;
      }
    }
    throw new Error("Transaction aborted due to write conflict.");
  }
  async _getDoc(ref) {
    const token = await this._token();
    const relative = `${ref.collectionName}/${ref.id}`;
    const res = await fetch(`${API_ROOT}/${this._documentUrl(relative)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 404) return missingSnapshot(this._documentUrl(relative));
    if (res.status === 401 || res.status === 403) {
      throw new ConfigError(`Firestore rejected the credentials (${res.status}).`);
    }
    if (!res.ok) throw new Error(`Firestore read failed (${res.status}).`);
    return snapshotFromDocument(await res.json());
  }
  async _commitWrites(writes) {
    const token = await this._token();
    const res = await fetch(`${API_ROOT}/${this._documentsUrl()}:commit`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ writes }),
    });
    if (res.ok) return;
    const text = await res.text().catch(() => "");
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    const status = parsed?.error?.status || "";
    if (res.status === 409 || status === "FAILED_PRECONDITION" || status === "ABORTED") {
      throw new PreconditionFailedError(
        parsed?.error?.message || "Firestore precondition failed."
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new ConfigError(`Firestore rejected the credentials (${res.status}).`);
    }
    throw new Error(
      `Firestore commit failed (${res.status}): ${parsed?.error?.message || text.slice(0, 200)}`
    );
  }
}

export function getFirestore(env) {
  return new WorkerFirestore(env);
}

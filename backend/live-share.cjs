const { randomBytes, createHash } = require('node:crypto');
const validToken = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
const tokenHash = token => createHash('sha256').update(token).digest('hex');
const SHARE_MS = 60 * 60 * 1000;

async function createShare(db, uid, rideId, now = Date.now()) {
  const rideRef = db.collection('rideRequests').doc(rideId);
  const pointer = db.collection('rideSharePointers').doc(rideId);
  const token = randomBytes(32).toString('hex');
  const hash = tokenHash(token);
  const shareRef = db.collection('rideShares').doc(hash);
  return db.runTransaction(async tx => {
    const [ride, old] = await Promise.all([tx.get(rideRef), tx.get(pointer)]);
    if (!ride.exists || ride.data().passengerId !== uid || ride.data().status !== 'in_progress') return null;
    if (old.exists) tx.delete(db.collection('rideShares').doc(old.data().hash));
    // Timestamp enables Firestore TTL when configured on rideShares.expiresAt.
    tx.set(shareRef, { rideId, passengerId: uid, expiresAt: new Date(now + SHARE_MS) });
    tx.set(pointer, { hash, passengerId: uid, expiresAt: new Date(now + SHARE_MS) });
    return { token, expiresAt: now + SHARE_MS };
  });
}
async function updateShare(db, uid, rideId, position, now = Date.now()) {
  if (!position || !Number.isFinite(position.lat) || !Number.isFinite(position.lng) || !Number.isFinite(position.accuracy) || Math.abs(position.lat) > 90 || Math.abs(position.lng) > 180 || position.accuracy < 0 || position.accuracy > 100000) return false;
  const rideRef = db.collection('rideRequests').doc(rideId);
  const pointer = db.collection('rideSharePointers').doc(rideId);
  return db.runTransaction(async tx => {
    const [ride, p] = await Promise.all([tx.get(rideRef), tx.get(pointer)]);
    if (!ride.exists || ride.data().passengerId !== uid || ride.data().status !== 'in_progress' || !p.exists || p.data().expiresAt.toMillis() <= now) return false;
    const shareRef = db.collection('rideShares').doc(p.data().hash);
    const share = await tx.get(shareRef);
    if (!share.exists || share.data().expiresAt.toMillis() <= now) return false;
    tx.update(shareRef, { lat: position.lat, lng: position.lng, accuracy: position.accuracy, updatedAt: now });
    return true;
  });
}
async function stopShare(db, uid, rideId) {
  const pointer = db.collection('rideSharePointers').doc(rideId);
  return db.runTransaction(async tx => {
    const p = await tx.get(pointer);
    if (!p.exists || p.data().passengerId !== uid) return false;
    tx.delete(db.collection('rideShares').doc(p.data().hash));
    tx.delete(pointer);
    return true;
  });
}
async function viewShare(db, token, now = Date.now()) {
  if (!validToken(token)) return null;
  const snap = await db.collection('rideShares').doc(tokenHash(token)).get();
  if (!snap.exists) return null;
  const share = snap.data();
  if (share.expiresAt.toMillis() <= now) return null;
  const ride = await db.collection('rideRequests').doc(share.rideId).get();
  if (!ride.exists || ride.data().status !== 'in_progress') return null;
  return { lat: share.lat ?? null, lng: share.lng ?? null, accuracy: share.accuracy ?? null, updatedAt: share.updatedAt ?? null, expiresAt: share.expiresAt.toMillis() };
}
module.exports = { createShare, updateShare, stopShare, viewShare, validToken, SHARE_MS };

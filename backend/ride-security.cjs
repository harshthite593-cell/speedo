const { randomInt, timingSafeEqual } = require('node:crypto');

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const phases = {
  start: { from: 'accepted', to: 'in_progress', timestamp: 'startedAt' },
  end: { from: 'in_progress', to: 'completed', timestamp: 'endedAt' },
};

function equalCode(a, b) {
  if (!/^\d{6}$/.test(a) || !/^\d{6}$/.test(b)) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// Only the passenger may retrieve a code; repeated requests do not reset attempts.
async function issueCode(db, uid, requestId, now = Date.now()) {
  const rideRef = db.collection('rideRequests').doc(requestId);
  const codeRef = db.collection('rideCodes').doc(requestId);
  return db.runTransaction(async tx => {
    const [rideSnap, codeSnap] = await Promise.all([tx.get(rideRef), tx.get(codeRef)]);
    if (!rideSnap.exists || rideSnap.data().passengerId !== uid) return { error: 'Ride not found.', status: 404 };
    const ride = rideSnap.data();
    const phase = ride.status === 'accepted' ? 'start' : ride.status === 'in_progress' ? 'end' : null;
    if (!phase) return { error: 'Ride is not ready for a code.', status: 409 };
    const old = codeSnap.exists ? codeSnap.data() : null;
    if (old && old.phase === phase && old.expiresAt > now) {
      if (old.attempts >= MAX_ATTEMPTS) return { error: 'Too many attempts. Wait for the code to expire.', status: 429 };
      return { code: old.code, phase, expiresAt: old.expiresAt };
    }
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    const expiresAt = now + CODE_LIFETIME_MS;
    tx.set(codeRef, { code, phase, expiresAt, deleteAfter: new Date(expiresAt), attempts: 0 });
    return { code, phase, expiresAt };
  });
}

async function verifyCode(db, fieldValue, uid, requestId, code, now = Date.now()) {
  const rideRef = db.collection('rideRequests').doc(requestId);
  const codeRef = db.collection('rideCodes').doc(requestId);
  return db.runTransaction(async tx => {
    const pointerRef = db.collection('rideSharePointers').doc(requestId);
    const [rideSnap, codeSnap, pointerSnap] = await Promise.all([tx.get(rideRef), tx.get(codeRef), tx.get(pointerRef)]);
    if (!rideSnap.exists || rideSnap.data().riderId !== uid) return { error: 'Ride not found.', status: 404 };
    const ride = rideSnap.data();
    const saved = codeSnap.exists ? codeSnap.data() : null;
    const phase = saved && phases[saved.phase];
    if (!saved || !phase || phase.from !== ride.status || saved.expiresAt <= now) return { error: 'Code expired or unavailable. Ask the passenger for a new code.', status: 409 };
    if (saved.attempts >= MAX_ATTEMPTS) return { error: 'Too many attempts. Wait for the code to expire.', status: 429 };
    if (!equalCode(saved.code, code)) {
      tx.update(codeRef, { attempts: saved.attempts + 1 });
      return { error: 'Incorrect code.', status: 400 };
    }
    tx.update(rideRef, { status: phase.to, [phase.timestamp]: fieldValue.serverTimestamp(), updatedAt: fieldValue.serverTimestamp() });
    tx.delete(codeRef);
    if (phase.to === 'completed') {
      if (pointerSnap.exists) {
        tx.delete(db.collection('rideShares').doc(pointerSnap.data().hash));
        tx.delete(pointerRef);
      }
      tx.set(db.collection('rideRequestLocks').doc(`${ride.routeId}_${ride.passengerId}`), {
        routeId: ride.routeId, passengerId: ride.passengerId, activeRequestId: '', updatedAt: fieldValue.serverTimestamp(),
      });
    }
    return { status: phase.to };
  });
}
module.exports = { issueCode, verifyCode, equalCode, CODE_LIFETIME_MS, MAX_ATTEMPTS };

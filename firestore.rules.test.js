import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  deleteObject,
  getMetadata,
  ref as storageRef,
  uploadBytes,
} from "firebase/storage";
import {
  get as databaseGet,
  ref as databaseRef,
  set as databaseSet,
} from "firebase/database";

const projectId = "demo-speedo";
const databaseUrl = "https://demo-speedo-default-rtdb.firebaseio.com";
const bucketUrl = "gs://demo-speedo.appspot.com";

let env;

function now() {
  return Timestamp.fromDate(new Date());
}

function later() {
  return Timestamp.fromDate(new Date(Date.now() + 60 * 60 * 1000));
}

function userData(uid, overrides = {}) {
  return {
    name: `User ${uid}`,
    email: `${uid}@example.com`,
    phone: "",
    vehicleRegNo: "",
    gender: "",
    licenceImageUrl: "",
    riderVerificationStatus: "none",
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

function publicProfileData(overrides = {}) {
  return {
    name: "Rider",
    vehicleRegNo: "MH13AB1234",
    riderVerificationStatus: "none",
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: now(),
    ...overrides,
  };
}

function routeData(riderId, overrides = {}) {
  const start = new Date(Date.now() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    riderId,
    riderName: "Rider",
    startArea: "Solapur Railway Station",
    endArea: "Saat Rasta",
    timeWindowStart: Timestamp.fromDate(start),
    timeWindowEnd: Timestamp.fromDate(end),
    seatsAvailable: 3,
    charge: 50,
    status: "active",
    createdAt: now(),
    ...overrides,
  };
}

function requestData(routeId, riderId, passengerId, overrides = {}) {
  return {
    routeId,
    riderId,
    passengerId,
    status: "pending",
    desiredTime: later(),
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

function trafficData(createdBy, overrides = {}) {
  return {
    message: "Slow traffic near the junction",
    place: "Saat Rasta",
    hotspot: "Saat Rasta",
    reason: "vehicle_jam",
    durationMinutes: 30,
    createdAt: now(),
    expiresAt: later(),
    createdBy,
    ...overrides,
  };
}

function crowdData(createdBy, overrides = {}) {
  return {
    place: "Saat Rasta",
    kind: "jam",
    severity: "medium",
    note: "Buses diverted near the chowk",
    durationMinutes: 45,
    status: "pending",
    createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    expiresAt: later(),
    ...overrides,
  };
}

function repairServiceData(createdBy, overrides = {}) {
  return {
    name: "Sai Auto Works",
    phone: "9876543210",
    place: "Saat Rasta",
    services: ["repair", "towing"],
    note: "Open till 10 PM",
    isLive: true,
    createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function repairRequestData(userUid, overrides = {}) {
  return {
    serviceId: "service1",
    serviceName: "Sai Auto Works",
    place: "Saat Rasta",
    issue: "flat_tyre",
    vehicleType: "bike",
    note: "Near the bridge",
    status: "open",
    userUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}


function slotData(parkingId, slotNumber, overrides = {}) {
  return {
    parkingId,
    slotNumber,
    status: "vacant",
    currentVehicleId: "",
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

function vehicleData(parkingId, overrides = {}) {
  return {
    parkingId,
    vehicleNumber: "MH13AB1234",
    ownerName: "Alice",
    selectedSlot: "A-12",
    status: "parked",
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  };
}

function parkBatch(firestore, { vehicleId, slotId, slotNumber, ownerUid, parkingId = "lot1" }) {
  const batch = writeBatch(firestore);
  batch.set(doc(firestore, `vehicles/${vehicleId}`), {
    parkingId,
    vehicleNumber: "MH13AB1234",
    ownerName: "Owner",
    selectedSlot: slotNumber,
    status: "parked",
    ownerUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(firestore, `slots/${slotId}`), {
    status: "occupied",
    currentVehicleId: vehicleId,
    updatedAt: serverTimestamp(),
  });
  return batch.commit();
}

function releaseBatch(firestore, { vehicleId, slotId }) {
  const batch = writeBatch(firestore);
  batch.update(doc(firestore, `vehicles/${vehicleId}`), {
    status: "left",
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(firestore, `slots/${slotId}`), {
    status: "vacant",
    currentVehicleId: "",
    updatedAt: serverTimestamp(),
  });
  return batch.commit();
}

function contactData(userUid, overrides = {}) {
  return {
    name: "Alice",
    email: "alice@example.com",
    type: "feedback",
    message: "Please add more parking near the station.",
    language: "en",
    userUid,
    createdAt: now(),
    ...overrides,
  };
}

function lockData(passengerId, overrides = {}) {
  return {
    routeId: "route1",
    passengerId,
    activeRequestId: "req1",
    updatedAt: now(),
    ...overrides,
  };
}

async function seed(seedFn) {
  await env.withSecurityRulesDisabled(async (context) => {
    await seedFn(context.firestore());
  });
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync(new URL("./firestore.rules", import.meta.url), "utf8"),
    },
    storage: {
      host: "127.0.0.1",
      port: 9199,
      rules: readFileSync(new URL("./storage.rules", import.meta.url), "utf8"),
    },
    database: {
      host: "127.0.0.1",
      port: 9000,
      rules: readFileSync(new URL("./database.rules.json", import.meta.url), "utf8"),
    },
  });
});

beforeEach(async () => {
  await Promise.all([
    env.clearFirestore(),
    env.clearDatabase(),
    env.clearStorage(),
  ]);
});

afterAll(async () => {
  await env?.cleanup();
});

describe("Firestore user and profile rules", () => {
  it("denies anonymous reads of private user documents", async () => {
    await seed((firestore) =>
      setDoc(doc(firestore, "users/alice"), userData("alice"))
    );
    const anon = env.unauthenticatedContext();
    await assertFails(getDoc(doc(anon.firestore(), "users/alice")));
  });

  it("allows a user to create their own profile but not another user's", async () => {
    const alice = env.authenticatedContext("alice");
    await assertSucceeds(
      setDoc(doc(alice.firestore(), "users/alice"), userData("alice"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "users/bob"), userData("bob"))
    );
  });

  it("prevents owners from forging verification and ratings", async () => {
    const alice = env.authenticatedContext("alice");
    await assertFails(setDoc(doc(alice.firestore(), "users/alice"), userData("alice", { riderVerificationStatus: "verified" })));
    await assertSucceeds(setDoc(doc(alice.firestore(), "users/alice"), userData("alice")));
    const bob = env.authenticatedContext("bob");
    await assertSucceeds(setDoc(doc(bob.firestore(), "users/bob"), userData("bob", { riderVerificationStatus: "pending" })));
    await assertFails(setDoc(doc(alice.firestore(), "riderProfiles/alice"), publicProfileData({ riderVerificationStatus: "verified" })));
    await assertSucceeds(setDoc(doc(alice.firestore(), "riderProfiles/alice"), publicProfileData()));
    await assertFails(updateDoc(doc(alice.firestore(), "riderProfiles/alice"), { riderVerificationStatus: "verified" }));
    await assertFails(updateDoc(doc(alice.firestore(), "riderProfiles/alice"), { ratingAvg: 5, ratingCount: 100 }));
  });

  it("lets police, but not the profile owner, change verification status", async () => {
    await seed((firestore) =>
      setDoc(doc(firestore, "users/alice"), userData("alice"))
    );
    const officer = env.authenticatedContext("officer", { police: true });
    const alice = env.authenticatedContext("alice");

    await assertSucceeds(
      updateDoc(doc(officer.firestore(), "users/alice"), {
        riderVerificationStatus: "verified",
        riderVerifiedAt: now(),
        riderVerifiedBy: "officer",
      })
    );
    await assertFails(
      updateDoc(doc(alice.firestore(), "users/alice"), {
        riderVerificationStatus: "rejected",
      })
    );
    await assertFails(
      updateDoc(doc(alice.firestore(), "users/alice"), {
        riderVerifiedBy: "alice",
      })
    );
  });

  it("allows public reads of non-sensitive rider profiles, routes, and parking metadata", async () => {
    await seed(async (firestore) => {
      await Promise.all([
        setDoc(doc(firestore, "riderProfiles/alice"), publicProfileData()),
        setDoc(doc(firestore, "routes/route1"), routeData("rider1")),
        setDoc(doc(firestore, "parkingLots/lot1"), { name: "Station Parking" }),
        setDoc(doc(firestore, "parkingSlotCounts/lot1"), { slots: [] }),
        setDoc(doc(firestore, "trafficUpdates/update1"), trafficData("officer")),
      ]);
    });

    const anon = env.unauthenticatedContext();
    await assertSucceeds(getDoc(doc(anon.firestore(), "riderProfiles/alice")));
    await assertSucceeds(getDoc(doc(anon.firestore(), "routes/route1")));
    await assertSucceeds(getDoc(doc(anon.firestore(), "parkingLots/lot1")));
    await assertSucceeds(getDoc(doc(anon.firestore(), "parkingSlotCounts/lot1")));
    await assertSucceeds(getDoc(doc(anon.firestore(), "trafficUpdates/update1")));
  });
});

describe("Firestore ride rules", () => {
  it("only allows verified riders to create routes", async () => {
    await seed(async (firestore) => {
      await Promise.all([
        setDoc(
          doc(firestore, "users/alice"),
          userData("alice", { riderVerificationStatus: "verified" })
        ),
        setDoc(doc(firestore, "users/bob"), userData("bob")),
      ]);
    });

    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    await assertSucceeds(
      setDoc(doc(alice.firestore(), "routes/route1"), routeData("alice"))
    );
    await assertFails(
      setDoc(doc(bob.firestore(), "routes/route2"), routeData("bob"))
    );
  });

  it("allows a passenger to request an active route and read their own requests", async () => {
    await seed((firestore) =>
      setDoc(doc(firestore, "routes/route1"), routeData("rider1"))
    );

    const passenger = env.authenticatedContext("passenger1");
    await assertSucceeds(
      setDoc(
        doc(passenger.firestore(), "rideRequests/req1"),
        requestData("route1", "rider1", "passenger1")
      )
    );
    await assertSucceeds(
      getDocs(
        query(
          collection(passenger.firestore(), "rideRequests"),
          where("passengerId", "==", "passenger1"),
          where("status", "in", ["pending", "accepted", "in_progress"])
        )
      )
    );
    await assertFails(
      setDoc(
        doc(passenger.firestore(), "rideRequests/req2"),
        requestData("route1", "rider1", "passenger2")
      )
    );
  });

  it("enforces rider and passenger ride-status transitions", async () => {
    await seed(async (firestore) => {
      await Promise.all([
        setDoc(
          doc(firestore, "rideRequests/req1"),
          requestData("route1", "rider1", "passenger1")
        ),
        setDoc(
          doc(firestore, "rideRequests/req2"),
          requestData("route1", "rider1", "passenger1", { status: "accepted" })
        ),
      ]);
    });

    const rider = env.authenticatedContext("rider1");
    const passenger = env.authenticatedContext("passenger1");

    await assertSucceeds(
      updateDoc(doc(rider.firestore(), "rideRequests/req1"), {
        status: "accepted",
        riderName: "Rider",
        riderPhone: "",
        vehicleRegNo: "",
        riderRatingAvg: 0,
        charge: 50,
        acceptedAt: now(),
        updatedAt: now(),
      })
    );
    await assertFails(
      updateDoc(doc(passenger.firestore(), "rideRequests/req1"), {
        status: "accepted",
        updatedAt: now(),
      })
    );
    await assertFails(
      updateDoc(doc(passenger.firestore(), "rideRequests/req2"), {
        status: "in_progress",
        startedAt: now(),
        updatedAt: now(),
      })
    );
    await assertFails(updateDoc(doc(rider.firestore(), "rideRequests/req2"), { status: "in_progress", startedAt: now(), updatedAt: now() }));
  });

  it("restricts code and share documents and binds reports to the passenger's ride", async () => {
    await seed(async (firestore) => {
      await setDoc(doc(firestore, "rideRequests/req1"), requestData("route1", "rider1", "passenger1", { status: "accepted" }));
      await setDoc(doc(firestore, "rideCodes/req1"), { code: "123456" });
      await setDoc(doc(firestore, "rideShares/secret"), { lat: 17 });
    });
    const passenger = env.authenticatedContext("passenger1");
    const other = env.authenticatedContext("passenger2");
    const report = { rideId: "req1", passengerId: "passenger1", riderId: "rider1", message: "Unsafe driving", createdAt: serverTimestamp() };
    await assertFails(getDoc(doc(passenger.firestore(), "rideCodes/req1")));
    await assertFails(getDoc(doc(passenger.firestore(), "rideShares/secret")));
    await assertFails(setDoc(doc(other.firestore(), "riderReports/forged"), { ...report, passengerId: "passenger2" }));
    await assertFails(setDoc(doc(passenger.firestore(), "riderReports/forged-rider"), { ...report, riderId: "other" }));
    await assertSucceeds(setDoc(doc(passenger.firestore(), "riderReports/valid"), report));
    await assertFails(getDoc(doc(other.firestore(), "riderReports/valid")));
  });

  it("permits reading a missing request lock but rejects forged lock ownership", async () => {
    const passenger = env.authenticatedContext("passenger1");
    await assertSucceeds(
      getDoc(doc(passenger.firestore(), "rideRequestLocks/missing"))
    );
    await assertFails(
      setDoc(
        doc(passenger.firestore(), "rideRequestLocks/lock1"),
        lockData("someone-else")
      )
    );
    await assertSucceeds(
      setDoc(
        doc(passenger.firestore(), "rideRequestLocks/lock1"),
        lockData("passenger1")
      )
    );
  });

  it("never lets clients write rating documents", async () => {
    const passenger = env.authenticatedContext("passenger1");
    await assertFails(
      setDoc(doc(passenger.firestore(), "ratings/req1_passenger1"), {
        requestId: "req1",
        passengerId: "passenger1",
        riderId: "rider1",
        rating: 5,
        createdAt: now(),
      })
    );
  });
});

describe("Firestore authority rules", () => {
  it("only lets police or admins publish traffic updates", async () => {
    const officer = env.authenticatedContext("officer", { police: true });
    const alice = env.authenticatedContext("alice");

    await assertSucceeds(
      setDoc(
        doc(officer.firestore(), "trafficUpdates/update1"),
        trafficData("officer")
      )
    );
    await assertFails(
      setDoc(
        doc(alice.firestore(), "trafficUpdates/update2"),
        trafficData("alice")
      )
    );
  });

  it("only lets parking admins create slots and vehicles", async () => {
    const admin = env.authenticatedContext("lot-admin", { parkingAdmin: true });
    const alice = env.authenticatedContext("alice");

    await assertSucceeds(
      setDoc(
        doc(admin.firestore(), "slots/lot1_A-12"),
        slotData("lot1", "A-12")
      )
    );
    await assertSucceeds(
      setDoc(doc(admin.firestore(), "vehicles/v1"), vehicleData("lot1"))
    );
    await assertFails(
      setDoc(
        doc(alice.firestore(), "slots/lot1_B-1"),
        slotData("lot1", "B-1")
      )
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "vehicles/v2"), vehicleData("lot1"))
    );
  });

  it("restricts contact reports to their owner and authorities", async () => {
    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    const officer = env.authenticatedContext("officer", { police: true });

    await assertSucceeds(
      setDoc(
        doc(alice.firestore(), "contactReports/report1"),
        contactData("alice")
      )
    );
    await assertFails(
      setDoc(
        doc(alice.firestore(), "contactReports/report2"),
        contactData("bob")
      )
    );
    await assertSucceeds(
      getDoc(doc(alice.firestore(), "contactReports/report1"))
    );
    await assertFails(getDoc(doc(bob.firestore(), "contactReports/report1")));
    await assertSucceeds(
      getDoc(doc(officer.firestore(), "contactReports/report1"))
    );
  });
});

describe("Firestore crowd report rules", () => {
  it("lets signed-in users create pending reports and rejects invalid or forged ones", async () => {
    const alice = env.authenticatedContext("alice");
    const anon = env.unauthenticatedContext();

    await assertSucceeds(
      setDoc(doc(alice.firestore(), "crowdReports/report1"), crowdData("alice"))
    );
    await assertFails(
      setDoc(doc(anon.firestore(), "crowdReports/report2"), crowdData("anon"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "crowdReports/report3"), crowdData("bob"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "crowdReports/report4"), crowdData("alice", { kind: "flood" }))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "crowdReports/report5"), crowdData("alice", { status: "verified" }))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "crowdReports/report6"), crowdData("alice", { durationMinutes: 5 }))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "crowdReports/report7"), crowdData("alice", { severity: "extreme" }))
    );
  });

  it("allows signed-in reads but blocks anonymous reads", async () => {
    const alice = env.authenticatedContext("alice");
    const anon = env.unauthenticatedContext();

    await seed(async (firestore) => {
      await setDoc(doc(firestore, "crowdReports/report1"), {
        ...crowdData("alice"),
        createdAt: now(),
        updatedAt: now(),
      });
    });
    await assertSucceeds(getDocs(collection(alice.firestore(), "crowdReports")));
    await assertFails(getDocs(collection(anon.firestore(), "crowdReports")));
  });

  it("only police or admins can verify or reject pending reports", async () => {
    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    const officer = env.authenticatedContext("officer", { police: true });

    await setDoc(doc(alice.firestore(), "crowdReports/report1"), crowdData("alice"));
    await setDoc(doc(alice.firestore(), "crowdReports/report2"), crowdData("alice"));

    await assertSucceeds(
      updateDoc(doc(officer.firestore(), "crowdReports/report1"), {
        status: "verified",
        verifiedAt: serverTimestamp(),
        verifiedBy: "officer",
        updatedAt: serverTimestamp(),
      })
    );
    // A reviewed report is no longer pending, so a second review must fail.
    await assertFails(
      updateDoc(doc(officer.firestore(), "crowdReports/report1"), {
        status: "rejected",
        verifiedAt: serverTimestamp(),
        verifiedBy: "officer",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(alice.firestore(), "crowdReports/report2"), {
        status: "verified",
        verifiedAt: serverTimestamp(),
        verifiedBy: "alice",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(bob.firestore(), "crowdReports/report2"), {
        status: "verified",
        verifiedAt: serverTimestamp(),
        verifiedBy: "bob",
        updatedAt: serverTimestamp(),
      })
    );
    // Reviews must record who reviewed and when.
    await assertFails(
      updateDoc(doc(officer.firestore(), "crowdReports/report2"), {
        status: "verified",
        verifiedBy: "officer",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(officer.firestore(), "crowdReports/report2")));
    await assertSucceeds(getDoc(doc(alice.firestore(), "crowdReports/report2")));
  });
});

describe("Firestore roadside assistance rules", () => {
  it("lets authorities manage the repair directory and blocks regular users", async () => {
    const officer = env.authenticatedContext("officer", { police: true });
    const alice = env.authenticatedContext("alice");
    const anon = env.unauthenticatedContext();

    await assertSucceeds(
      setDoc(doc(officer.firestore(), "repairServices/service1"), repairServiceData("officer"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "repairServices/service2"), repairServiceData("alice"))
    );
    await assertFails(
      setDoc(doc(anon.firestore(), "repairServices/service3"), repairServiceData("anon"))
    );
    await assertFails(
      setDoc(
        doc(officer.firestore(), "repairServices/service4"),
        repairServiceData("officer", { phone: "12345" })
      )
    );
    await assertFails(
      setDoc(
        doc(officer.firestore(), "repairServices/service5"),
        repairServiceData("officer", { services: ["repair", "diving"] })
      )
    );
    await assertFails(
      setDoc(
        doc(officer.firestore(), "repairServices/service6"),
        repairServiceData("officer", { services: [] })
      )
    );

    await assertSucceeds(
      updateDoc(doc(officer.firestore(), "repairServices/service1"), {
        isLive: false,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(alice.firestore(), "repairServices/service1"), {
        isLive: true,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(officer.firestore(), "repairServices/service1")));
  });

  it("lets users log roadside requests and only track their own", async () => {
    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    const officer = env.authenticatedContext("officer", { police: true });
    const anon = env.unauthenticatedContext();

    await assertSucceeds(
      setDoc(doc(alice.firestore(), "repairRequests/request1"), repairRequestData("alice"))
    );
    await assertFails(
      setDoc(doc(anon.firestore(), "repairRequests/request2"), repairRequestData("anon"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "repairRequests/request3"), repairRequestData("bob"))
    );
    await assertFails(
      setDoc(
        doc(alice.firestore(), "repairRequests/request4"),
        repairRequestData("alice", { issue: "ufo" })
      )
    );
    await assertFails(
      setDoc(
        doc(alice.firestore(), "repairRequests/request5"),
        repairRequestData("alice", { status: "resolved" })
      )
    );

    await assertSucceeds(getDoc(doc(alice.firestore(), "repairRequests/request1")));
    await assertFails(getDoc(doc(bob.firestore(), "repairRequests/request1")));
    await assertSucceeds(getDoc(doc(officer.firestore(), "repairRequests/request1")));

    await assertSucceeds(
      updateDoc(doc(alice.firestore(), "repairRequests/request1"), {
        status: "resolved",
        updatedAt: serverTimestamp(),
      })
    );
    // Already resolved: a second status change must fail.
    await assertFails(
      updateDoc(doc(alice.firestore(), "repairRequests/request1"), {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(deleteDoc(doc(alice.firestore(), "repairRequests/request1")));
  });
});

describe("Firestore self-parking rules", () => {
  it("lets a signed-in driver park and release their own vehicle atomically", async () => {
    await seed(async (firestore) => {
      await setDoc(doc(firestore, "slots/lot1_A1"), slotData("lot1", "A1"));
    });
    const alice = env.authenticatedContext("alice").firestore();

    await assertSucceeds(
      parkBatch(alice, { vehicleId: "v1", slotId: "lot1_A1", slotNumber: "A1", ownerUid: "alice" })
    );
    const slotSnap = await getDoc(doc(alice, "slots/lot1_A1"));
    expect(slotSnap.data().status).toBe("occupied");
    expect(slotSnap.data().currentVehicleId).toBe("v1");

    await assertSucceeds(releaseBatch(alice, { vehicleId: "v1", slotId: "lot1_A1" }));
    const releasedSlot = await getDoc(doc(alice, "slots/lot1_A1"));
    expect(releasedSlot.data().status).toBe("vacant");
    expect(releasedSlot.data().currentVehicleId).toBe("");
    const releasedVehicle = await getDoc(doc(alice, "vehicles/v1"));
    expect(releasedVehicle.data().status).toBe("left");
  });

  it("rejects forged ownership, ghost vehicles, and mismatched slots", async () => {
    await seed(async (firestore) => {
      await Promise.all([
        setDoc(doc(firestore, "slots/lot1_A1"), slotData("lot1", "A1")),
        setDoc(doc(firestore, "slots/lot1_A2"), slotData("lot1", "A2")),
        setDoc(
          doc(firestore, "vehicles/v-bob"),
          vehicleData("lot1", { ownerUid: "bob", selectedSlot: "A2" })
        ),
      ]);
    });
    const alice = env.authenticatedContext("alice").firestore();

    // Cannot claim another user's identity on the vehicle document.
    await assertFails(
      parkBatch(alice, { vehicleId: "v-forged", slotId: "lot1_A1", slotNumber: "A1", ownerUid: "bob" })
    );
    // Cannot occupy a slot with a vehicle someone else owns.
    const stealBatch = writeBatch(alice);
    stealBatch.update(doc(alice, "slots/lot1_A2"), {
      status: "occupied",
      currentVehicleId: "v-bob",
      updatedAt: serverTimestamp(),
    });
    await assertFails(stealBatch.commit());
    // Cannot mark a slot occupied without a matching vehicle document.
    const ghostBatch = writeBatch(alice);
    ghostBatch.update(doc(alice, "slots/lot1_A1"), {
      status: "occupied",
      currentVehicleId: "ghost",
      updatedAt: serverTimestamp(),
    });
    await assertFails(ghostBatch.commit());
    // Vehicle's selectedSlot must match the slot being occupied.
    await assertFails(
      parkBatch(alice, { vehicleId: "v-mismatch", slotId: "lot1_A1", slotNumber: "A9", ownerUid: "alice" })
    );
    // The slot must not be taken over while another vehicle is linked to it.
    await seed(async (firestore) => {
      await setDoc(
        doc(firestore, "slots/lot1_A3"),
        slotData("lot1", "A3", { status: "occupied", currentVehicleId: "v-bob" })
      );
    });
    await assertFails(
      parkBatch(alice, { vehicleId: "v-late", slotId: "lot1_A3", slotNumber: "A3", ownerUid: "alice" })
    );
  });

  it("does not let another user release someone else's parked vehicle", async () => {
    await seed(async (firestore) => {
      await Promise.all([
        setDoc(doc(firestore, "slots/lot1_A1"), slotData("lot1", "A1")),
        setDoc(
          doc(firestore, "vehicles/v-alice"),
          vehicleData("lot1", { ownerUid: "alice", selectedSlot: "A1" })
        ),
      ]);
    });
    await seed(async (firestore) => {
      await updateDoc(doc(firestore, "slots/lot1_A1"), {
        status: "occupied",
        currentVehicleId: "v-alice",
      });
    });
    const bob = env.authenticatedContext("bob").firestore();

    await assertFails(releaseBatch(bob, { vehicleId: "v-alice", slotId: "lot1_A1" }));
    await assertFails(updateDoc(doc(bob, "vehicles/v-alice"), { status: "left", updatedAt: serverTimestamp() }));
    // Bob also cannot overwrite the vehicle to make it his own.
    await assertFails(
      updateDoc(doc(bob, "vehicles/v-alice"), {
        status: "left",
        ownerUid: "bob",
        updatedAt: serverTimestamp(),
      })
    );
  });
});

describe("Storage rules", () => {
  it("allows only the owner to upload, read, and delete a licence file", async () => {
    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    const officer = env.authenticatedContext("officer", { police: true });
    const anon = env.unauthenticatedContext();
    const alicePath = "licenses/alice/license.png";

    await assertSucceeds(
      uploadBytes(
        storageRef(alice.storage(bucketUrl), alicePath),
        new Blob(["png"], { type: "image/png" }),
        { contentType: "image/png" }
      )
    );
    await assertFails(
      uploadBytes(
        storageRef(alice.storage(bucketUrl), alicePath),
        new Blob([new Uint8Array(6 * 1024 * 1024)], { type: "image/png" }),
        { contentType: "image/png" }
      )
    );
    await assertFails(
      uploadBytes(
        storageRef(alice.storage(bucketUrl), "licenses/alice/other.png"),
        new Blob(["png"], { type: "image/png" }),
        { contentType: "image/png" }
      )
    );
    await assertFails(
      uploadBytes(
        storageRef(bob.storage(bucketUrl), alicePath),
        new Blob(["png"], { type: "image/png" }),
        { contentType: "image/png" }
      )
    );
    await assertFails(
      uploadBytes(
        storageRef(anon.storage(bucketUrl), alicePath),
        new Blob(["png"], { type: "image/png" }),
        { contentType: "image/png" }
      )
    );
    await assertFails(
      getMetadata(storageRef(bob.storage(bucketUrl), alicePath))
    );
    await assertSucceeds(
      getMetadata(storageRef(officer.storage(bucketUrl), alicePath))
    );
    await assertFails(
      deleteObject(storageRef(bob.storage(bucketUrl), alicePath))
    );
    await assertSucceeds(
      deleteObject(storageRef(alice.storage(bucketUrl), alicePath))
    );
  });
});

describe("AI dispatcher rules", () => {
  it("lets anyone read aiInsights but blocks client writes", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "aiInsights/public-insight"), {
        hotspot: "Saat Rasta",
        timeBucket: "2026-12-14T18:00",
        demandScore: 5,
        supplyScore: 2,
        gap: 3,
        confidence: 0.8,
        reasons: ["Baseline demand from historical patterns"],
        recommendedAction: "Monitor this hotspot",
        generatedAt: now(),
        modelVersion: "speedo-ai-dispatcher-v2",
      });
    });

    const anon = env.unauthenticatedContext();
    const alice = env.authenticatedContext("alice");
    await assertSucceeds(
      getDoc(doc(anon.firestore(), "aiInsights/public-insight"))
    );
    await assertFails(
      setDoc(doc(alice.firestore(), "aiInsights/forged"), {
        hotspot: "Saat Rasta",
        demandScore: 999,
      })
    );
  });

  it("only lets authorities read aiCommandAudit", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "aiCommandAudit/audit1"), {
        userUid: "alice",
        intent: "book_ride",
        source: "rules",
        createdAt: now(),
        modelVersion: "speedo-ai-dispatcher-v2",
      });
    });

    const alice = env.authenticatedContext("alice");
    const officer = env.authenticatedContext("officer", { police: true });
    await assertFails(
      getDoc(doc(alice.firestore(), "aiCommandAudit/audit1"))
    );
    await assertSucceeds(
      getDoc(doc(officer.firestore(), "aiCommandAudit/audit1"))
    );
  });
});

describe("Realtime Database rules", () => {
  it("only lets a signed-in user write and read their own buzzer", async () => {
    const alice = env.authenticatedContext("alice");
    const bob = env.authenticatedContext("bob");
    const aliceDb = alice.database(databaseUrl);
    const bobDb = bob.database(databaseUrl);

    await assertSucceeds(
      databaseSet(databaseRef(aliceDb, "buzzers/alice"), {
        active: true,
        updatedAt: Date.now(),
        userUid: "alice",
      })
    );
    await assertSucceeds(databaseGet(databaseRef(aliceDb, "buzzers/alice")));
    await assertFails(
      databaseSet(databaseRef(bobDb, "buzzers/alice"), {
        active: true,
        updatedAt: Date.now(),
        userUid: "alice",
      })
    );
    await assertFails(databaseGet(databaseRef(bobDb, "buzzers/alice")));
  });
});

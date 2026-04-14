// src/pages/RiderPage.jsx
import { useEffect, useState } from "react";
import { auth, db } from "./Firebase";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";   // correct file
import { createT } from "./i18n";
import ThreeSecondAd from "./ThreeSecondAd";

import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  getDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import "./rider.css";

const PLACES = [
  "Solapur Railway Station",
  "Central Bus Stand Shivaji Chowk",
  "Solapur Near Bus Stand",
  "Saat Rasta",
  "Rajendra Chowk",
  "Park Chowk",
  "Lucky Chowk",
  "Ashok Chowk",
  "Kontam Chowk",
  "Shivaji Chowk",
  "Chatrapati Sambhaji Chowk",
  "Saraf Katta Market",
  "Market Yard Chowk",
  "Jule Solapur Road",
  "Navipeth",
  "Bhande Gully",
  "Siddheshwar Temple and Lake",
  "Bhuikot Fort",
  "Rukmini Temple",
  "Dharmaveer Sambhaji Lake Garden",
  "Mahatma Gandhi Zoo",
  "Indira Gandhi Stadium",
  "Abhijit Kadam Institute of Management and Social Sciences, Solapur",
  "Walchand Institute of Technology",
  "N B Navale Sinhgad College of Engineering",
  "Nagesh Karajagi Orchid College of Engineering and Technology",
  "Dr V M Government Medical College",
  "Ashwini Rural Medical College",
  "Government Polytechnic Solapur",
  "Rukmai Institute of Technology",
  "DGB Dayanand College of Arts and Science",
  "Sangameshwar College",
  "Rajashri Shahu Law College",
  "Punyashlok Ahilyadevi Holkar Solapur University",
  "AG Patil Institute of Technology",
  "Industrial Training Institute Solapur",
  "Gandhi Natha Rangaji Homoeopathic College",
  "Hotgi Road",
  "Vijapur Road",
  "Gandhi Nagar Kambar Talav",
];

function RiderPage() {
  const [startArea, setStartArea] = useState("");
  const [endArea, setEndArea] = useState("");
  const [timeWindowStart, setTimeWindowStart] = useState("");
  const [timeWindowEnd, setTimeWindowEnd] = useState("");
  const [seats, setSeats] = useState(1);
  const [charge, setCharge] = useState("");
  const [requests, setRequests] = useState([]);
  const [trafficMessage, setTrafficMessage] = useState("");
  const [licenceStatus, setLicenceStatus] = useState("none");
  const [showAd, setShowAd] = useState(false); // NEW
  const { showToast } = useToast();

  const { language } = useLanguage();
  const t = createT(language);

  const isTimeAllowed = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const hours = d.getHours();
    return hours >= 6 && hours < 22;
  };

  // Load rider licenceStatus
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const userRef = doc(db, "users", user.uid);
    getDoc(userRef)
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setLicenceStatus(data.licenceStatus || "none");
        } else {
          setLicenceStatus("none");
        }
      })
      .catch(() => {
        setLicenceStatus("none");
      });
  }, []);

  const handleCreateRoute = async () => {
    const user = auth.currentUser;
    if (!user) {
      showToast(t("rider_toast_login"), "error");
      return;
    }

    if (!startArea || !endArea || !timeWindowStart || !timeWindowEnd) {
      showToast(t("rider_toast_fill_fields"), "error");
      return;
    }

    if (!charge || Number(charge) <= 0) {
      showToast(t("rider_toast_charge_invalid"), "error");
      return;
    }

    if (!isTimeAllowed(timeWindowStart) || !isTimeAllowed(timeWindowEnd)) {
      showToast(t("rider_toast_time_not_allowed"), "error");
      return;
    }

    try {
      await addDoc(collection(db, "routes"), {
        riderId: user.uid,
        riderName: user.email || "Rider",
        startArea,
        endArea,
        timeWindowStart: new Date(timeWindowStart),
        timeWindowEnd: new Date(timeWindowEnd),
        seatsAvailable: Number(seats),
        charge: Number(charge),
        status: "active",
        createdAt: serverTimestamp(),
      });
      showToast(t("rider_toast_created"), "success");
      setStartArea("");
      setEndArea("");
      setTimeWindowStart("");
      setTimeWindowEnd("");
      setSeats(1);
      setCharge("");
      setShowAd(true); // NEW: show 3s ad after successful create
    } catch {
      showToast(t("rider_toast_create_error"), "error");
    }
  };

  // Listen to incoming ride requests
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const qReq = query(
      collection(db, "rideRequests"),
      where("riderId", "==", user.uid),
      where("status", "==", "pending")
    );

    const unsub = onSnapshot(qReq, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRequests(list);
    });

    return () => unsub();
  }, []);

  // Latest traffic update
  useEffect(() => {
    const qTraffic = query(
      collection(db, "trafficUpdates"),
      orderBy("createdAt", "desc"),
      limit(1)
    );

    const unsub = onSnapshot(qTraffic, (snap) => {
      if (!snap.empty) {
        const docData = snap.docs[0].data();
        setTrafficMessage(docData.message || "");
      } else {
        setTrafficMessage("");
      }
    });

    return () => unsub();
  }, []);

  const handleAccept = async (req) => {
    try {
      const riderUserRef = doc(db, "users", req.riderId);
      const riderSnap = await getDoc(riderUserRef);
      const riderData = riderSnap.exists() ? riderSnap.data() : {};

      const routeRef = doc(db, "routes", req.routeId);
      const routeSnap = await getDoc(routeRef);
      const routeData = routeSnap.exists() ? routeSnap.data() : {};

      await updateDoc(doc(db, "rideRequests", req.id), {
        status: "accepted",
        riderName: riderData.name || "",
        riderPhone: riderData.phone || "",
        vehicleRegNo: riderData.vehicleRegNo || "",
        riderRatingAvg: riderData.ratingAvg || 0,
        charge: Number(routeData.charge || 0),
      });

      showToast(t("rider_toast_accept"), "success");
    } catch {
      showToast(t("rider_toast_accept_error"), "error");
    }
  };

  const handleReject = async (req) => {
    try {
      await updateDoc(doc(db, "rideRequests", req.id), {
        status: "rejected",
      });
      showToast(t("rider_toast_reject"), "info");
    } catch {
      showToast(t("rider_toast_reject_error"), "error");
    }
  };

  const statusKeyMap = {
    none: "rider_status_none",
    pending: "rider_status_pending",
    verified: "rider_status_verified",
    rejected: "rider_status_rejected",
  };

  return (
    <div className="rider-page">
      <section className="rider-top">
        <div className="rider-header">
          <h1 className="rider-title">{t("rider_title")}</h1>
          <p className="rider-subtitle">{t("rider_subtitle")}</p>
        </div>

        {/* Verification status card */}
        <div className="rider-verification-card">
          <div className="rider-verification-header">
            <h2>{t("rider_verification_title")}</h2>
            <span
              className={`rider-verification-badge rider-verification-badge--${licenceStatus}`}
            >
              {t(statusKeyMap[licenceStatus] || "rider_status_none")}
            </span>
          </div>
          <p className="rider-verification-text">
            {t("rider_verification_text")}
          </p>
        </div>

        {trafficMessage && (
          <div className="rider-traffic-banner">
            <span className="rider-traffic-label">
              {t("rider_traffic_label")}
            </span>
            <span className="rider-traffic-text">{trafficMessage}</span>
          </div>
        )}

        <div className="rider-form-card">
          <h2 className="rider-form-title">{t("rider_form_title")}</h2>
          <p className="rider-form-help">{t("rider_form_help")}</p>

          <div className="rider-form-grid">
            <div className="field">
              <label className="field-label">
                {t("rider_pickup_label")} <i className="ri-map-pin-fill"></i>
              </label>
              <select
                className="field-input"
                value={startArea}
                onChange={(e) => setStartArea(e.target.value)}
              >
                <option value="">{t("rider_pickup_placeholder")}</option>
                {PLACES.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_drop_label")} <i className="ri-map-pin-fill"></i>
              </label>
              <select
                className="field-input"
                value={endArea}
                onChange={(e) => setEndArea(e.target.value)}
              >
                <option value="">{t("rider_drop_placeholder")}</option>
                {PLACES.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_start_time_label")}
              </label>
              <input
                type="datetime-local"
                className="field-input"
                value={timeWindowStart}
                onChange={(e) => setTimeWindowStart(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_end_time_label")}
              </label>
              <input
                type="datetime-local"
                className="field-input"
                value={timeWindowEnd}
                onChange={(e) => setTimeWindowEnd(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_seats_label")}
              </label>
              <input
                type="number"
                min={1}
                className="field-input"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_charge_label")}
              </label>
              <input
                type="number"
                min={1}
                className="field-input"
                value={charge}
                onChange={(e) => setCharge(e.target.value)}
              />
            </div>

            <div className="field field-button">
              <button
                className="btn-primary"
                id="button1"
                onClick={handleCreateRoute}
              >
                {t("rider_create_button")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rider-requests-section">
        <div className="rider-requests-header">
          <h2 className="rider-requests-title">
            {t("rider_requests_title")}
          </h2>
          <p className="rider-requests-subtitle">
            {t("rider_requests_subtitle")}
          </p>
        </div>

        {requests.length === 0 && (
          <p className="rider-requests-empty">
            {t("rider_requests_empty")}
          </p>
        )}

        <div className="rider-requests-list">
          {requests.map((req) => (
            <div key={req.id} className="rider-request-card">
              <div className="rider-request-main">
                <p className="rider-request-id">
                  {t("rider_request_passenger_id")}{" "}
                  <span>{req.passengerId}</span>
                </p>
                <p className="rider-request-route">
                  {t("rider_request_route_id")} <span>{req.routeId}</span>
                </p>
              </div>

              <div className="rider-request-actions">
                <button
                  className="btn-primary btn-primary--sm"
                  onClick={() => handleAccept(req)}
                >
                  {t("rider_request_accept")}
                </button>
                <button
                  className="btn-secondary btn-secondary--danger"
                  onClick={() => handleReject(req)}
                >
                  {t("rider_request_reject")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showAd && <ThreeSecondAd onClose={() => setShowAd(false)} />} {/* NEW */}
    </div>
  );
}

export default RiderPage;

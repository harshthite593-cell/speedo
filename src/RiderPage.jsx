import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./Firebase";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";
import { PLACES } from "./data/places";
import { isActiveTraffic } from "./utils/traffic";
import { isValidTimeWindow } from "./utils/validation";
import {
  acceptRideRequest,
  pendingRideRequestQuery,
  rejectRideRequest,
} from "./services/rides";
import ThreeSecondAd from "./ThreeSecondAd";
import "./rider.css";

const statusKeyMap = {
  none: "rider_status_none",
  pending: "rider_status_pending",
  verified: "rider_status_verified",
  rejected: "rider_status_rejected",
};

export default function RiderPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);

  const [startArea, setStartArea] = useState("");
  const [endArea, setEndArea] = useState("");
  const [timeWindowStart, setTimeWindowStart] = useState("");
  const [timeWindowEnd, setTimeWindowEnd] = useState("");
  const [seats, setSeats] = useState(1);
  const [charge, setCharge] = useState("");
  const [requests, setRequests] = useState([]);
  const [trafficMessage, setTrafficMessage] = useState("");
  const [riderVerificationStatus, setRiderVerificationStatus] = useState("none");
  const [showAd, setShowAd] = useState(false);

  const isVerified = riderVerificationStatus === "verified";

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    getDoc(doc(db, "users", user.uid))
      .then((snapshot) => {
        if (cancelled) return;
        setRiderVerificationStatus(
          snapshot.exists() ? snapshot.data().riderVerificationStatus || "none" : "none"
        );
      })
      .catch(() => {
        if (!cancelled) setRiderVerificationStatus("none");
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    const unsubscribe = onSnapshot(
      pendingRideRequestQuery(user.uid),
      (snapshot) => {
        setRequests(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
      },
      () => showToast(t("rider_request_load_error"), "error")
    );
    return () => unsubscribe();
  }, [user, showToast, t]);

  useEffect(() => {
    const trafficQuery = query(
      collection(db, "trafficUpdates"),
      orderBy("createdAt", "desc"),
      limit(10)
    );
    const unsubscribe = onSnapshot(
      trafficQuery,
      (snapshot) => {
        const active = snapshot.docs
          .map((item) => item.data())
          .filter((item) => isActiveTraffic(item))[0];
        setTrafficMessage(active?.message || "");
      },
      () => showToast(t("rider_traffic_load_error"), "error")
    );
    return () => unsubscribe();
  }, [showToast, t]);

  const handleCreateRoute = async () => {
    if (!user) {
      showToast(t("rider_toast_login"), "error");
      return;
    }
    if (!isVerified) {
      showToast(t("rider_toast_verification_required"), "error");
      return;
    }
    if (!startArea || !endArea || !timeWindowStart || !timeWindowEnd) {
      showToast(t("rider_toast_fill_fields"), "error");
      return;
    }
    const seatCount = Number(seats);
    const chargeAmount = Number(charge);
    if (!Number.isInteger(seatCount) || seatCount < 1 || seatCount > 10) {
      showToast(t("rider_toast_seats_invalid"), "error");
      return;
    }
    if (!Number.isFinite(chargeAmount) || chargeAmount <= 0 || chargeAmount > 10000) {
      showToast(t("rider_toast_charge_invalid"), "error");
      return;
    }
    if (!isValidTimeWindow(timeWindowStart, timeWindowEnd)) {
      showToast(t("rider_toast_time_not_allowed"), "error");
      return;
    }

    try {
      await addDoc(collection(db, "routes"), {
        riderId: user.uid,
        riderName: user.displayName || t("common_rider"),
        startArea,
        endArea,
        timeWindowStart: new Date(timeWindowStart),
        timeWindowEnd: new Date(timeWindowEnd),
        seatsAvailable: seatCount,
        charge: chargeAmount,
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
      setShowAd(true);
    } catch {
      showToast(t("rider_toast_create_error"), "error");
    }
  };

  const handleAccept = async (request) => {
    try {
      await acceptRideRequest(request.id, user.uid);
      showToast(t("rider_toast_accept"), "success");
    } catch {
      showToast(t("rider_toast_accept_error"), "error");
    }
  };

  const handleReject = async (request) => {
    try {
      await rejectRideRequest(request.id, user.uid);
      showToast(t("rider_toast_reject"), "info");
    } catch {
      showToast(t("rider_toast_reject_error"), "error");
    }
  };

  return (
    <div className="rider-page">
      <section className="rider-top">
        <div className="rider-header">
          <h1 className="rider-title">{t("rider_title")}</h1>
          <p className="rider-subtitle">{t("rider_subtitle")}</p>
        </div>

        <div className="rider-verification-card">
          <div className="rider-verification-header">
            <h2>{t("rider_verification_title")}</h2>
            <span
              className={`rider-verification-badge rider-verification-badge--${riderVerificationStatus}`}
            >
              {t(statusKeyMap[riderVerificationStatus] || "rider_status_none")}
            </span>
          </div>
          <p className="rider-verification-text">{t("rider_verification_text")}</p>
        </div>

        {trafficMessage && (
          <div className="rider-traffic-banner">
            <span className="rider-traffic-label">{t("rider_traffic_label")}</span>
            <span className="rider-traffic-text">{trafficMessage}</span>
          </div>
        )}

        <div className="rider-form-card">
          <h2 className="rider-form-title">{t("rider_form_title")}</h2>
          <p className="rider-form-help">{t("rider_form_help")}</p>

          <div className="rider-form-grid">
            <div className="field">
              <label className="field-label">
                {t("rider_pickup_label")} <i className="ri-map-pin-fill" aria-hidden="true"></i>
              </label>
              <select className="field-input" value={startArea} onChange={(event) => setStartArea(event.target.value)}>
                <option value="">{t("rider_pickup_placeholder")}</option>
                {PLACES.map((place) => <option key={place} value={place}>{place}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">
                {t("rider_drop_label")} <i className="ri-map-pin-fill" aria-hidden="true"></i>
              </label>
              <select className="field-input" value={endArea} onChange={(event) => setEndArea(event.target.value)}>
                <option value="">{t("rider_drop_placeholder")}</option>
                {PLACES.map((place) => <option key={place} value={place}>{place}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">{t("rider_start_time_label")}</label>
              <input type="datetime-local" className="field-input" value={timeWindowStart} onChange={(event) => setTimeWindowStart(event.target.value)} />
            </div>

            <div className="field">
              <label className="field-label">{t("rider_end_time_label")}</label>
              <input type="datetime-local" className="field-input" value={timeWindowEnd} onChange={(event) => setTimeWindowEnd(event.target.value)} />
            </div>

            <div className="field">
              <label className="field-label">{t("rider_seats_label")}</label>
              <input type="number" min={1} max={10} className="field-input" value={seats} onChange={(event) => setSeats(event.target.value)} />
            </div>

            <div className="field">
              <label className="field-label">{t("rider_charge_label")}</label>
              <input type="number" min={1} max={10000} className="field-input" value={charge} onChange={(event) => setCharge(event.target.value)} />
            </div>

            <div className="field field-button">
              <button className="btn-primary" id="button1" onClick={handleCreateRoute} disabled={!isVerified}>
                {t("rider_create_button")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rider-requests-section">
        <div className="rider-requests-header">
          <h2 className="rider-requests-title">{t("rider_requests_title")}</h2>
          <p className="rider-requests-subtitle">{t("rider_requests_subtitle")}</p>
        </div>

        {requests.length === 0 && <p className="rider-requests-empty">{t("rider_requests_empty")}</p>}

        <div className="rider-requests-list">
          {requests.map((request) => (
            <div key={request.id} className="rider-request-card">
              <div className="rider-request-main">
                <p className="rider-request-id">
                  {t("rider_request_passenger_id")} <span>{request.passengerId}</span>
                </p>
                <p className="rider-request-route">
                  {t("rider_request_route_id")} <span>{request.routeId}</span>
                </p>
              </div>
              <div className="rider-request-actions">
                <button className="btn-primary btn-primary--sm" onClick={() => handleAccept(request)}>
                  {t("rider_request_accept")}
                </button>
                <button className="btn-secondary btn-secondary--danger" onClick={() => handleReject(request)}>
                  {t("rider_request_reject")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showAd && <ThreeSecondAd onClose={() => setShowAd(false)} />}
    </div>
  );
}

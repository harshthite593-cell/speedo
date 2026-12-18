import { useEffect, useRef, useState } from "react";
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "./Firebase";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";
import { useBookingCelebration } from "./contexts/BookingCelebrationContext";
import { PLACES } from "./data/places";
import { toDate } from "./utils/dates";
import { isValidRating } from "./utils/validation";
import {
  activeRideRequestQuery,
  createRideRequest,
  getRideCode,
  searchRoutes,
  submitRideRating,
} from "./services/rides";
import LiveRideShare from "./components/LiveRideShare";
import RideTimeline from "./components/RideTimeline";
import "./passenger.css";

export default function PassengerPage() {
  const { user, getIdToken } = useAuth();
  const { showToast } = useToast();
  const booking = useBookingCelebration() || {};
  const { celebrateBooking, requestNotificationPermission } = booking;
  const { language } = useLanguage();
  const t = createT(language);

  const [startArea, setStartArea] = useState("");
  const [endArea, setEndArea] = useState("");
  const [desiredTime, setDesiredTime] = useState("");
  const [routes, setRoutes] = useState([]);
  const [activeRequest, setActiveRequest] = useState(null);
  const activeRequestRef = useRef(null);
  const observedInProgress = useRef(new Set());
  const handledCompletion = useRef(new Set());
  const [vehicleConfirmed, setVehicleConfirmed] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(5);
  const [ratingRequestId, setRatingRequestId] = useState("");
  const [ratingRiderName, setRatingRiderName] = useState("");
  const [busy, setBusy] = useState(false);
  const [rideCode, setRideCode] = useState(null);
  const [reportMessage, setReportMessage] = useState("");
  const [reportRide, setReportRide] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    const unsubscribe = onSnapshot(
      activeRideRequestQuery(user.uid),
      (snapshot) => {
        const requests = snapshot.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .sort(
            (a, b) =>
              (toDate(b.createdAt)?.getTime() || 0) -
              (toDate(a.createdAt)?.getTime() || 0)
          );
        const next = requests[0] || null;
        const previous = activeRequestRef.current;
        if (next?.status === "in_progress") observedInProgress.current.add(next.id);
        if (previous && next && previous.id === next.id && previous.status !== next.status && ["accepted", "in_progress"].includes(next.status)) {
          const message = t(`timeline_notice_${next.status}`);
          showToast(message, "info");
          if (typeof window.Notification === "function" && window.Notification.permission === "granted") {
            try { new window.Notification("Speedo", { body: message, tag: `speedo-${next.id}-${next.status}` }); } catch { /* optional */ }
          }
        }
        activeRequestRef.current = next;
        setActiveRequest(next);
        if (!next) setVehicleConfirmed(false);
      },
      () => showToast(t("passenger_toast_action_error"), "error")
    );
    return () => unsubscribe();
  }, [user, showToast, t]);

  useEffect(() => {
    if (!user) return undefined;
    return onSnapshot(query(collection(db, "rideRequests"), where("passengerId", "==", user.uid), where("status", "==", "completed"), orderBy("endedAt", "desc"), limit(1)), (snapshot) => {
      const completed = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => (toDate(b.endedAt)?.getTime() || 0) - (toDate(a.endedAt)?.getTime() || 0));
      const latest = completed[0] || null;
      setReportRide(latest);
      if (latest && observedInProgress.current.has(latest.id) && !handledCompletion.current.has(latest.id)) {
        handledCompletion.current.add(latest.id);
        setRatingRequestId(latest.id);
        setRatingRiderName(latest.riderName || t("common_rider"));
        setShowRating(true);
        const message = t("timeline_notice_completed");
        showToast(message, "success");
        if (typeof window.Notification === "function" && window.Notification.permission === "granted") {
          try { new window.Notification("Speedo", { body: message, tag: `speedo-${latest.id}-completed` }); } catch { /* optional */ }
        }
      }
    }, () => {});
  }, [user, showToast, t]);

  const handleSearch = async () => {
    if (!startArea || !endArea || !desiredTime) {
      showToast(t("passenger_toast_fill_fields"), "error");
      return;
    }
    setBusy(true);
    try {
      const results = await searchRoutes({ startArea, endArea, desiredTime });
      setRoutes(results);
      if (results.length === 0) showToast(t("passenger_toast_no_routes"), "info");
    } catch {
      showToast(t("passenger_toast_search_error"), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleRequest = async (route) => {
    if (!user) {
      showToast(t("passenger_toast_login"), "error");
      return;
    }
    requestNotificationPermission?.();
    setBusy(true);
    try {
      await createRideRequest({
        route,
        passengerId: user.uid,
        desiredTime,
      });
      if (celebrateBooking) {
        celebrateBooking({
          startArea: route.startArea,
          endArea: route.endArea,
          charge: route.charge,
        });
      } else {
        showToast(t("passenger_toast_request_sent"), "success");
      }
      setVehicleConfirmed(false);
    } catch (error) {
      showToast(
        error?.message === "REQUEST_EXISTS"
          ? t("passenger_toast_request_exists")
          : t("passenger_toast_request_error"),
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGetCode = async () => {
    if (!activeRequest || !vehicleConfirmed) return;
    setBusy(true);
    try { setRideCode(await getRideCode(activeRequest.id, getIdToken)); }
    catch (error) { showToast(error.message || t("ride_code_error"), "error"); }
    finally { setBusy(false); }
  };

  const handleReport = async () => {
    const ride = activeRequest || reportRide;
    if (!ride || !reportMessage.trim()) return;
    setBusy(true);
    try {
      await addDoc(collection(db, "riderReports"), { rideId: ride.id, passengerId: user.uid, riderId: ride.riderId, message: reportMessage.trim(), createdAt: serverTimestamp() });
      setReportMessage("");
      showToast(t("ride_report_sent"), "success");
    } catch { showToast(t("ride_report_error"), "error"); }
    finally { setBusy(false); }
  };

  const handleEmergency = () => {
    window.location.href = "tel:100";
  };

  const handleSubmitRating = async () => {
    if (!ratingRequestId) {
      showToast(t("passenger_toast_rating_missing"), "error");
      return;
    }
    if (!isValidRating(rating)) {
      showToast(t("passenger_toast_rating_invalid"), "error");
      return;
    }
    setBusy(true);
    try {
      await submitRideRating({ requestId: ratingRequestId, rating, getIdToken });
      showToast(t("passenger_toast_rating_thanks"), "success");
      setShowRating(false);
      setRatingRequestId("");
      setRatingRiderName("");
    } catch {
      showToast(t("passenger_toast_rating_error"), "error");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { setRideCode(null); }, [activeRequest?.id, activeRequest?.status]);

  const rideInProgress = activeRequest?.status === "in_progress";
  const charge = Number(activeRequest?.charge || 0);

  return (
    <div className="passenger-page">
      <section className="passenger-top">
        <div className="passenger-header">
          <h1 className="passenger-title">{t("passenger_title")}</h1>
          <p className="passenger-subtitle">{t("passenger_subtitle")}</p>
        </div>

        {(activeRequest?.status === "accepted" || rideInProgress) && (
          <div className="status-banner status-banner--accepted">
            <p className="status-main">
              {t("passenger_status_accepted_by")}{" "}
              <strong className="status-name">
                {activeRequest.riderName || t("common_rider")}
              </strong>
            </p>
            <p className="status-sub">
              {t("passenger_status_contact")}: {activeRequest.riderPhone || t("passenger_status_no_phone")}
            </p>
            <p className="status-sub" id="no">
              {t("passenger_status_vehicle")}:{" "}
              <strong>{activeRequest.vehicleRegNo || t("passenger_status_not_provided")}</strong>
            </p>
            {charge > 0 && (
              <p className="status-sub">
                {t("passenger_status_charge")}: <strong>₹{charge.toFixed(0)}</strong>
              </p>
            )}

            <label className="status-checkbox">
              <input
                type="checkbox"
                checked={vehicleConfirmed}
                onChange={(event) => setVehicleConfirmed(event.target.checked)}
              />
              <span className="checkbox">{t("passenger_confirm_vehicle")}</span>
            </label>

            {vehicleConfirmed && (
              <div className="status-actions">
                <button onClick={handleGetCode} disabled={busy} className="btn-secondary">
                  {t(rideInProgress ? "ride_show_end_code" : "ride_show_start_code")}
                </button>
                <button onClick={handleEmergency} className="btn-danger">
                  {t("passenger_emergency")}
                </button>
              </div>
            )}
            {rideInProgress && <LiveRideShare rideId={activeRequest.id} />}
            {rideCode && <div className="ride-code-display" role="status"><strong>{rideCode.code}</strong><p>{t("ride_code_instruction")}</p></div>}
          </div>
        )}

        <RideTimeline ride={activeRequest || reportRide} t={t} />
        {(activeRequest || reportRide) && <section className="passenger-form-card ride-report">
          <h2>{t("ride_report_title")}</h2>
          <p>{t("ride_report_note")}</p>
          <label htmlFor="ride-report">{t("ride_report_details")}</label>
          <textarea id="ride-report" maxLength={2000} value={reportMessage} onChange={(event) => setReportMessage(event.target.value)} />
          <button className="btn-secondary" disabled={busy || !reportMessage.trim()} onClick={handleReport}>{t("ride_report_send")}</button>
        </section>}

        {activeRequest?.status === "pending" && (
          <div className="status-banner status-banner--pending">
            {t("passenger_status_pending")}
          </div>
        )}

        <div className="passenger-form-card">
          <h2 className="passenger-form-title" id="search">
            {t("passenger_search_title")} <i className="ri-search-line" aria-hidden="true"></i>
          </h2>
          <p className="passenger-form-help">{t("passenger_search_help")}</p>

          <div className="passenger-form-grid">
            <div className="field">
              <label className="field-label">
                {t("passenger_pickup")}<i className="ri-map-pin-fill" aria-hidden="true"></i>
              </label>
              <select value={startArea} onChange={(event) => setStartArea(event.target.value)} className="field-input">
                <option value="">{t("passenger_pickup")}</option>
                {PLACES.map((place) => <option key={place} value={place}>{place}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">
                {t("passenger_drop")}<i className="ri-map-pin-fill" aria-hidden="true"></i>
              </label>
              <select value={endArea} onChange={(event) => setEndArea(event.target.value)} className="field-input">
                <option value="">{t("passenger_drop")}</option>
                {PLACES.map((place) => <option key={place} value={place}>{place}</option>)}
              </select>
            </div>

            <div className="field">
              <label className="field-label">{t("passenger_preferred_time")}</label>
              <input type="datetime-local" value={desiredTime} onChange={(event) => setDesiredTime(event.target.value)} className="field-input" />
            </div>

            <div className="field field-button">
              <button className="btn-primary" id="button2" onClick={handleSearch} disabled={busy}>
                {t("passenger_search_button")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="routes-section">
        <div className="routes-header">
          <h2 className="routes-title">{t("passenger_routes_title")}</h2>
          <p className="routes-subtitle">{t("passenger_routes_subtitle")}</p>
        </div>

        {routes.length === 0 && <p className="routes-empty">{t("passenger_routes_empty")}</p>}

        <div className="routes-list">
          {routes.map((route) => (
            <div key={route.id} className="route-card">
              <div className="route-main">
                <p className="route-path">
                  <span className="route-point route-point--from">{route.startArea}</span>
                  <span className="route-arrow">→</span>
                  <span className="route-point route-point--to">{route.endArea}</span>
                </p>
                <p className="route-rider">
                  {t("passenger_rider")}: <strong>{route.riderName || route.riderId}</strong>
                </p>
              </div>

              <div className="route-meta">
                <p className="route-meta-item">
                  {t("passenger_vehicle")}: <strong>{route.vehicleRegNo || t("passenger_status_not_provided")}</strong>
                </p>
                <p className="route-meta-item">
                  {t("passenger_rating")}:{" "}
                  {Number(route.riderRatingAvg || 0) > 0
                    ? `${Number(route.riderRatingAvg).toFixed(1)} ★`
                    : t("passenger_no_rating")}
                </p>
                <p className="route-meta-item">{t("trust_status")}: <strong>{t(route.riderVerificationStatus === "verified" ? "trust_verified" : "trust_not_verified")}</strong></p>
                <p className="route-meta-item">{t("trust_rating_count", { count: route.riderRatingCount || 0 })}</p>
                <p className="route-meta-item"><small>{t("trust_note")}</small></p>
                <p className="route-meta-item">
                  {t("passenger_seats")}: <strong>{Number(route.seatsAvailable || 0)}</strong>
                </p>
                <p className="route-meta-item">
                  {t("passenger_charge")}:{" "}
                  {Number(route.charge || 0) > 0 ? `₹${Number(route.charge).toFixed(0)}` : t("passenger_status_not_provided")}
                </p>
              </div>

              <div className="route-actions">
                <button className="btn-primary btn-primary--sm" onClick={() => handleRequest(route)} disabled={busy || !!activeRequest}>
                  {t("passenger_request_seat")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showRating && (
        <div className="rating-backdrop" role="dialog" aria-modal="true" aria-label={t("passenger_rate_title")}>
          <div className="rating-modal">
            <h3 className="rating-title">{t("passenger_rate_title")}</h3>
            <p className="rating-rider">
              {t("passenger_rate_rider")}: <strong>{ratingRiderName}</strong>
            </p>

            <label className="rating-field">
              <span>{t("passenger_rate_field")}</span>
              <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="rating-select">
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>{value} ★</option>
                ))}
              </select>
            </label>

            <div className="rating-actions">
              <button className="btn-primary btn-primary--sm" onClick={handleSubmitRating} disabled={busy}>
                {t("passenger_rate_submit")}
              </button>
              <button className="btn-secondary btn-secondary--ghost" onClick={() => setShowRating(false)}>
                {t("passenger_cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

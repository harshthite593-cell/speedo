import { useEffect, useState } from "react";
import { onSnapshot } from "firebase/firestore";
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
  endRide,
  searchRoutes,
  startRide,
  submitRideRating,
} from "./services/rides";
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
  const [vehicleConfirmed, setVehicleConfirmed] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(5);
  const [ratingRequestId, setRatingRequestId] = useState("");
  const [ratingRiderName, setRatingRiderName] = useState("");
  const [busy, setBusy] = useState(false);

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
        setActiveRequest(next);
        if (!next) setVehicleConfirmed(false);
      },
      () => showToast(t("passenger_toast_action_error"), "error")
    );
    return () => unsubscribe();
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

  const handleStartRide = async () => {
    if (!vehicleConfirmed) {
      showToast(t("passenger_toast_vehicle_confirm"), "error");
      return;
    }
    if (!activeRequest || activeRequest.status !== "accepted") return;
    setBusy(true);
    try {
      await startRide(activeRequest.id);
      showToast(t("passenger_toast_start_ride"), "success");
    } catch {
      showToast(t("passenger_toast_action_error"), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleEndRide = async () => {
    if (!vehicleConfirmed) {
      showToast(t("passenger_toast_vehicle_confirm"), "error");
      return;
    }
    if (!activeRequest || activeRequest.status !== "in_progress") {
      showToast(t("passenger_toast_end_ride"), "error");
      return;
    }
    setBusy(true);
    try {
      await endRide(activeRequest.id);
      setRatingRequestId(activeRequest.id);
      setRatingRiderName(activeRequest.riderName || t("common_rider"));
      setShowRating(true);
    } catch {
      showToast(t("passenger_toast_action_error"), "error");
    } finally {
      setBusy(false);
    }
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
                <button onClick={handleStartRide} disabled={rideInProgress || busy} className="btn-secondary">
                  {rideInProgress ? t("passenger_ride_in_progress") : t("passenger_start_ride")}
                </button>
                <button onClick={handleEndRide} disabled={!rideInProgress || busy} className="btn-secondary">
                  {t("passenger_end_ride")}
                </button>
                <button onClick={handleEmergency} className="btn-danger">
                  {t("passenger_emergency")}
                </button>
              </div>
            )}
          </div>
        )}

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

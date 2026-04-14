// src/pages/TrafficPolicePage.jsx
import { useState } from "react";
import { db } from "./Firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import "./traffic.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useNavigate } from "react-router-dom"; // NEW

const HOTSPOTS = [
  "Saat Rasta",
  "Market Yard Chowk",
  "Shivaji Chowk",
  "Solapur Railway Station",
  "Central Bus Stand Shivaji Chowk",
  "Hotgi Road",
  "Vijapur Road",
];

const REASONS = [
  "accident",
  "vehicle_jam",
  "roadwork",
  "public_function",
  "weather_disaster",
  "checkpoint",
  "other",
];

function TrafficPolicePage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [policeId, setPoliceId] = useState("");
  const [policePassword, setPolicePassword] = useState("");
  const [message, setMessage] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [hotspot, setHotspot] = useState("");
  const [reason, setReason] = useState("");
  const { showToast } = useToast();

  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate(); // NEW

  const handleLogin = () => {
    if (policeId === "police" && policePassword === "police333") {
      setLoggedIn(true);
      showToast(t("police_toast_login_ok"), "success");
    } else {
      showToast(t("police_toast_login_fail"), "error");
    }
  };

  const handleUpdateTraffic = async () => {
    if (!message.trim()) {
      showToast(t("police_toast_msg_required"), "error");
      return;
    }
    if (!durationMinutes || durationMinutes <= 0) {
      showToast(t("police_toast_duration_invalid"), "error");
      return;
    }
    if (!hotspot) {
      showToast(t("police_toast_hotspot_required"), "error");
      return;
    }
    if (!reason) {
      showToast(t("police_toast_reason_required"), "error");
      return;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000);

    try {
      await addDoc(collection(db, "trafficUpdates"), {
        message: message.trim(),
        hotspot,
        reason,
        createdAt: serverTimestamp(),
        expiresAt,
      });
      showToast(t("police_toast_update_ok"), "success");
      setMessage("");
      setDurationMinutes(30);
      setHotspot("");
      setReason("");
    } catch {
      showToast(t("police_toast_update_error"), "error");
    }
  };

  if (!loggedIn) {
    return (
      <div className="traffic-page">
        <div className="traffic-card">
          <div className="traffic-header">
            <h1 className="traffic-title">{t("police_login_title")}</h1>
            <p className="traffic-subtitle">
              {t("police_login_subtitle")}
            </p>
          </div>

          <div className="traffic-form">
            <label className="traffic-label">
              {t("police_login_id_label")}
              <input
                className="traffic-input"
                placeholder={t("police_login_id_placeholder")}
                value={policeId}
                onChange={(e) => setPoliceId(e.target.value)}
              />
            </label>

            <label className="traffic-label">
              {t("police_login_password_label")}
              <input
                className="traffic-input"
                placeholder={t("police_login_password_placeholder")}
                type="password"
                value={policePassword}
                onChange={(e) => setPolicePassword(e.target.value)}
              />
            </label>

            <button className="traffic-btn-primary" onClick={handleLogin}>
              {t("police_login_button")}
            </button>

            <p className="traffic-note">
              {t("police_login_note")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="traffic-page">
      <div className="traffic-card traffic-card--wide">
        <div className="traffic-header">
          <h1 className="traffic-title">{t("police_panel_title")}</h1>
          <p className="traffic-subtitle">
            {t("police_panel_subtitle")}
          </p>

          {/* NEW: button to go to verify riders page */}
          <button
            className="traffic-btn-secondary traffic-btn-verify"
            onClick={() => navigate("/police-riders")}
          >
            {t("police_verify_button")}
          </button>
        </div>

        <div className="traffic-panel-grid">
          <div className="traffic-panel-left">
            <label className="traffic-label">
              {t("police_hotspot_label")}
              <select
                className="traffic-input"
                value={hotspot}
                onChange={(e) => setHotspot(e.target.value)}
              >
                <option value="">
                  {t("police_hotspot_placeholder")}
                </option>
                {HOTSPOTS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>

            <label className="traffic-label">
              {t("police_reason_label")}
              <select
                className="traffic-input"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="">
                  {t("police_reason_placeholder")}
                </option>
                <option value="accident">
                  {t("police_reason_accident")}
                </option>
                <option value="vehicle_jam">
                  {t("police_reason_vehicle_jam")}
                </option>
                <option value="roadwork">
                  {t("police_reason_roadwork")}
                </option>
                <option value="public_function">
                  {t("police_reason_public_function")}
                </option>
                <option value="weather_disaster">
                  {t("police_reason_weather_disaster")}
                </option>
                <option value="checkpoint">
                  {t("police_reason_checkpoint")}
                </option>
                <option value="other">
                  {t("police_reason_other")}
                </option>
              </select>
            </label>

            <label className="traffic-label">
              {t("police_msg_label")}
              <textarea
                className="traffic-textarea"
                placeholder={t("police_msg_placeholder")}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
              />
            </label>

            <label className="traffic-label traffic-label-inline">
              <span>{t("police_duration_label")}</span>
              <input
                className="traffic-input traffic-input--short"
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                placeholder="30"
              />
            </label>

            <button
              className="traffic-btn-primary traffic-btn-primary--inline"
              onClick={handleUpdateTraffic}
            >
              {t("police_post_button")}
            </button>
          </div>

          <div className="traffic-panel-right">
            <h2 className="traffic-right-title">
              {t("police_preview_title")}
            </h2>
            <p className="traffic-right-text">
              {t("police_preview_text")}
            </p>
            <ul className="traffic-right-list">
              <li>{t("police_preview_point_1")}</li>
              <li>{t("police_preview_point_2")}</li>
              <li>{t("police_preview_point_3")}</li>
            </ul>
            <p className="traffic-right-footnote">
              {t("police_preview_tip")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TrafficPolicePage;

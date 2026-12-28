import { useState } from "react";
import { db } from "./Firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import "./traffic.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { TRAFFIC_HOTSPOTS } from "./data/places";
import CrowdPoliceQueue from "./components/CrowdPoliceQueue";

const REASONS = [
  "accident",
  "vehicle_jam",
  "roadwork",
  "public_function",
  "weather_disaster",
  "checkpoint",
  "other",
];

export default function TrafficPolicePage() {
  const [message, setMessage] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [hotspot, setHotspot] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleUpdateTraffic = async () => {
    if (!message.trim()) {
      showToast(t("police_toast_msg_required"), "error");
      return;
    }
    if (!Number.isFinite(Number(durationMinutes)) || Number(durationMinutes) <= 0) {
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
    const duration = Number(durationMinutes);
    const expiresAt = new Date(now.getTime() + duration * 60 * 1000);
    setSubmitting(true);

    try {
      await addDoc(collection(db, "trafficUpdates"), {
        message: message.trim(),
        place: hotspot,
        hotspot,
        reason,
        durationMinutes: duration,
        createdAt: serverTimestamp(),
        expiresAt,
        createdBy: user.uid,
      });
      showToast(t("police_toast_update_ok"), "success");
      setMessage("");
      setDurationMinutes(30);
      setHotspot("");
      setReason("");
    } catch {
      showToast(t("police_toast_update_error"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="traffic-page">
      <div className="traffic-card traffic-card--wide">
        <div className="traffic-header">
          <h1 className="traffic-title">{t("police_panel_title")}</h1>
          <p className="traffic-subtitle">{t("police_panel_subtitle")}</p>
          <button className="traffic-btn-secondary traffic-btn-verify" onClick={() => navigate("/police-riders")}>
            {t("police_verify_button")}
          </button>
        </div>

        <div className="traffic-panel-grid">
          <div className="traffic-panel-left">
            <label className="traffic-label">
              {t("police_hotspot_label")}
              <select className="traffic-input" value={hotspot} onChange={(event) => setHotspot(event.target.value)}>
                <option value="">{t("police_hotspot_placeholder")}</option>
                {TRAFFIC_HOTSPOTS.map((place) => <option key={place} value={place}>{place}</option>)}
              </select>
            </label>

            <label className="traffic-label">
              {t("police_reason_label")}
              <select className="traffic-input" value={reason} onChange={(event) => setReason(event.target.value)}>
                <option value="">{t("police_reason_placeholder")}</option>
                {REASONS.map((item) => <option key={item} value={item}>{t(`police_reason_${item}`)}</option>)}
              </select>
            </label>

            <label className="traffic-label">
              {t("police_msg_label")}
              <textarea
                className="traffic-textarea"
                placeholder={t("police_msg_placeholder")}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={5}
                maxLength={1000}
              />
            </label>

            <label className="traffic-label traffic-label-inline">
              <span>{t("police_duration_label")}</span>
              <input
                className="traffic-input traffic-input--short"
                type="number"
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(Number(event.target.value))}
                placeholder="30"
              />
            </label>

            <button
              className="traffic-btn-primary traffic-btn-primary--inline"
              onClick={handleUpdateTraffic}
              disabled={submitting}
            >
              {t("police_post_button")}
            </button>
          </div>

          <div className="traffic-panel-right">
            <h2 className="traffic-right-title">{t("police_preview_title")}</h2>
            <p className="traffic-right-text">{t("police_preview_text")}</p>
            <ul className="traffic-right-list">
              <li>{t("police_preview_point_1")}</li>
              <li>{t("police_preview_point_2")}</li>
              <li>{t("police_preview_point_3")}</li>
            </ul>
            <p className="traffic-right-footnote">{t("police_preview_tip")}</p>
          </div>
        </div>
      </div>

      <CrowdPoliceQueue />
    </div>
  );
}

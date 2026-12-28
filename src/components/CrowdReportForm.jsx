import { useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../Firebase";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useToast } from "../ToastContext";
import { PLACES } from "../data/places";
import {
  CROWD_KINDS,
  CROWD_SEVERITIES,
  isValidCrowdNote,
  normalizeCrowdDuration,
  normalizeCrowdKind,
  normalizeCrowdSeverity,
} from "../utils/crowd";
import "../crowd.css";

export default function CrowdReportForm() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const { showToast } = useToast();

  const [place, setPlace] = useState("");
  const [kind, setKind] = useState("");
  const [severity, setSeverity] = useState("");
  const [note, setNote] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="crowd-card crowd-card--muted">
        <h3 className="crowd-card-title">{t("crowd_section_title")}</h3>
        <p className="crowd-card-text">
          {t("crowd_signin_note")}{" "}
          <Link to="/login" className="crowd-signin-link">
            {t("crowd_signin_action")}
          </Link>
        </p>
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validKind = normalizeCrowdKind(kind);
    const validSeverity = normalizeCrowdSeverity(severity);
    const validDuration = normalizeCrowdDuration(durationMinutes);
    if (!PLACES.includes(place)) {
      showToast(t("crowd_error_place_required"), "error");
      return;
    }
    if (!validKind) {
      showToast(t("crowd_error_kind_required"), "error");
      return;
    }
    if (!validSeverity) {
      showToast(t("crowd_error_severity_required"), "error");
      return;
    }
    if (!validDuration) {
      showToast(t("crowd_error_duration_invalid"), "error");
      return;
    }
    if (!isValidCrowdNote(note)) {
      showToast(t("crowd_error_note_long"), "error");
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "crowdReports"), {
        place,
        kind: validKind,
        severity: validSeverity,
        note: note.trim(),
        durationMinutes: validDuration,
        status: "pending",
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + validDuration * 60 * 1000),
      });
      showToast(t("crowd_success_toast"), "success");
      setKind("");
      setSeverity("");
      setNote("");
      setDurationMinutes(30);
    } catch {
      showToast(t("crowd_error_toast"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="crowd-card" onSubmit={handleSubmit}>
      <h3 className="crowd-card-title">{t("crowd_section_title")}</h3>
      <p className="crowd-card-text">{t("crowd_section_subtitle")}</p>

      <div className="crowd-form-grid">
        <label className="crowd-label">
          <span>{t("crowd_field_place")}</span>
          <select
            className="crowd-input"
            value={place}
            onChange={(event) => setPlace(event.target.value)}
          >
            <option value="">{t("crowd_field_place_placeholder")}</option>
            {PLACES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="crowd-label">
          <span>{t("crowd_field_kind")}</span>
          <select
            className="crowd-input"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="">{t("crowd_field_kind_placeholder")}</option>
            {CROWD_KINDS.map((option) => (
              <option key={option} value={option}>
                {t(`crowd_kind_${option}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="crowd-label">
          <span>{t("crowd_field_severity")}</span>
          <select
            className="crowd-input"
            value={severity}
            onChange={(event) => setSeverity(event.target.value)}
          >
            <option value="">{t("crowd_field_severity_placeholder")}</option>
            {CROWD_SEVERITIES.map((option) => (
              <option key={option} value={option}>
                {t(`crowd_severity_${option}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="crowd-label crowd-label--inline">
          <span>{t("crowd_field_duration")}</span>
          <input
            className="crowd-input"
            type="number"
            min={15}
            max={360}
            value={durationMinutes}
            onChange={(event) => setDurationMinutes(Number(event.target.value))}
          />
        </label>
      </div>

      <label className="crowd-label">
        <span>{t("crowd_field_note")}</span>
        <textarea
          className="crowd-input crowd-textarea"
          rows={2}
          maxLength={200}
          placeholder={t("crowd_field_note_placeholder")}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>

      <p className="crowd-privacy-note">{t("crowd_privacy_note")}</p>

      <button type="submit" className="crowd-submit" disabled={submitting}>
        {submitting ? t("crowd_submitting") : t("crowd_submit")}
      </button>
    </form>
  );
}

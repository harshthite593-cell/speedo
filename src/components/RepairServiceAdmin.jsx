import { useState } from "react";
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../Firebase";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useToast } from "../ToastContext";
import { PLACES } from "../data/places";
import {
  REPAIR_SERVICE_KINDS,
  isValidRepairPhone,
  normalizeRepairPhone,
} from "../utils/repair";
import "../roadside.css";

// Police/admin curation of the city repair & towing directory: add verified
// services and toggle availability. Firestore rules enforce the role.
export default function RepairServiceAdmin({ services = [], isDemo = false, onDirectoryChanged }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [place, setPlace] = useState("");
  const [kinds, setKinds] = useState([]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");

  const toggleKind = (kind) => {
    setKinds((current) =>
      current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind]
    );
  };

  const addService = async (event) => {
    event.preventDefault();
    const digits = normalizeRepairPhone(phone);
    if (!name.trim()) {
      showToast(t("roadside_admin_error_name"), "error");
      return;
    }
    if (!isValidRepairPhone(digits)) {
      showToast(t("roadside_admin_error_phone"), "error");
      return;
    }
    if (!PLACES.includes(place)) {
      showToast(t("roadside_admin_error_place"), "error");
      return;
    }
    if (kinds.length === 0) {
      showToast(t("roadside_admin_error_services"), "error");
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "repairServices"), {
        name: name.trim(),
        phone: digits,
        place,
        services: kinds,
        note: note.trim(),
        isLive: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(t("roadside_admin_added"), "success");
      setName("");
      setPhone("");
      setPlace("");
      setKinds([]);
      setNote("");
      if (onDirectoryChanged) onDirectoryChanged();
    } catch {
      showToast(t("roadside_admin_error"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const setAvailability = async (service, nextLive) => {
    if (busyId) return;
    setBusyId(service.id);
    try {
      await updateDoc(doc(db, "repairServices", service.id), {
        isLive: nextLive,
        updatedAt: serverTimestamp(),
      });
      showToast(t("roadside_admin_update_ok"), "success");
    } catch {
      showToast(t("roadside_admin_update_fail"), "error");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="roadside-card roadside-card--admin" aria-label={t("roadside_admin_title")}>
      <h2 className="roadstep-title">{t("roadside_admin_title")}</h2>
      <p className="roadside-muted">{t("roadside_admin_note")}</p>

      <form className="roadside-admin-form" onSubmit={addService}>
        <div className="roadside-form-grid">
          <label className="roadside-label">
            <span>{t("roadside_admin_field_name")}</span>
            <input
              className="roadside-input"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("roadside_admin_name_placeholder")}
            />
          </label>
          <label className="roadside-label">
            <span>{t("roadside_admin_field_phone")}</span>
            <input
              className="roadside-input"
              value={phone}
              inputMode="tel"
              maxLength={20}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="9876543210"
            />
          </label>
          <label className="roadside-label">
            <span>{t("roadside_field_place")}</span>
            <select
              className="roadside-input"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
            >
              <option value="">{t("roadside_field_place_placeholder")}</option>
              {PLACES.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="roadside-kindset">
          <legend>{t("roadside_admin_field_services")}</legend>
          <div className="roadside-kind-options">
            {REPAIR_SERVICE_KINDS.map((kind) => (
              <label key={kind} className="roadside-kind-option">
                <input
                  type="checkbox"
                  checked={kinds.includes(kind)}
                  onChange={() => toggleKind(kind)}
                />
                {t(`roadside_service_${kind}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="roadside-label">
          <span>{t("roadside_admin_field_note")}</span>
          <input
            className="roadside-input"
            value={note}
            maxLength={200}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t("roadside_admin_note_placeholder")}
          />
        </label>

        <button type="submit" className="roadside-btn roadside-btn--choose" disabled={submitting}>
          {submitting ? t("crowd_submitting") : t("roadside_admin_add")}
        </button>
      </form>

      {!isDemo && services.length > 0 && (
        <div className="roadside-admin-list">
          <h3 className="roadside-admin-subtitle">{t("roadside_admin_availability")}</h3>
          <ul className="roadside-admin-items">
            {services.map((service) => (
              <li key={service.id} className="roadside-admin-item">
                <span className="roadside-admin-item-name">
                  {service.name} · {service.place}
                </span>
                <button
                  type="button"
                  className="roadside-btn roadside-btn--ghost"
                  disabled={Boolean(busyId)}
                  onClick={() => setAvailability(service, !service.isLive)}
                >
                  {service.isLive ? t("roadside_admin_set_away") : t("roadside_admin_set_live")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

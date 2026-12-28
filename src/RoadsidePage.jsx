import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  doc,
  addDoc,
} from "firebase/firestore";
import { db } from "./Firebase";
import { useAuth } from "./contexts/AuthContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useToast } from "./ToastContext";
import { PLACES } from "./data/places";
import { hasAnyRole } from "./utils/roles";
import {
  REPAIR_ISSUES,
  REPAIR_SERVICE_KINDS,
  VEHICLE_TYPES,
  buildRepairMessage,
  normalizeChoice,
  sortServicesForPlace,
  telLink,
  waMeLink,
} from "./utils/repair";
import RepairServiceAdmin from "./components/RepairServiceAdmin";
import "./roadside.css";

// Clearly synthetic contacts shown only when live Firestore data is
// unavailable (for example a zero-credential demo). Never shown alongside
// real directory entries.
const DEMO_REPAIR_SERVICES = [
  {
    id: "demo-service-1",
    name: "Demo: Sai Auto Works",
    phone: "9000000000",
    place: "Saat Rasta",
    services: ["repair", "towing", "battery"],
    note: "",
    isLive: true,
  },
  {
    id: "demo-service-2",
    name: "Demo: Speedy Tow Solapur",
    phone: "9000000001",
    place: "Solapur Railway Station",
    services: ["towing", "tyre"],
    note: "",
    isLive: true,
  },
  {
    id: "demo-service-3",
    name: "Demo: Jai Bhavani Tyres",
    phone: "9000000002",
    place: "Market Yard Chowk",
    services: ["tyre", "repair", "fuel"],
    note: "",
    isLive: false,
  },
];

export default function RoadsidePage() {
  const { user, roles } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const { showToast } = useToast();

  const [place, setPlace] = useState("");
  const [issue, setIssue] = useState("");
  const [vehicleType, setVehicleType] = useState("bike");
  const [note, setNote] = useState("");

  const [services, setServices] = useState([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);

  const [chosen, setChosen] = useState(null);
  const [requestState, setRequestState] = useState(null);
  const [handledBusy, setHandledBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        // The directory is small (one city), so a single limited read is fine
        // and needs no composite index; sorting happens in the UI.
        const snapshot = await getDocs(query(collection(db, "repairServices"), limit(100)));
        if (cancelled) return;
        const loaded = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        if (loaded.length > 0) {
          setServices(loaded);
          setIsDemo(false);
        } else {
          setServices(DEMO_REPAIR_SERVICES);
          setIsDemo(true);
        }
      } catch {
        if (!cancelled) {
          setServices(DEMO_REPAIR_SERVICES);
          setIsDemo(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const issueLabel = t(`roadside_issue_${normalizeChoice(issue, REPAIR_ISSUES) || "other"}`);
  const vehicleLabel = t(`roadside_vehicle_${normalizeChoice(vehicleType, VEHICLE_TYPES) || "bike"}`);

  const explanation = useMemo(() => {
    if (!chosen) return "";
    return buildRepairMessage({
      emergencyLine: t("roadside_message_line_1", { vehicle: vehicleLabel, issue: issueLabel }),
      locationLine: place ? t("roadside_message_line_location", { place }) : "",
      noteLine: note.trim() ? t("roadside_message_line_note", { note: note.trim() }) : "",
      viaLine: t("roadside_message_line_via"),
    });
  }, [chosen, place, note, vehicleLabel, issueLabel, t]);

  const sortedServices = useMemo(
    () => sortServicesForPlace(services, place),
    [services, place]
  );

  const chooseService = (service) => {
    if (!place) {
      showToast(t("roadside_error_place_required"), "error");
      return;
    }
    if (!normalizeChoice(issue, REPAIR_ISSUES)) {
      showToast(t("roadside_error_issue_required"), "error");
      return;
    }
    setChosen(service);
    setRequestState(null);
    if (!user) return;
    if (isDemo) {
      // No Firebase in demo mode: contact options still work, nothing is logged.
      return;
    }
    logRequest(service);
  };

  const logRequest = async (service) => {
    try {
      const requestRef = await addDoc(collection(db, "repairRequests"), {
        serviceId: service.id || "unknown",
        serviceName: service.name || "Service",
        place,
        issue: normalizeChoice(issue, REPAIR_ISSUES),
        vehicleType: normalizeChoice(vehicleType, VEHICLE_TYPES) || "other",
        note: note.trim(),
        status: "open",
        userUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setRequestState({ id: requestRef.id, status: "open" });
      showToast(t("roadside_logged_ok"), "success");
    } catch {
      setRequestState(null);
      showToast(t("roadside_logged_fail"), "error");
    }
  };

  const markHandled = async () => {
    if (!requestState?.id || handledBusy) return;
    setHandledBusy(true);
    try {
      await updateDoc(doc(db, "repairRequests", requestState.id), {
        status: "resolved",
        updatedAt: serverTimestamp(),
      });
      setRequestState({ ...requestState, status: "resolved" });
      showToast(t("roadside_handled_ok"), "success");
    } catch {
      showToast(t("roadside_handled_fail"), "error");
    } finally {
      setHandledBusy(false);
    }
  };

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(explanation);
      showToast(t("roadside_copy_ok"), "success");
    } catch {
      showToast(t("roadside_copy_fail"), "error");
    }
  };

  const canManage = hasAnyRole(roles, ["police"]);
  const waLink = chosen ? waMeLink(chosen.phone, explanation) : "";
  const callLink = chosen ? telLink(chosen.phone) : "";

  return (
    <div className="roadside-page">
      <header className="roadside-header-card">
        <h1 className="roadside-title">{t("roadside_title")}</h1>
        <p className="roadside-subtitle">{t("roadside_subtitle")}</p>
        <p className="roadside-emergency-note" role="note">{t("roadside_emergency_note")}</p>
      </header>

      {isDemo && !loading && (
        <p className="roadside-demo-note" role="status">{t("roadside_demo_note")}</p>
      )}

      <section className="roadside-card">
        <h2 className="roadstep-title">{t("roadside_step_help_title")}</h2>
        <div className="roadside-form-grid">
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

          <label className="roadside-label">
            <span>{t("roadside_field_issue")}</span>
            <select
              className="roadside-input"
              value={issue}
              onChange={(event) => setIssue(event.target.value)}
            >
              <option value="">{t("roadside_field_issue_placeholder")}</option>
              {REPAIR_ISSUES.map((option) => (
                <option key={option} value={option}>{t(`roadside_issue_${option}`)}</option>
              ))}
            </select>
          </label>

          <label className="roadside-label">
            <span>{t("roadside_field_vehicle")}</span>
            <select
              className="roadside-input"
              value={vehicleType}
              onChange={(event) => setVehicleType(event.target.value)}
            >
              {VEHICLE_TYPES.map((option) => (
                <option key={option} value={option}>{t(`roadside_vehicle_${option}`)}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="roadside-label">
          <span>{t("roadside_field_note")}</span>
          <textarea
            className="roadside-input roadside-textarea"
            rows={2}
            maxLength={200}
            placeholder={t("roadside_field_note_placeholder")}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
      </section>

      <section className="roadside-card">
        <h2 className="roadstep-title">{t("roadside_step_pick_title")}</h2>
        {loading ? (
          <p className="roadside-muted">{t("stats_loading")}</p>
        ) : sortedServices.length === 0 ? (
          <p className="roadside-muted">{t("roadside_empty")}</p>
        ) : (
          <div className="roadside-service-grid">
            {sortedServices.map((service) => (
              <article
                key={service.id}
                className={`roadside-service${chosen?.id === service.id ? " is-chosen" : ""}`}
              >
                <div className="roadside-service-head">
                  <h3 className="roadside-service-name">{service.name}</h3>
                  <span className={`roadside-badge${service.isLive ? " is-live" : " is-away"}`}>
                    {service.isLive ? t("roadside_live") : t("roadside_away")}
                  </span>
                </div>
                <div className="roadside-service-chips">
                  {(service.services || []).map((kind) => (
                    <span key={kind} className="roadside-chip">
                      {t(`roadside_service_${normalizeChoice(kind, REPAIR_SERVICE_KINDS) || "other"}`)}
                    </span>
                  ))}
                </div>
                <p className="roadside-service-meta">
                  {service.place} · {service.phone}
                </p>
                <button
                  type="button"
                  className="roadside-btn roadside-btn--choose"
                  onClick={() => chooseService(service)}
                >
                  {t("roadside_choose")}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {chosen && (
        <section className="roadside-card roadside-card--contact">
          <h2 className="roadstep-title">{t("roadside_contact_title", { name: chosen.name })}</h2>
          <p className="roadside-muted">{t("roadside_explain_hint")}</p>
          <textarea
            className="roadside-input roadside-textarea roadside-brief"
            rows={4}
            readOnly
            value={explanation}
            aria-label={t("roadside_explain_hint")}
            onFocus={(event) => event.target.select()}
          />
          {requestState && (
            <p className="roadside-status" role="status">
              {requestState.status === "resolved"
                ? t("roadside_status_resolved")
                : t("roadside_status_open")}
            </p>
          )}
          <div className="roadside-actions">
            {callLink && (
              <a className="roadside-btn roadside-btn--call" href={callLink}>
                {t("roadside_call")}
              </a>
            )}
            {waLink && (
              <a className="roadside-btn roadside-btn--wa" href={waLink} target="_blank" rel="noreferrer">
                {t("roadside_whatsapp")}
              </a>
            )}
            <button type="button" className="roadside-btn roadside-btn--ghost" onClick={copyBrief}>
              {t("roadside_copy")}
            </button>
          </div>
          <div className="roadside-actions roadside-actions--secondary">
            {requestState?.status === "open" && (
              <button
                type="button"
                className="roadside-btn roadside-btn--ghost"
                onClick={markHandled}
                disabled={handledBusy}
              >
                {t("roadside_mark_handled")}
              </button>
            )}
            <button
              type="button"
              className="roadside-btn roadside-btn--ghost"
              onClick={() => setChosen(null)}
            >
              {t("roadside_choose_other")}
            </button>
          </div>
          {!user && (
            <p className="roadside-muted">
              {t("roadside_signin_note")}{" "}
              <Link to="/login" className="roadside-signin-link">{t("roadside_signin_action")}</Link>
            </p>
          )}
        </section>
      )}

      {canManage && (
        <RepairServiceAdmin
          services={services}
          isDemo={isDemo}
          onDirectoryChanged={() => setReloadKey((key) => key + 1)}
        />
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./Firebase";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./dashboard.css";

export default function Dashboard() {
  const { parkingId } = useParams();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [parkingName, setParkingName] = useState(t("dashboard_title"));

  useEffect(() => {
    if (!parkingId) return undefined;
    const unsubscribe = onSnapshot(
      doc(db, "parkingLots", parkingId),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setParkingName(data.name || t("dashboard_title"));
        }
        setLoading(false);
      },
      () => {
        showToast(t("dashboard_details_load_error"), "error");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [parkingId, showToast, t]);

  useEffect(() => {
    if (!parkingId) return undefined;
    const slotsQuery = query(
      collection(db, "slots"),
      where("parkingId", "==", parkingId)
    );
    const unsubscribe = onSnapshot(
      slotsQuery,
      (snapshot) => {
        setSlots(
          snapshot.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                label: data.slotNumber || item.id,
                occupied: data.status === "occupied" || Boolean(data.occupied),
              };
            })
            .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }))
        );
      },
      () => {
        showToast(t("dashboard_slots_load_error"), "error");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [parkingId, showToast, t]);

  const stats = useMemo(() => {
    const displaySlots = parkingId ? slots : [];
    const total = displaySlots.length;
    const occupied = displaySlots.filter((slot) => slot.occupied).length;
    return { displaySlots, total, occupied, free: total - occupied };
  }, [parkingId, slots]);

  return (
    <div className="dashboard-page">
      <div className="dashboard-shell">
        <div className="dashboard-header">
          <div>
            <p className="dashboard-eyebrow">{t("dashboard_eyebrow")}</p>
            <h1 className="dashboard-title">{parkingName}</h1>
          </div>
          <NavLink to={`/parking-admin/${encodeURIComponent(parkingId)}/slots`} className="dashboard-admin-link">
            {t("dashboard_manage_slots")}
          </NavLink>
        </div>

        <div className="dashboard-stats-grid">
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_total_slots")}</p>
            <p className="dashboard-stat-value">{stats.total}</p>
          </div>
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_occupied")}</p>
            <p className="dashboard-stat-value dashboard-stat-value--occupied">{stats.occupied}</p>
          </div>
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_available")}</p>
            <p className="dashboard-stat-value dashboard-stat-value--free">{stats.free}</p>
          </div>
        </div>

        {loading ? (
          <p className="dashboard-empty">{t("dashboard_loading")}</p>
        ) : stats.displaySlots.length === 0 ? (
          <p className="dashboard-empty">{t("dashboard_empty")}</p>
        ) : (
          <div className="dashboard-slots-grid">
            {stats.displaySlots.map((slot) => (
              <div
                key={slot.id}
                className={`dashboard-slot ${slot.occupied ? "dashboard-slot--occupied" : "dashboard-slot--free"}`}
              >
                <span className="dashboard-slot-id">{slot.label}</span>
                <span className="dashboard-slot-status">
                  {slot.occupied ? t("dashboard_status_occupied") : t("dashboard_status_free")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

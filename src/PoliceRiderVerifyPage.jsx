// src/pages/PoliceRiderVerifyPage.jsx
import { useEffect, useState } from "react";
import { db } from "./Firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import "./traffic.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useNavigate } from "react-router-dom";

function PoliceRiderVerifyPage() {
  const [loading, setLoading] = useState(true);
  const [riders, setRiders] = useState([]);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        // If you store role, keep this where("role","==","rider")
        const q = query(collection(db, "users"));
        const snap = await getDocs(q);
        const allUsers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Keep only riders that are NOT verified:
        // - riderVerificationStatus is not "verified"
        // - includes undefined / missing field
        const notVerified = allUsers.filter(
          (u) => u.riderVerificationStatus !== "verified"
        );

        setRiders(notVerified);
      } catch {
        showToast(t("police_riders_load_error"), "error");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [showToast, t]);

  const handleUpdate = async (rider, status) => {
    try {
      await updateDoc(doc(db, "users", rider.id), {
        riderVerificationStatus: status,
        riderVerifiedAt: status === "verified" ? serverTimestamp() : null,
      });
      setRiders((prev) => prev.filter((r) => r.id !== rider.id));
      showToast(
        status === "verified"
          ? t("police_rider_verified_toast")
          : t("police_rider_rejected_toast"),
        status === "verified" ? "success" : "info"
      );
    } catch {
      showToast(t("police_rider_update_error"), "error");
    }
  };

  return (
    <div className="traffic-page">
      <div className="traffic-card traffic-card--wide">
        <div className="traffic-header">
          <h1 className="traffic-title">
            {t("police_riders_page_title")}
          </h1>
          <p className="traffic-subtitle">
            {t("police_riders_page_subtitle")}
          </p>
          <button
            className="traffic-btn-secondary traffic-btn-verify"
            onClick={() => navigate(-1)}
          >
            {t("police_riders_back")}
          </button>
        </div>

        {loading ? (
          <p className="police-riders-empty">
            {t("police_riders_loading")}
          </p>
        ) : riders.length === 0 ? (
          <p className="police-riders-empty">
            {t("police_riders_empty")}
          </p>
        ) : (
          <div className="police-riders-list">
            {riders.map((rider) => (
              <div key={rider.id} className="police-rider-card">
                <div className="police-rider-main">
                  <p className="police-rider-name">
                    {rider.username || rider.name || rider.email || rider.id}
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_email")}{" "}
                    <span>{rider.email || t("police_rider_not_provided")}</span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_phone")}{" "}
                    <span>{rider.phone || t("police_rider_not_provided")}</span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_gender")}{" "}
                    <span>
                      {rider.gender || t("police_rider_not_provided")}
                    </span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_vehicle")}{" "}
                    <span>
                      {rider.vehicleRegNo ||
                        t("police_rider_not_provided")}
                    </span>
                  </p>
                  {rider.riderVerificationStatus && (
                    <p className="police-rider-line">
                      {t("police_rider_status")}{" "}
                      <span>{rider.riderVerificationStatus}</span>
                    </p>
                  )}
                </div>

                <div className="police-rider-actions">
                  <button
                    className="btn-primary btn-primary--sm"
                    onClick={() => handleUpdate(rider, "verified")}
                  >
                    {t("police_rider_accept")}
                  </button>
                  <button
                    className="btn-secondary btn-secondary--danger"
                    onClick={() => handleUpdate(rider, "rejected")}
                  >
                    {t("police_rider_reject")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PoliceRiderVerifyPage;

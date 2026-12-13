import { useEffect, useState } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "./Firebase";
import "./traffic.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { setRiderVerificationStatus } from "./services/profiles";

export default function PoliceRiderVerifyPage() {
  const [loading, setLoading] = useState(true);
  const [riders, setRiders] = useState([]);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const snapshot = await getDocs(query(collection(db, "users"), limit(50)));
        const allUsers = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        const notVerified = allUsers.filter(
          (rider) => rider.riderVerificationStatus !== "verified"
        );
        if (!cancelled) setRiders(notVerified);
      } catch {
        if (!cancelled) showToast(t("police_riders_load_error"), "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [showToast, t]);

  const handleUpdate = async (rider, status) => {
    try {
      await setRiderVerificationStatus(rider, status, user.uid);
      setRiders((current) => current.filter((item) => item.id !== rider.id));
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
          <h1 className="traffic-title">{t("police_riders_page_title")}</h1>
          <p className="traffic-subtitle">{t("police_riders_page_subtitle")}</p>
          <button className="traffic-btn-secondary traffic-btn-verify" onClick={() => navigate(-1)}>
            {t("police_riders_back")}
          </button>
        </div>

        {loading ? (
          <p className="police-riders-empty">{t("police_riders_loading")}</p>
        ) : riders.length === 0 ? (
          <p className="police-riders-empty">{t("police_riders_empty")}</p>
        ) : (
          <div className="police-riders-list">
            {riders.map((rider) => (
              <div key={rider.id} className="police-rider-card">
                <div className="police-rider-main">
                  <p className="police-rider-name">
                    {rider.username || rider.name || rider.email || rider.id}
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_email")} <span>{rider.email || t("police_rider_not_provided")}</span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_phone")} <span>{rider.phone || t("police_rider_not_provided")}</span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_gender")} <span>{rider.gender || t("police_rider_not_provided")}</span>
                  </p>
                  <p className="police-rider-line">
                    {t("police_rider_vehicle")} <span>{rider.vehicleRegNo || t("police_rider_not_provided")}</span>
                  </p>
                  {rider.riderVerificationStatus && (
                    <p className="police-rider-line">
                      {t("police_rider_status")} <span>{rider.riderVerificationStatus}</span>
                    </p>
                  )}
                </div>

                <div className="police-rider-actions">
                  <button className="btn-primary btn-primary--sm" onClick={() => handleUpdate(rider, "verified")}>
                    {t("police_rider_accept")}
                  </button>
                  <button className="btn-secondary btn-secondary--danger" onClick={() => handleUpdate(rider, "rejected")}>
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

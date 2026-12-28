import { useState } from "react";
import { NavLink } from "react-router-dom";
import { ref, set } from "firebase/database";
import { rtdb } from "./Firebase";
import { useAuth } from "./contexts/AuthContext";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./emergency.css";

export default function EmergencyPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggleEmergency = async () => {
    if (!user || busy) return;
    const nextState = !active;
    setBusy(true);
    try {
      await set(ref(rtdb, `buzzers/${user.uid}`), {
        active: nextState,
        updatedAt: Date.now(),
        userUid: user.uid,
      });
      setActive(nextState);
      showToast(
        nextState ? t("emergency_activated") : t("emergency_cleared"),
        nextState ? "error" : "success"
      );
    } catch {
      showToast(t("emergency_update_error"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="em-body">
      <div className="em-panel">
        <div className="em-title">
          <div className="em-logo">🏍</div>
          <h1>{t("emergency_title")}</h1>
        </div>

        <div className={`em-status-box${active ? " em-status-active" : ""}`}>
          {active ? t("emergency_active") : t("emergency_standby")}
        </div>

        <label className="em-switch">
          <input
            type="checkbox"
            checked={active}
            onChange={toggleEmergency}
            disabled={busy}
            aria-label={t("emergency_toggle")}
          />
          <span className="em-slider" />
        </label>

        <div className="em-label">{t("emergency_control")}</div>
        <div className="em-footer">{t("emergency_footer")}</div>

        <NavLink to="/roadside" className="em-roadside-link">
          {t("emergency_roadside_link")}
        </NavLink>
      </div>
    </div>
  );
}

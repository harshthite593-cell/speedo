import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithCustomToken } from "firebase/auth";
import { auth } from "../Firebase";
import { ensureUserProfiles } from "../services/profiles";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useToast } from "../ToastContext";
import "../auth.css";

// Shared service-ID login for traffic police terminals. The server verifies
// the credentials from backend/.env and returns a short-lived Firebase custom
// token for the pre-authorized police account, so the police claim and every
// Firestore rule keep working exactly as designed. No secret lives here.
export default function PoliceServiceLogin() {
  const [serviceId, setServiceId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    if (!serviceId.trim() || !password) {
      showToast(t("police_service_field_required"), "error");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/police/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: serviceId.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 429) throw new Error("rate_limited");
      if (response.status === 503) throw new Error("unavailable");
      if (!response.ok || !data.customToken) throw new Error("invalid");
      const credential = await signInWithCustomToken(auth, data.customToken);
      try {
        await ensureUserProfiles(credential.user);
      } catch {
        // A missing profile must not block the police panel.
      }
      showToast(t("police_service_success"), "success");
      navigate("/traffic-police", { replace: true });
    } catch (error) {
      const key =
        error?.message === "rate_limited"
          ? "police_service_rate_limited"
          : error?.message === "unavailable"
            ? "police_service_unavailable"
            : error?.message === "invalid"
              ? "police_service_invalid"
              : "police_service_error";
      showToast(t(key), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="police-login" aria-label={t("police_service_title")}>
      <h2 className="police-login-title">{t("police_service_title")}</h2>
      <p className="police-login-subtitle">{t("police_service_subtitle")}</p>
      <form className="login-form" onSubmit={handleLogin}>
        <label className="login-label">
          {t("police_service_field_id")}
          <input
            className="login-input"
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
            autoComplete="username"
            maxLength={64}
            required
          />
        </label>
        <label className="login-label">
          {t("police_service_field_password")}
          <input
            className="login-input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            maxLength={128}
            required
          />
        </label>
        <button className="login-btn-primary police-login-btn" type="submit" disabled={loading}>
          {loading ? t("police_service_submitting") : t("police_service_submit")}
        </button>
      </form>
    </section>
  );
}

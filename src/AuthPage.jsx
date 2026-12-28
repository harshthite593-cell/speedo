import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, googleProvider } from "./Firebase";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { ensureUserProfiles } from "./services/profiles";
import { isValidEmail, isValidPassword } from "./utils/validation";
import PoliceServiceLogin from "./components/PoliceServiceLogin";
import "./auth.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

function destinationFrom(location) {
  const from = location.state?.from;
  return typeof from === "string" && from.startsWith("/") ? from : "/";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();
  const location = useLocation();
  const destination = destinationFrom(location);

  const finishLogin = async (user) => {
    try {
      await ensureUserProfiles(user);
    } catch {
      showToast(t("auth_profile_error"), "error");
    }
    showToast(t("auth_login_success"), "success");
    navigate(destination, { replace: true });
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    if (!isValidEmail(email) || !isValidPassword(password)) {
      showToast(t("auth_invalid_credentials"), "error");
      return;
    }
    setLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      await finishLogin(credential.user);
    } catch {
      showToast(t("auth_wrong_credentials"), "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await finishLogin(result.user);
    } catch {
      showToast(t("auth_google_error"), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">{t("auth_title")}</h1>
          <p className="login-subtitle">{t("auth_subtitle")}</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <label className="login-label">
            {t("auth_email")}
            <input
              className="login-input"
              placeholder={t("auth_email_placeholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </label>

          <label className="login-label">
            {t("auth_password")}
            <input
              className="login-input"
              placeholder={t("auth_password_placeholder")}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              minLength={8}
              required
            />
          </label>

          <button className="login-btn-primary" type="submit" disabled={loading}>
            {loading ? t("auth_logging_in") : t("auth_login")}
          </button>
        </form>

        <div className="login-divider">
          <span className="login-divider-line" />
          <span className="login-divider-text">{t("auth_or")}</span>
          <span className="login-divider-line" />
        </div>

        <button
          className="login-btn-google"
          onClick={handleGoogleLogin}
          type="button"
          disabled={loading}
        >
          <span><i className="ri-google-fill" aria-hidden="true"></i> {t("auth_google")}</span>
        </button>

        <PoliceServiceLogin />
      </div>
    </div>
  );
}

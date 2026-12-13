import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const location = useLocation();

  if (loading) {
    return <div className="status-page">{t("common_checking_session")}</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

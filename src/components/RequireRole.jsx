import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { hasAnyRole } from "../utils/roles";

export default function RequireRole({ roles }) {
  const { user, loading, roles: userRoles } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const location = useLocation();

  if (loading) {
    return <div className="status-page">{t("common_checking_permissions")}</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (!hasAnyRole(userRoles, roles)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <Outlet />;
}

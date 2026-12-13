import { NavLink } from "react-router-dom";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";

export function UnauthorizedPage() {
  const { language } = useLanguage();
  const t = createT(language);
  return (
    <main className="status-page">
      <h1>{t("common_not_authorized")}</h1>
      <p>{t("common_not_authorized_text")}</p>
      <NavLink className="status-page-link" to="/">
        {t("common_return_home")}
      </NavLink>
    </main>
  );
}

export function NotFoundPage() {
  const { language } = useLanguage();
  const t = createT(language);
  return (
    <main className="status-page">
      <h1>{t("common_not_found")}</h1>
      <p>{t("common_not_found_text")}</p>
      <NavLink className="status-page-link" to="/">
        {t("common_return_home")}
      </NavLink>
    </main>
  );
}

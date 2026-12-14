import { NavLink } from "react-router-dom";
import { useLanguage } from "../LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { createT } from "../i18n";

const quickLinks = [
  { to: "/", key: "quick_home", icon: "ri-home-5-line", end: true },
  { to: "/passengerpage", key: "quick_ride", icon: "ri-motorbike-line" },
  { to: "/parkingpage", key: "quick_parking", icon: "ri-parking-box-line" },
  { to: "/profile", key: "quick_profile", icon: "ri-user-3-line", authOnly: true },
  { to: "/login", key: "quick_profile", icon: "ri-user-3-line", guestOnly: true },
];

export default function MobileQuickNav() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const t = createT(language);

  return (
    <nav className="mobile-quick-nav" aria-label={t("quick_nav_label")}>
      {quickLinks
        .filter((link) => (link.authOnly ? user : link.guestOnly ? !user : true))
        .map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `mobile-quick-nav__link${isActive ? " is-active" : ""}`
            }
          >
            <i className={link.icon} aria-hidden="true" />
            <span>{t(link.key)}</span>
          </NavLink>
        ))}
    </nav>
  );
}

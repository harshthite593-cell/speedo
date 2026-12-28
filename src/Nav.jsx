import { lazy, Suspense, useEffect, useState } from "react";
import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useLanguage } from "./LanguageContext";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./contexts/AuthContext";
import { useToast } from "./ToastContext";
import { createT } from "./i18n";
import RequireAuth from "./components/RequireAuth";
import RequireRole from "./components/RequireRole";
import "./nav.css";

const Home = lazy(() => import("./Home"));
const Login = lazy(() => import("./AuthPage"));
const SignupPage = lazy(() => import("./SignupPage"));
const PassengerPage = lazy(() => import("./PassengerPage"));
const RiderPage = lazy(() => import("./RiderPage"));
const TrafficPolicePage = lazy(() => import("./TrafficPolicePage"));
const SpeedoStatsTraffic = lazy(() => import("./SpeedoStatsTraffic"));
const ParkingPage = lazy(() => import("./ParkingPage"));
const TrafficRoutesPage = lazy(() => import("./TrafficRoutesPage"));
const SpeedoInfoPage = lazy(() => import("./SpeedoInfo"));
const ContactPage = lazy(() => import("./ContactPage"));
const RoadsidePage = lazy(() => import("./RoadsidePage"));
const PoliceRiderVerifyPage = lazy(() => import("./PoliceRiderVerifyPage"));
const UserProfilePage = lazy(() => import("./UserProfilePage"));
const Dashboard = lazy(() => import("./Dashboard"));
const Slots = lazy(() => import("./Slot"));
const Vehicles = lazy(() => import("./Vehicles"));
const ParkingOptionsPage = lazy(() => import("./ParkingOptionsPage"));
const EmergencyPage = lazy(() => import("./EmergencyPage"));
const AIDispatcherPage = lazy(() => import("./AIDispatcherPage"));
const UnauthorizedPage = lazy(() =>
  import("./components/StatusPages").then((module) => ({
    default: module.UnauthorizedPage,
  }))
);
const NotFoundPage = lazy(() =>
  import("./components/StatusPages").then((module) => ({
    default: module.NotFoundPage,
  }))
);

const primaryLinks = [
  { to: "/", key: "nav_home", end: true },
  { to: "/speedoinfo", key: "nav_how_it_works" },
  { to: "/trafficroutespage", key: "nav_traffic_map" },
  { to: "/parkingpage", key: "nav_parking" },
  { to: "/roadside", key: "nav_roadside" },
  { to: "/speedostatstraffic", key: "nav_speedo_stats" },
  { to: "/ai-dispatcher", key: "nav_ai_dispatcher" },
  { to: "/contactpage", key: "nav_contact" },
  { to: "/traficpolicepage", key: "nav_traffic_police", compact: true },
];

const languageOptions = [
  ["en", "EN"],
  ["mr", "मराठी"],
  ["hi", "हिन्दी"],
];

const linkClass = (isActive, compact = false) =>
  `app-nav-link${isActive ? " is-active" : ""}${compact ? " app-nav-link--compact" : ""}`;

const menuLinkClass = (isActive) =>
  `app-menu-link${isActive ? " is-active" : ""}`;

export default function Nav() {
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user, signOutUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const t = createT(language);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("app-menu-open");

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("app-menu-open");
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    closeMenu();
    try {
      await signOutUser();
      showToast(t("nav_logout_success"), "success");
      navigate("/");
    } catch {
      showToast(t("nav_logout_error"), "error");
    }
  };

  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

  const renderLanguageButtons = (className, onSelect) =>
    languageOptions.map(([code, label]) => (
      <button
        key={code}
        type="button"
        className={`${className}${language === code ? " is-active" : ""}`}
        onClick={() => {
          setLanguage(code);
          onSelect?.();
        }}
        aria-pressed={language === code}
      >
        {label}
      </button>
    ));

  const themeButton = (className) => (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      title={t("nav_toggle_theme")}
      aria-label={t("nav_toggle_theme")}
    >
      <i
        className={theme === "light" ? "ri-moon-line" : "ri-sun-line"}
        aria-hidden="true"
      />
    </button>
  );

  return (
    <div className="app-shell">
      <a className="app-skip-link" href="#main-content">
        {t("nav_skip_to_content")}
      </a>

      <header className="app-header">
        <nav className="app-nav" aria-label={t("nav_main_label")}>
          <NavLink to="/" className="app-brand" onClick={closeMenu}>
            <span className="app-brand-mark">
              <i className="ri-motorbike-line" aria-hidden="true" />
            </span>
            <span className="app-brand-name">Speedo</span>
          </NavLink>

          <div className="app-nav-links">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => linkClass(isActive, link.compact)}
              >
                {t(link.key)}
              </NavLink>
            ))}
          </div>

          <div className="app-nav-actions">
            <div className="app-lang-switch" aria-label={t("nav_language")}>
              {renderLanguageButtons("app-lang-button")}
            </div>

            {themeButton("app-icon-button")}

            {user ? (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `app-action-link${isActive ? " is-active" : ""}`
                  }
                >
                  {t("profile_nav_label")}
                </NavLink>
                <button
                  type="button"
                  className="app-action-link app-action-link--solid"
                  onClick={handleLogout}
                >
                  {t("nav_logout")}
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="app-action-link">
                  {t("nav_login")}
                </NavLink>
                <NavLink
                  to="/signuppage"
                  className="app-action-link app-action-link--solid"
                >
                  {t("nav_signup")}
                </NavLink>
              </>
            )}
          </div>

          <div className="app-mobile-controls">
            {themeButton("app-icon-button")}
            <button
              type="button"
              className="app-menu-button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="app-mobile-menu"
              aria-label={menuOpen ? t("nav_menu_close") : t("nav_menu_open")}
            >
              <i
                className={menuOpen ? "ri-close-line" : "ri-menu-3-line"}
                aria-hidden="true"
              />
            </button>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <>
          <button
            type="button"
            className="app-menu-backdrop"
            aria-label={t("nav_menu_close")}
            onClick={closeMenu}
          />
          <div className="app-mobile-panel" id="app-mobile-menu">
            <section className="app-menu-section">
              <p className="app-menu-heading">{t("nav_menu_heading")}</p>
              <div className="app-menu-links">
                {primaryLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    onClick={closeMenu}
                    className={({ isActive }) => menuLinkClass(isActive)}
                  >
                    {t(link.key)}
                  </NavLink>
                ))}
              </div>
            </section>

            <section className="app-menu-section">
              <p className="app-menu-heading">{t("nav_language")}</p>
              <div className="app-menu-langs">
                {renderLanguageButtons("app-menu-lang", closeMenu)}
              </div>
            </section>

            <section className="app-menu-section app-menu-actions">
              {user ? (
                <>
                  <NavLink
                    to="/profile"
                    className="app-menu-action"
                    onClick={closeMenu}
                  >
                    {t("profile_nav_label")}
                  </NavLink>
                  <button
                    type="button"
                    className="app-menu-action app-menu-action--solid"
                    onClick={handleLogout}
                  >
                    {t("nav_logout")}
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    className="app-menu-action"
                    onClick={closeMenu}
                  >
                    {t("nav_login")}
                  </NavLink>
                  <NavLink
                    to="/signuppage"
                    className="app-menu-action app-menu-action--solid"
                    onClick={closeMenu}
                  >
                    {t("nav_signup")}
                  </NavLink>
                </>
              )}
            </section>
          </div>
        </>
      )}

      <main id="main-content" className="app-main" tabIndex={-1}>
        <Suspense fallback={<div className="status-page">{t("common_loading")}</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/parkingpage" element={<ParkingPage />} />
            <Route path="/roadside" element={<RoadsidePage />} />
            <Route path="/contactpage" element={<ContactPage />} />
            <Route path="/speedostatstraffic" element={<SpeedoStatsTraffic />} />
            <Route path="/ai-dispatcher" element={<AIDispatcherPage />} />
            <Route path="/speedoinfo" element={<SpeedoInfoPage />} />
            <Route path="/trafficroutespage" element={<TrafficRoutesPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signuppage" element={<SignupPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            <Route element={<RequireAuth />}>
              <Route path="/riderpage" element={<RiderPage />} />
              <Route path="/passengerpage" element={<PassengerPage />} />
              <Route path="/profile" element={<UserProfilePage />} />
              <Route path="/emergency" element={<EmergencyPage />} />
              <Route path="/dashboard/:parkingId" element={<Dashboard />} />
              <Route path="/parking-options/:hotspot" element={<ParkingOptionsPage />} />
            </Route>

            <Route element={<RequireRole roles={["police"]} />}>
              <Route path="/traficpolicepage" element={<TrafficPolicePage />} />
              <Route path="/traffic-police" element={<TrafficPolicePage />} />
              <Route path="/police-riders" element={<PoliceRiderVerifyPage />} />
            </Route>

            <Route element={<RequireRole roles={["parkingAdmin"]} />}>
              <Route path="/parking-admin/:parkingId/slots" element={<Slots />} />
              <Route path="/parking-admin/:parkingId/vehicles" element={<Vehicles />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

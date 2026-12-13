import { lazy, Suspense } from "react";
import { NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useLanguage } from "./LanguageContext";
import { useTheme } from "./ThemeContext";
import { useAuth } from "./contexts/AuthContext";
import { useToast } from "./ToastContext";
import { createT } from "./i18n";
import RequireAuth from "./components/RequireAuth";
import RequireRole from "./components/RequireRole";

const NAV_HEIGHT = 64;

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
const PoliceRiderVerifyPage = lazy(() => import("./PoliceRiderVerifyPage"));
const UserProfilePage = lazy(() => import("./UserProfilePage"));
const Dashboard = lazy(() => import("./Dashboard"));
const Slots = lazy(() => import("./Slot"));
const Vehicles = lazy(() => import("./Vehicles"));
const ParkingOptionsPage = lazy(() => import("./ParkingOptionsPage"));
const EmergencyPage = lazy(() => import("./EmergencyPage"));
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

const linkBaseStyle = {
  padding: "6px 10px",
  borderRadius: 9999,
  fontSize: 14,
  textDecoration: "none",
  whiteSpace: "nowrap",
  transition: "background 0.2s, color 0.2s",
};

const makeLinkStyle = (isActive) => ({
  ...linkBaseStyle,
  color: isActive ? "#0f172a" : "#e5f0ff",
  background: isActive ? "#e5f0ff" : "transparent",
});

const langButtonStyle = (active) => ({
  borderRadius: 9999,
  border: "none",
  padding: "4px 8px",
  fontSize: 12,
  cursor: "pointer",
  background: active ? "#e5f0ff" : "transparent",
  color: active ? "#0f172a" : "#e5f0ff",
});

export default function Nav() {
  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user, signOutUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const t = createT(language);

  const handleLogout = async () => {
    try {
      await signOutUser();
      showToast(t("nav_logout_success"), "success");
      navigate("/");
    } catch {
      showToast(t("nav_logout_error"), "error");
    }
  };

  return (
    <div>
      <nav
        aria-label="Main navigation"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "10px 24px",
          background: "#1d4ed8",
          color: "white",
          boxShadow: "0 2px 8px rgba(15,23,42,0.35)",
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: NAV_HEIGHT,
          zIndex: 100,
          overflowX: "auto",
        }}
      >
        <NavLink
          to="/"
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: 0.5,
            color: "#e5f0ff",
            textDecoration: "none",
            borderRadius: 9999,
            padding: "4px 10px",
            whiteSpace: "nowrap",
          }}
        >
          <i className="ri-motorbike-line" aria-hidden="true"></i> Speedo
        </NavLink>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <NavLink to="/" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_home")}
          </NavLink>
          <NavLink to="/speedoinfo" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_how_it_works")}
          </NavLink>
          <NavLink to="/trafficroutespage" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_traffic_map")}
          </NavLink>
          <NavLink to="/parkingpage" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_parking")}
          </NavLink>
          <NavLink to="/speedostatstraffic" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_speedo_stats")}
          </NavLink>
          <NavLink to="/contactpage" style={({ isActive }) => makeLinkStyle(isActive)}>
            {t("nav_contact")}
          </NavLink>
          <NavLink
            to="/traficpolicepage"
            style={({ isActive }) => ({ ...makeLinkStyle(isActive), fontSize: 12 })}
          >
            {t("nav_traffic_police")}
          </NavLink>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center" }} aria-label={t("nav_language")}>
            {[
              ["en", "EN"],
              ["mr", "मराठी"],
              ["hi", "हिन्दी"],
            ].map(([code, label]) => (
              <button
                key={code}
                style={langButtonStyle(language === code)}
                onClick={() => setLanguage(code)}
                aria-pressed={language === code}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            style={{
              borderRadius: "9999px",
              border: "none",
              width: 32,
              height: 32,
              background: "rgba(15,23,42,0.35)",
              color: "#e5f0ff",
            }}
            title={t("nav_toggle_theme")}
            aria-label={t("nav_toggle_theme")}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>

          {user ? (
            <>
              <NavLink to="/profile" style={({ isActive }) => makeLinkStyle(isActive)}>
                {t("profile_nav_label")}
              </NavLink>
              <button
                onClick={handleLogout}
                style={{
                  ...makeLinkStyle(false),
                  border: "none",
                  background: "#0f172a",
                  color: "#e5f0ff",
                }}
              >
                {t("nav_logout")}
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" style={({ isActive }) => makeLinkStyle(isActive)}>
                {t("nav_login")}
              </NavLink>
              <NavLink
                to="/signuppage"
                style={{
                  ...linkBaseStyle,
                  background: "#0f172a",
                  color: "#e5f0ff",
                }}
              >
                {t("nav_signup")}
              </NavLink>
            </>
          )}
        </div>
      </nav>

      <div style={{ paddingTop: NAV_HEIGHT + 16 }}>
        <Suspense fallback={<div className="status-page">{t("common_loading")}</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/parkingpage" element={<ParkingPage />} />
            <Route path="/contactpage" element={<ContactPage />} />
            <Route path="/speedostatstraffic" element={<SpeedoStatsTraffic />} />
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
      </div>
    </div>
  );
}

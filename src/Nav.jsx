import React from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import Home from "./Home";
import Login from "./AuthPage";
import SignupPage from "./SignupPage";
import PassengerPage from "./PassengerPage";
import RiderPage from "./RiderPage";
import TrafficPolicePage from "./TraficPolicePage";
import { useLanguage } from "./LanguageContext";
import { useTheme } from "./ThemeContext";
import SpeedoStatsTraffic from "./SpeedoStatsTraffic";
import ParkingPage from "./ParkingPage";
import TrafficRoutesPage from "./TrafficRoutesPage";
import SpeedoInfoPage from "./SpeedoInfo";
import ContactPage from "./ContactPage";
import PoliceRiderVerifyPage from "./PoliceRiderVerifyPage";
import UserProfilePage from "./UserProfilePage";
import Dashboard from "./Dashboard";
import Slots from "./Slot";
import Vehicles from "./Vehicles";
import ParkingOptionsPage from "./ParkingOptionsPage";

// ✅ make sure these exist
import Layout from "./Layout";
import Alerts from "./Alerts";
import Options from "./Options";
import EmergencyPage from "./EmergencyPage";

const linkBaseStyle = {
  marginRight: 16,
  padding: "6px 10px",
  borderRadius: 9999,
  fontSize: 14,
  textDecoration: "none",
  transition: "background 0.2s, color 0.2s",
};

const makeLinkStyle = (isActive) => ({
  ...linkBaseStyle,
  color: isActive ? "#0f172a" : "#e5f0ff",
  background: isActive ? "#e5f0ff" : "transparent",
});

const Nav = () => {
  const NAV_HEIGHT = 64;

  const { language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
  };

  const handleThemeToggle = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
  };

  const langButtonStyle = (active) => ({
    borderRadius: 9999,
    border: "none",
    padding: "4px 8px",
    marginRight: 4,
    fontSize: 12,
    cursor: "pointer",
    background: active ? "#e5f0ff" : "transparent",
    color: active ? "#0f172a" : "#e5f0ff",
  });

  return (
    <div>
      <nav
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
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
        }}
      >
        {/* Left: logo / app name */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <NavLink
            to="/"
            style={({ isActive }) => ({
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: 0.5,
              color: "#e5f0ff",
              textDecoration: "none",
              marginRight: 24,
              borderRadius: 9999,
              padding: "4px 10px",
              background: isActive ? "rgba(15,23,42,0.25)" : "transparent",
            })}
          >
            <i className="ri-motorbike-line"></i> Speedo
          </NavLink>
        </div>

        {/* Center: main navigation */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <NavLink to="/" style={({ isActive }) => makeLinkStyle(isActive)}>
            Home
          </NavLink>

          <NavLink
            to="/speedoinfo"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            How it works
          </NavLink>

          <NavLink
            to="/trafficroutespage"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            Traffic map
          </NavLink>

          <NavLink
            to="/parkingpage"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            Parking
          </NavLink>

          <NavLink
            to="/speedostatstraffic"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            Speedo stats
          </NavLink>

          <NavLink
            to="/contactpage"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            Contact
          </NavLink>
        </div>

        {/* Right: language, theme, auth, police panel */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {/* Language selector */}
          <div
            style={{ display: "flex", alignItems: "center", marginRight: 8 }}
          >
            <button
              style={langButtonStyle(language === "en")}
              onClick={() => handleLanguageChange("en")}
            >
              EN
            </button>
            <button
              style={langButtonStyle(language === "mr")}
              onClick={() => handleLanguageChange("mr")}
            >
              मराठी
            </button>
            <button
              style={langButtonStyle(language === "hi")}
              onClick={() => handleLanguageChange("hi")}
            >
              हिन्दी
            </button>
          </div>

          {/* Theme toggle */}
          <button
            onClick={handleThemeToggle}
            style={{
              borderRadius: "9999px",
              border: "none",
              width: 32,
              height: 32,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(15,23,42,0.35)",
              color: "#e5f0ff",
              cursor: "pointer",
              marginRight: 8,
            }}
            title="Toggle theme"
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>

          {/* Traffic Police / SMC Panel link */}
          <NavLink
            to="/traficpolicepage"
            style={({ isActive }) => ({
              ...makeLinkStyle(isActive),
              fontSize: 12,
            })}
          >
            Traffic Police / SMC
          </NavLink>

          {/* Auth buttons */}
          <NavLink
            to="/login"
            style={({ isActive }) => makeLinkStyle(isActive)}
          >
            Login
          </NavLink>
          <NavLink
            to="/signuppage"
            style={({ isActive }) => ({
              ...makeLinkStyle(isActive),
              marginRight: 0,
              background: isActive ? "#e5f0ff" : "#0f172a",
              color: isActive ? "#0f172a" : "#e5f0ff",
            })}
          >
            Sign up
          </NavLink>
        </div>
      </nav>

      {/* Push content below navbar */}
      <div style={{ paddingTop: NAV_HEIGHT + 16 }}>
 <Routes>
  {/* Top-level routes */}
  <Route path="/" element={<Home />} />
  <Route path="/parkingpage" element={<ParkingPage />} />
  <Route path="/contactpage" element={<ContactPage />} />
  <Route
    path="/speedostatstraffic"
    element={<SpeedoStatsTraffic />}
  />
  <Route path="/speedoinfo" element={<SpeedoInfoPage />} />
  <Route path="/trafficroutespage" element={<TrafficRoutesPage />} />
  <Route path="/traficpolicepage" element={<TrafficPolicePage />} />
  <Route path="/login" element={<Login />} />
  <Route path="/signuppage" element={<SignupPage />} />
  <Route path="/riderpage" element={<RiderPage />} />
  <Route path="/passengerpage" element={<PassengerPage />} />
  <Route path="/police-riders" element={<PoliceRiderVerifyPage />} />
  <Route path="/profile" element={<UserProfilePage />} />
  <Route path="/dashboard/:id" element={<Dashboard />} />
    <Route path="emergency" element={<EmergencyPage />} />

  {/* ✅ Parking options page – keep it here, NOT inside /parking */}
  <Route
    path="/parking-options/:hotspot"
    element={<ParkingOptionsPage />}
  />

  {/* Nested layout for parking-related routes */}
  <Route path="/parking" element={<Layout />}>
    <Route index element={<ParkingPage />} />
    <Route path="parking" element={<ParkingPage />} />

    <Route path="parking-admin">
      <Route path="slots" element={<Slots />} />
      <Route path="vehicles" element={<Vehicles />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="dashboard/:id" element={<Dashboard />} />
      <Route path="dashboard/:id/slots" element={<Slots />} />
      <Route path="dashboard/:id/vehicles" element={<Vehicles />} />
      <Route path="dashboard/:id/alerts" element={<Alerts />} />
      <Route path="options" element={<Options />} />
    </Route>
  </Route>
</Routes>

      </div>
    </div>
  );
};

export default Nav;

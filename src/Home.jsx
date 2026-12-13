import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  collection,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "./Firebase";
import "./home.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";
import { isActiveTraffic, trafficPlace } from "./utils/traffic";

const CARBON_KG_PER_RIDE = 0.01;
const FUEL_LITRES_PER_RIDE = 0.05;

export default function Home() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, signOutUser } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);

  const fallbackHotspots = useMemo(
    () => [
      { place: t("snapshot_hotspot_1"), level: "high" },
      { place: t("snapshot_hotspot_2"), level: "medium" },
      { place: t("snapshot_hotspot_3"), level: "low" },
    ],
    [t]
  );
  const [hotspots, setHotspots] = useState(fallbackHotspots);
  const [totalRides, setTotalRides] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [carbonSavedKg, setCarbonSavedKg] = useState(0);
  const [fuelSavedL, setFuelSavedL] = useState(0);

  const handleLogout = async () => {
    try {
      await signOutUser();
      showToast(t("nav_logout_success"), "success");
      navigate("/");
    } catch {
      showToast(t("nav_logout_error"), "error");
    }
  };

  useEffect(() => {
    const trafficQuery = query(
      collection(db, "trafficUpdates"),
      orderBy("createdAt", "desc"),
      limit(10)
    );

    const unsubscribe = onSnapshot(
      trafficQuery,
      (snapshot) => {
        const active = snapshot.docs
          .map((item) => ({ id: item.id, ...(item.data() || {}) }))
          .filter((item) => isActiveTraffic(item))
          .slice(0, 3);

        if (active.length === 0) {
          setHotspots(fallbackHotspots);
          return;
        }
        setHotspots(
          active.map((item, index) => ({
            place: trafficPlace(item) || t(`snapshot_hotspot_${index + 1}`),
            level: item.level || (index === 0 ? "high" : index === 1 ? "medium" : "low"),
          }))
        );
      },
      () => showToast(t("home_traffic_load_error"), "error")
    );

    return () => unsubscribe();
  }, [t, fallbackHotspots, showToast]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getCountFromServer(collection(db, "routes")),
      getCountFromServer(collection(db, "riderProfiles")),
    ])
      .then(([routesCount, usersCount]) => {
        if (cancelled) return;
        const rides = routesCount.data().count;
        setTotalRides(rides);
        setTotalUsers(usersCount.data().count);
        setCarbonSavedKg(rides * CARBON_KG_PER_RIDE);
        setFuelSavedL(rides * FUEL_LITRES_PER_RIDE);
      })
      .catch(() => {
        if (!cancelled) showToast(t("home_stats_load_error"), "error");
      });

    return () => {
      cancelled = true;
    };
  }, [showToast, t]);

  return (
    <div className="home-page animate-fade-in">
      <section id="hero" className="hero-section">
        <div className="hero-left">
          <p className="hero-kicker">Maharashtra, India</p>
          <h1 className="hero-title">{t("hero_title")}</h1>
          <p className="hero-subtitle">{t("hero_subtitle")}</p>

          <div className="hero-actions">
            <NavLink to="/passengerpage" className="hero-btn hero-btn-primary">
              {t("start_passenger")}
            </NavLink>
            <NavLink to="/riderpage" className="hero-btn hero-btn-secondary">
              {t("start_rider")}
            </NavLink>
            <NavLink
              to={user ? "/profile" : "/login"}
              state={user ? undefined : { from: "/profile" }}
              className="hero-btn hero-btn-profile"
            >
              {t("profile_nav_label")}
            </NavLink>
          </div>

          <NavLink to="/traficpolicepage" className="hero-police-link">
            {t("police_login")}
          </NavLink>
        </div>

        <div className="hero-right">
          <div className="hero-phone">
            <div className="hero-phone-notch" />
            <div className="hero-phone-map">
              <div className="hero-route-line" />
              <div className="hero-car-icon">🚗</div>
              <div className="hero-marker hero-marker-red" />
              <div className="hero-marker hero-marker-orange" />
              <div className="hero-alert-banner">{t("hero_alert")}</div>
            </div>
          </div>
        </div>
      </section>

      <section id="helps-city" className="helps-section">
        <h2 className="section-title">{t("helps_title")}</h2>
        <div className="helps-grid">
          <div className="helps-card">
            <h3 className="helps-card-title">{t("helps_smarter")}</h3>
            <p className="helps-card-text">{t("helps_smarter_desc")}</p>
          </div>
          <div className="helps-card">
            <h3 className="helps-card-title">{t("helps_traffic")}</h3>
            <p className="helps-card-text">{t("helps_traffic_desc")}</p>
          </div>
          <div className="helps-card">
            <h3 className="helps-card-title">{t("helps_parking")}</h3>
            <p className="helps-card-text">{t("helps_parking_desc")}</p>
          </div>
          <div className="helps-card">
            <h3 className="helps-card-title">{t("helps_emergency")}</h3>
            <p className="helps-card-text">{t("helps_emergency_desc")}</p>
          </div>
        </div>
      </section>

      <section id="traffic-map" className="snapshot-section">
        <div className="snapshot-left">
          <h2 className="section-title">{t("snapshot_title")}</h2>
          <p className="section-subtitle">{t("snapshot_subtitle")}</p>
          <div className="snapshot-tiles">
            <div className="snapshot-tile snapshot-tile-high">
              {hotspots[0]?.place || t("snapshot_hotspot_1")}
            </div>
            <div className="snapshot-tile snapshot-tile-medium">
              {hotspots[1]?.place || t("snapshot_hotspot_2")}
            </div>
            <div className="snapshot-tile snapshot-tile-low">
              {hotspots[2]?.place || t("snapshot_hotspot_3")}
            </div>
          </div>
        </div>

        <div className="snapshot-right">
          <h3 className="snapshot-map-title">{t("snapshot_map_title")}</h3>
          <div className="snapshot-map">
            <div className="snapshot-pin snapshot-pin-red" />
            <div className="snapshot-pin snapshot-pin-orange" />
            <div className="snapshot-pin snapshot-pin-green" />
            <div className="snapshot-parking snapshot-parking-1">P</div>
            <div className="snapshot-parking snapshot-parking-2">P</div>
          </div>
        </div>
      </section>

      <section className="safety-strip">
        <div className="safety-strip-left">
          <h2 className="section-title safety-strip-title">{t("safety_title")}</h2>
          <ul className="safety-strip-list">
            <li>{t("safety_point_1")}</li>
            <li>{t("safety_point_2")}</li>
            <li>{t("safety_point_3")}</li>
          </ul>
        </div>
        <div className="safety-strip-right">
          <p className="safety-strip-caption">{t("safety_preview")}</p>
          <div className="safety-strip-card">
            <p className="safety-strip-ride">{t("safety_current_ride")}</p>
            <NavLink to="/emergency" className="safety-strip-btn roles-btn">
              {t("roles_panel_button")}
            </NavLink>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="how-section">
        <h2 className="section-title">{t("how_title")}</h2>
        <div className="how-grid">
          <div className="how-column">
            <h3 className="how-title">{t("how_passengers_title")}</h3>
            <ol className="how-list">
              <li>{t("how_passengers_1")}</li>
              <li>{t("how_passengers_2")}</li>
              <li>{t("how_passengers_3")}</li>
            </ol>
          </div>
          <div className="how-column">
            <h3 className="how-title">{t("how_riders_title")}</h3>
            <ol className="how-list">
              <li>{t("how_riders_1")}</li>
              <li>{t("how_riders_2")}</li>
              <li>{t("how_riders_3")}</li>
            </ol>
          </div>
        </div>
      </section>

      <section id="speedo-stats" className="stats-section">
        <h2 className="section-title">{t("stats_title")}</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{totalUsers}</div>
            <div className="stat-label">{t("stats_users")}</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalRides}</div>
            <div className="stat-label">{t("stats_rides")}</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{carbonSavedKg.toFixed(2)} kg</div>
            <div className="stat-label">{t("stats_carbon")}</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{fuelSavedL.toFixed(2)} L</div>
            <div className="stat-label">{t("stats_fuel")}</div>
          </div>
        </div>
        <p className="stats-note">{t("stats_note")}</p>
      </section>

      <section className="rewards-section">
        <h2 className="section-title">{t("rewards_title")}</h2>
        <p className="section-subtitle">{t("rewards_subtitle")}</p>
        <div className="rewards-card">
          <p className="rewards-label">{t("rewards_label")}</p>
          <div className="rewards-bar"><div className="rewards-bar-fill" /></div>
          <p className="rewards-progress">{t("rewards_progress")}</p>
        </div>
      </section>

      <section className="roles-section">
        <h2 className="section-title">{t("roles_title")}</h2>
        <div className="roles-grid">
          <div className="roles-card">
            <h3 className="roles-title">{t("roles_panel_title")}</h3>
            <p className="roles-text">{t("roles_panel_text")}</p>
            <NavLink to="/traficpolicepage" className="roles-btn">
              {t("roles_panel_button")}
            </NavLink>
          </div>
          <div className="roles-card">
            <h3 className="roles-title">{t("roles_city_title")}</h3>
            <p className="roles-text">{t("roles_city_text")}</p>
          </div>
        </div>
      </section>

      <footer id="contact" className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <h3 className="footer-logo">Speedo</h3>
            <p className="footer-text">{t("footer_tagline")}</p>
          </div>
          <div className="footer-links">
            <a href="#hero" className="footer-link">{t("home_about")}</a>
            <a href="#contact" className="footer-link">{t("home_contact")}</a>
            <span className="footer-link">{t("footer_privacy")}</span>
            <span className="footer-link">{t("footer_terms")}</span>
          </div>
          <div className="footer-meta">
            <p className="footer-meta-text">
              © {new Date().getFullYear()} Speedo. {t("footer_made_in")}
            </p>
          </div>
        </div>

        {user && (
          <div className="footer-logout">
            <button className="logout-btn" onClick={handleLogout}>
              {t("home_logout")}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}

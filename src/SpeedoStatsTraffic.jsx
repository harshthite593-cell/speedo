import { useEffect, useRef, useState } from "react";
import { db } from "./Firebase";
import {
  collection,
  getCountFromServer,
  getDocs,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useTheme } from "./ThemeContext";
import { useToast } from "./ToastContext";
import { isActiveTraffic, trafficPlace } from "./utils/traffic";
import "./speedoStatsTraffic.css";
import Chart from "chart.js/auto";

const CARBON_KG_PER_RIDE = 0.01;
const FUEL_LITRES_PER_RIDE = 0.05;

export default function SpeedoStatsTraffic() {
  const [loading, setLoading] = useState(true);
  const [topHotspots, setTopHotspots] = useState([]);
  const [totalRides, setTotalRides] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [completedRides, setCompletedRides] = useState(0);
  const [verifiedReports, setVerifiedReports] = useState(0);
  const [carbonSavedKg, setCarbonSavedKg] = useState(0);
  const [fuelSavedL, setFuelSavedL] = useState(0);
  const { language } = useLanguage();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const t = createT(language);
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const loadTraffic = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        const trafficQuery = query(
          collection(db, "trafficUpdates"),
          where("createdAt", ">=", Timestamp.fromDate(startOfMonth)),
          where("createdAt", "<", Timestamp.fromDate(endOfMonth))
        );
        const snapshot = await getDocs(trafficQuery);
        const counts = {};
        snapshot.forEach((document) => {
          const data = document.data();
          if (!isActiveTraffic(data)) return;
          const hotspot = trafficPlace(data) || "Unknown";
          counts[hotspot] = (counts[hotspot] || 0) + 1;
        });
        if (!cancelled) {
          setTopHotspots(
            Object.entries(counts)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([name, count]) => ({ name, count }))
          );
        }
      } catch {
        if (!cancelled) showToast(t("stats_traffic_load_error"), "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTraffic();
    return () => {
      cancelled = true;
    };
  }, [showToast, t]);

  // Completed rides and verified community reports. Silent failure keeps the
  // existing cards working for signed-out visitors on read-restricted data.
  useEffect(() => {
    let cancelled = false;
    const loadExtra = async () => {
      try {
        const completed = await getCountFromServer(
          query(collection(db, "rideRequests"), where("status", "==", "completed"))
        );
        if (!cancelled) setCompletedRides(completed.data().count);
      } catch {
        /* stays 0 */
      }
      try {
        const verified = await getCountFromServer(
          query(collection(db, "crowdReports"), where("status", "==", "verified"))
        );
        if (!cancelled) setVerifiedReports(verified.data().count);
      } catch {
        /* stays 0 */
      }
    };
    loadExtra();
    return () => {
      cancelled = true;
    };
  }, []);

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
        if (!cancelled) showToast(t("stats_impact_load_error"), "error");
      });
    return () => {
      cancelled = true;
    };
  }, [showToast, t]);

  useEffect(() => {
    if (!canvasRef.current || topHotspots.length === 0) return undefined;

    const rootStyle = getComputedStyle(document.documentElement);
    const textColor = rootStyle.getPropertyValue("--text").trim() || "#0f172a";
    const mutedColor = rootStyle.getPropertyValue("--muted-text").trim() || "#6b7280";
    const borderColor = rootStyle.getPropertyValue("--card-border").trim() || "rgba(148,163,184,0.5)";

    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: topHotspots.map((hotspot) => hotspot.name),
        datasets: [
          {
            label: t("stats_traffic_bar_label"),
            data: topHotspots.map((hotspot) => hotspot.count),
            backgroundColor: [
              "rgba(59, 130, 246, 0.8)",
              "rgba(249, 115, 22, 0.8)",
              "rgba(239, 68, 68, 0.85)",
            ],
            borderColor,
            borderWidth: 1,
            borderRadius: 10,
            maxBarThickness: 60,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (context) => `${context.parsed.y} ${t("stats_incidents_suffix")}`,
            },
          },
        },
        scales: {
          x: { ticks: { color: mutedColor }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: mutedColor },
            grid: { color: "rgba(148, 163, 184, 0.2)" },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [topHotspots, language, theme, t]);

  return (
    <div className="traffic-page-shell">
      <div className="traffic-stats-card">
        <div className="traffic-stats-header">
          <h2 className="traffic-stats-title">{t("stats_traffic_title")}</h2>
          <p className="traffic-stats-subtitle">
            {loading ? t("stats_loading") : t("stats_traffic_subtitle")}
          </p>
        </div>

        {loading && <p className="traffic-stats-empty">{t("stats_loading")}</p>}
        {!loading && topHotspots.length === 0 && (
          <p className="traffic-stats-empty">{t("stats_traffic_empty")}</p>
        )}
        {!loading && topHotspots.length > 0 && (
          <div className="traffic-stats-chart-wrapper">
            <canvas ref={canvasRef} aria-label={t("stats_traffic_title")} />
          </div>
        )}
      </div>

      <section className="traffic-impact-card">
        <div className="traffic-impact-header">
          <h2 className="traffic-impact-title">{t("impact_title")}</h2>
          <p className="traffic-impact-subtitle">{t("impact_subtitle")}</p>
        </div>
        <div className="traffic-impact-grid">
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_users")}</span>
            <span className="impact-value">{totalUsers}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_rides")}</span>
            <span className="impact-value">{totalRides}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_completed_rides")}</span>
            <span className="impact-value">{completedRides}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_crowd_reports")}</span>
            <span className="impact-value">{verifiedReports}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_carbon")}</span>
            <span className="impact-value">{carbonSavedKg.toFixed(2)} kg</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">{t("stats_fuel")}</span>
            <span className="impact-value">{fuelSavedL.toFixed(2)} L</span>
          </div>
        </div>
        <p className="traffic-impact-note">{t("impact_note")}</p>
      </section>
    </div>
  );
}

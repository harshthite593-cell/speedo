// src/pages/SpeedoStatsTraffic.jsx
import { useEffect, useRef, useState } from "react";
import { db } from "./Firebase";
import {
  collection,
  query,
  where,
  getDocs,
  Timestamp,
  onSnapshot,
} from "firebase/firestore";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./speedostatstraffic.css";

import Chart from "chart.js/auto";

function SpeedoStatsTraffic() {
  const [loading, setLoading] = useState(true);
  const [topHotspots, setTopHotspots] = useState([]);

  // Speedo impact (same logic as Home)
  const [totalRides, setTotalRides] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [carbonSavedKg, setCarbonSavedKg] = useState(0);
  const [fuelSavedL, setFuelSavedL] = useState(0);

  const { language } = useLanguage();
  const t = createT(language);

  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  // Fetch monthly top hotspots from Firestore
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          1
        );

        const qTraffic = query(
          collection(db, "trafficUpdates"),
          where("createdAt", ">=", Timestamp.fromDate(startOfMonth)),
          where("createdAt", "<", Timestamp.fromDate(endOfMonth))
        );

        const snap = await getDocs(qTraffic);

        const counts = {};
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const hotspot = data.hotspot || "Unknown";
          counts[hotspot] = (counts[hotspot] || 0) + 1;
        });

        const sorted = Object.entries(counts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name, count]) => ({ name, count }));

        setTopHotspots(sorted);
      } catch (e) {
        console.error("Error loading traffic stats", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Live Speedo impact stats
  useEffect(() => {
    const unsubRoutes = onSnapshot(collection(db, "routes"), (snap) => {
      const count = snap.size;
      setTotalRides(count);
      const carbon = count * 0.01; // 10 rides = 0.1 kg
      const fuel = count * 0.05; // 10 rides = 0.5 L
      setCarbonSavedKg(carbon);
      setFuelSavedL(fuel);
    });

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      setTotalUsers(snap.size);
    });

    return () => {
      unsubRoutes();
      unsubUsers();
    };
  }, []);

  // Create / update chart when data or theme or language changes
  useEffect(() => {
    if (!canvasRef.current) return;
    if (!topHotspots.length) return;

    const rootStyle = getComputedStyle(document.documentElement);
    const textColor = rootStyle.getPropertyValue("--text") || "#0f172a";
    const mutedColor =
      rootStyle.getPropertyValue("--muted-text") || "#6b7280";
    const borderColor =
      rootStyle.getPropertyValue("--card-border") || "rgba(148,163,184,0.5)";

    const labels = topHotspots.map((h) => h.name);
    const data = topHotspots.map((h) => h.count);

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: t("stats_traffic_bar_label"),
            data,
            backgroundColor: [
              "rgba(59, 130, 246, 0.8)",
              "rgba(249, 115, 22, 0.8)",
              "rgba(239, 68, 68, 0.85)",
            ],
            borderColor: borderColor,
            borderWidth: 1,
            borderRadius: 10,
            hoverBackgroundColor: [
              "rgba(59, 130, 246, 1)",
              "rgba(249, 115, 22, 1)",
              "rgba(239, 68, 68, 1)",
            ],
            maxBarThickness: 60,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: textColor,
              font: { size: 11 },
            },
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#e5e7eb",
            bodyColor: "#e5e7eb",
            borderColor: "rgba(148,163,184,0.6)",
            borderWidth: 1,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) =>
                `${ctx.parsed.y} ${t("stats_incidents_suffix")}`,
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: mutedColor,
            },
            grid: {
              display: false,
            },
          },
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0,
              color: mutedColor,
            },
            grid: {
              color: "rgba(148, 163, 184, 0.2)",
            },
          },
        },
        animation: {
          duration: 800,
          easing: "easeOutCubic",
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
      }
    };
  }, [topHotspots, language]);

  return (
    <div className="traffic-page-shell">
      {/* Traffic chart card */}
      <div className="traffic-stats-card">
        <div className="traffic-stats-header">
          <h2 className="traffic-stats-title">
            {t("stats_traffic_title")}
          </h2>
          <p className="traffic-stats-subtitle">
            {loading
              ? t("stats_loading")
              : t("stats_traffic_subtitle")}
          </p>
        </div>

        {loading && (
          <p className="traffic-stats-empty">
            {t("stats_loading")}
          </p>
        )}

        {!loading && topHotspots.length === 0 && (
          <p className="traffic-stats-empty">
            {t("stats_traffic_empty")}
          </p>
        )}

        {!loading && topHotspots.length > 0 && (
          <div className="traffic-stats-chart-wrapper">
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>

      {/* Speedo Impact card (same idea as Home, but richer) */}
      <section className="traffic-impact-card">
        <div className="traffic-impact-header">
          <h2 className="traffic-impact-title">
            {t("impact_title")}
          </h2>
          <p className="traffic-impact-subtitle">
            {t("impact_subtitle")}
          </p>
        </div>

        <div className="traffic-impact-grid">
          <div className="impact-stat-card">
            <span className="impact-label">
              {t("stats_users")}
            </span>
            <span className="impact-value">{totalUsers}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">
              {t("stats_rides")}
            </span>
            <span className="impact-value">{totalRides}</span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">
              {t("stats_carbon")}
            </span>
            <span className="impact-value">
              {carbonSavedKg.toFixed(2)} kg
            </span>
          </div>
          <div className="impact-stat-card">
            <span className="impact-label">
              {t("stats_fuel")}
            </span>
            <span className="impact-value">
              {fuelSavedL.toFixed(2)} L
            </span>
          </div>
        </div>

        <p className="traffic-impact-note">
          {t("impact_note")}
        </p>
      </section>
    </div>
  );
}

export default SpeedoStatsTraffic;

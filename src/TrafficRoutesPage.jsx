import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { trafficIcon } from "./utils/mapIcons";
import CrowdReportForm from "./components/CrowdReportForm";
import CrowdReportList from "./components/CrowdReportList";
import "./traffic.css";

const DEFAULT_CENTER = [17.6599, 75.9064];

const HOTSPOTS = [
  { id: "traffic_1", level: "high", position: [17.677, 75.906] },
  { id: "traffic_4", level: "medium", position: [17.659, 75.915] },
  { id: "traffic_2", level: "medium", position: [17.665, 75.925] },
  { id: "traffic_3", level: "medium", position: [17.655, 75.915] },
];

export default function TrafficRoutesPage() {
  const { language } = useLanguage();
  const t = createT(language);

  return (
    <div className="hotspots-page">
      <div className="hotspots-header-card">
        <h1 className="hotspots-title">{t("hotspots_title")}</h1>
        <p className="hotspots-subtitle">{t("hotspots_subtitle")}</p>
        <div className="hotspots-badges">
          <span className="hotspots-badge hotspots-badge-high">
            {t("hotspots_badge_high")}
          </span>
          <span className="hotspots-badge hotspots-badge-medium">
            {t("hotspots_badge_medium")}
          </span>
          <span className="hotspots-badge hotspots-badge-low">
            {t("hotspots_badge_low")}
          </span>
        </div>
      </div>

      <div className="hotspots-layout">
        <div className="hotspots-list">
          <h2 className="hotspots-list-title">{t("hotspots_list_title")}</h2>
          <p className="hotspots-list-subtitle">{t("hotspots_list_subtitle")}</p>

          <div className="hotspots-cards">
            {HOTSPOTS.map((spot, index) => (
              <div
                key={spot.id}
                className={`hotspot-card hotspot-card-${spot.level}`}
              >
                <div className="hotspot-card-header">
                  <span className="hotspot-dot" />
                  <h3 className="hotspot-name">
                    {t(`hotspot_${index + 1}_title`)}
                  </h3>
                </div>
                <p className="hotspot-description">
                  {t(`hotspot_${index + 1}_description`)}
                </p>
                <p className="hotspot-tagline">{t("hotspot_tip")}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="hotspots-map-wrapper">
          <MapContainer center={DEFAULT_CENTER} zoom={13} className="hotspots-map">
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {HOTSPOTS.map((spot, index) => (
              <Marker key={spot.id} position={spot.position} icon={trafficIcon}>
                <Popup>
                  <strong>{t(`hotspot_${index + 1}_title`)}</strong>
                  <br />
                  {t(`hotspot_${index + 1}_description`)}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      <section className="crowd-section">
        <CrowdReportForm />
        <CrowdReportList />
      </section>
    </div>
  );
}

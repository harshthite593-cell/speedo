import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import "./parking.css";
import { PLACES } from "./data/places";
import { parkingIcon } from "./utils/mapIcons";
import { parkingIdFromName } from "./utils/parking";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

const DEFAULT_CENTER = [17.6599, 75.9064];

function categorizeSpot(spot) {
  const tags = spot.tags || {};
  const name = String(tags.name || "").toLowerCase();
  const operator = String(tags.operator || "").toLowerCase();
  if (name.includes("hospital") || operator.includes("hospital")) return null;

  let type = "public";
  if (tags.access === "private") type = "private";
  else if (tags.parking === "surface") type = "open";
  else if (name.includes("mall")) type = "mall";
  return { ...spot, type };
}

export default function ParkingPage() {
  const { language } = useLanguage();
  const t = createT(language);
  const [parkingSpots, setParkingSpots] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedHotspotName, setSelectedHotspotName] = useState("");
  const navigate = useNavigate();

  const filterLabels = {
    all: t("parking_filter_all"),
    public: t("parking_filter_public"),
    private: t("parking_filter_private"),
    mall: t("parking_filter_mall"),
    open: t("parking_filter_open"),
  };

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timeout = setTimeout(() => controller.abort(), 15000);

    fetch("/api/parking", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Parking API error: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.elements)) {
          throw new Error("Invalid parking API response");
        }
        if (cancelled) return;
        setParkingSpots(data.elements.map(categorizeSpot).filter(Boolean));
      })
      .catch((fetchError) => {
        if (!cancelled && fetchError.name !== "AbortError") {
          setError(t("parking_load_error"));
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [t]);

  const filteredSpots =
    filter === "all"
      ? parkingSpots
      : parkingSpots.filter((spot) => spot.type === filter);

  const handleSpotClick = (spot) => {
    const name = spot.tags?.name || t("parking_area");
    const parkingId = parkingIdFromName(name);
    navigate(`/dashboard/${encodeURIComponent(parkingId)}`, {
      state: {
        id: parkingId,
        name,
        type: spot.type,
        lat: spot.lat,
        lon: spot.lon,
        osmId: spot.id,
      },
    });
  };

  const handleSearchParking = () => {
    if (!selectedHotspotName) return;
    navigate(`/parking-options/${encodeURIComponent(selectedHotspotName)}`);
  };

  return (
    <div className="parking-page-shell">
      <div className="parking-hotspot-toolbar">
        <select
          className="parking-hotspot-select"
          value={selectedHotspotName}
          onChange={(event) => setSelectedHotspotName(event.target.value)}
          aria-label={t("parking_select_hotspot")}
        >
          <option value="">{t("parking_select_hotspot")}</option>
          {PLACES.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <button
          className="parking-hotspot-search-btn"
          onClick={handleSearchParking}
          disabled={!selectedHotspotName}
        >
          {t("parking_search_button")}
        </button>
      </div>

      <div className="parking-toolbar" aria-label={t("parking_map_label")}>
        {Object.entries(filterLabels).map(([type, label]) => (
          <button key={type} onClick={() => setFilter(type)} aria-pressed={filter === type}>
            {label}
          </button>
        ))}
      </div>

      {loading && <p className="parking-status-text">{t("parking_loading")}</p>}
      {error && <p className="parking-status-text parking-status-error">{error}</p>}

      <div className="parking-map-frame">
        <div className="parking-map-glow" />
        <MapContainer center={DEFAULT_CENTER} zoom={14} className="parking-map-inner">
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {filteredSpots.map((spot) => (
            <Marker
              key={spot.id}
              position={[spot.lat, spot.lon]}
              icon={parkingIcon}
              eventHandlers={{ click: () => handleSpotClick(spot) }}
            >
              <Popup>
                <strong>{spot.tags?.name || t("parking_area")}</strong>
                <br />
                {t("parking_type")}: {filterLabels[spot.type] || spot.type}
                <br />
                <button className="parking-popup-button" onClick={() => handleSpotClick(spot)}>
                  {t("parking_open_dashboard")}
                </button>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

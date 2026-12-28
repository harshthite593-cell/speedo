import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import "./parking.css";
import { PLACES } from "./data/places";
import { parkingIcon, parkingIconSelected, userIcon } from "./utils/mapIcons";
import { distanceMeters, formatDistance, parkingIdFromName } from "./utils/parking";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

const DEFAULT_CENTER = { lat: 17.6599, lon: 75.9064 };
const RADIUS_OPTIONS = [3, 6, 12];
const ZOOM_BY_RADIUS = { 3: 14, 6: 13, 12: 12 };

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

function spotName(spot, fallback) {
  return spot.tags?.name || fallback;
}

function spotParkingId(spot) {
  const explicit = spot.tags?.["speedo:parkingId"];
  if (explicit) return explicit;
  const name = spot.tags?.name;
  return name ? parkingIdFromName(name) : `osm-${spot.id}`;
}

function MapFocus({ center, radiusKm, selectedSpot }) {
  const map = useMap();

  useEffect(() => {
    map.setView([center.lat, center.lon], ZOOM_BY_RADIUS[radiusKm] || 14, { animate: true });
  }, [map, center.lat, center.lon, radiusKm]);

  useEffect(() => {
    if (selectedSpot) map.panTo([selectedSpot.lat, selectedSpot.lon], { animate: true });
  }, [map, selectedSpot]);

  return null;
}

export default function ParkingPage() {
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();

  const geoSupported = typeof navigator !== "undefined" && Boolean(navigator.geolocation);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [locationState, setLocationState] = useState(() => (geoSupported ? "locating" : "fallback"));
  const [geoToken, setGeoToken] = useState(0);
  const [radiusKm, setRadiusKm] = useState(3);
  const [spots, setSpots] = useState([]);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [selectedHotspotName, setSelectedHotspotName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);
  const requestRef = useRef(0);
  const markerRefs = useRef({});
  const geoRef = useRef(0);

  const filterLabels = {
    all: t("parking_filter_all"),
    public: t("parking_filter_public"),
    private: t("parking_filter_private"),
    mall: t("parking_filter_mall"),
    open: t("parking_filter_open"),
  };
  const radiusLabels = {
    3: t("parking_radius_3km"),
    6: t("parking_radius_6km"),
    12: t("parking_radius_12km"),
  };

  useEffect(() => {
    if (!geoSupported) return undefined;
    const requestId = ++geoRef.current;
    const timer = setTimeout(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (geoRef.current !== requestId) return;
          setCenter({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          });
          setLocationState("located");
        },
        () => {
          if (geoRef.current !== requestId) return;
          setLocationState("fallback");
        },
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
      );
    }, 0);
    return () => {
      clearTimeout(timer);
      geoRef.current += 1;
    };
  }, [geoSupported, geoToken]);

  useEffect(() => {
    const requestId = ++requestRef.current;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const loadSpots = async () => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        lat: center.lat.toFixed(5),
        lon: center.lon.toFixed(5),
        radius: String(radiusKm * 1000),
      });
      try {
        const response = await fetch(`/api/parking?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Parking API error: ${response.status}`);
        const data = await response.json();
        if (!data || !Array.isArray(data.elements)) {
          throw new Error("Invalid parking API response");
        }
        if (requestRef.current !== requestId) return;
        const nextSpots = data.elements
          .map(categorizeSpot)
          .filter(Boolean)
          .map((spot) => ({
            ...spot,
            distance: distanceMeters(center.lat, center.lon, spot.lat, spot.lon),
          }))
          .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
        setSpots(nextSpots);
        setSelectedId((current) =>
          current && nextSpots.some((spot) => spot.id === current) ? current : null
        );
      } catch (fetchError) {
        if (requestRef.current !== requestId) return;
        if (fetchError?.name === "AbortError") return;
        setSpots([]);
        setError(t("parking_load_error"));
      } finally {
        clearTimeout(timeout);
        if (requestRef.current === requestId) setLoading(false);
      }
    };

    const timer = setTimeout(loadSpots, 0);

    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
      requestRef.current += 1;
    };
  }, [center.lat, center.lon, radiusKm, retryToken, t]);

  const handleUseLocation = () => {
    if (!geoSupported) return;
    setLocationState("locating");
    setGeoToken((value) => value + 1);
  };

  const filteredSpots = useMemo(
    () => (filter === "all" ? spots : spots.filter((spot) => spot.type === filter)),
    [spots, filter]
  );

  const selectedSpot = useMemo(
    () => filteredSpots.find((spot) => spot.id === selectedId) || null,
    [filteredSpots, selectedId]
  );

  const handleSpotOpen = (spot) => {
    const name = spotName(spot, t("parking_area"));
    const parkingId = spotParkingId(spot);
    const requestedSlots = Number(spot.tags?.["speedo:totalSlots"]);
    navigate(`/dashboard/${encodeURIComponent(parkingId)}`, {
      state: {
        id: parkingId,
        name,
        type: spot.type,
        area: spot.tags?.["speedo:area"] || "",
        lat: spot.lat,
        lon: spot.lon,
        osmId: spot.id,
        totalSlots: Number.isFinite(requestedSlots) && requestedSlots > 0 ? requestedSlots : 6,
      },
    });
  };

  const handleSpotSelect = (spot) => {
    setSelectedId(spot.id);
    const marker = markerRefs.current[spot.id];
    if (marker?.openPopup) marker.openPopup();
  };

  const handleSearchParking = () => {
    if (!selectedHotspotName) return;
    navigate(`/parking-options/${encodeURIComponent(selectedHotspotName)}`);
  };

  const locationNote =
    locationState === "located"
      ? t("parking_location_found")
      : locationState === "locating"
        ? t("parking_locating")
        : t("parking_location_fallback");

  return (
    <div className="parking-page-shell">
      <header className="parking-head">
        <div className="parking-head-copy">
          <p className="parking-eyebrow">{t("parking_eyebrow")}</p>
          <h1 className="parking-title">{t("parking_title")}</h1>
          <p className="parking-subtitle">{t("parking_subtitle")}</p>
        </div>
        <div className="parking-head-actions">
          <button
            type="button"
            className="parking-locate-btn"
            onClick={handleUseLocation}
            disabled={locationState === "locating"}
          >
            <i className="ri-focus-3-line" aria-hidden="true" />
            {locationState === "locating" ? t("parking_locating") : t("parking_use_location")}
          </button>
          <div className="parking-radius-group" role="group" aria-label={t("parking_radius_label")}>
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                className={radiusKm === km ? "is-active" : ""}
                aria-pressed={radiusKm === km}
                onClick={() => setRadiusKm(km)}
              >
                {radiusLabels[km]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <p className="parking-location-note" role="status">
        <i className="ri-map-pin-line" aria-hidden="true" />
        {locationNote}
      </p>

      <div className="parking-controls">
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
            type="button"
            className="parking-hotspot-search-btn"
            onClick={handleSearchParking}
            disabled={!selectedHotspotName}
          >
            {t("parking_search_button")}
          </button>
        </div>

        <div className="parking-toolbar" aria-label={t("parking_map_label")}>
          {Object.entries(filterLabels).map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              aria-pressed={filter === type}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="parking-layout">
        <div className="parking-map-frame">
          <MapContainer
            center={[center.lat, center.lon]}
            zoom={ZOOM_BY_RADIUS[3]}
            className="parking-map-inner"
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapFocus center={center} radiusKm={radiusKm} selectedSpot={selectedSpot} />
            {locationState === "located" && (
              <Marker position={[center.lat, center.lon]} icon={userIcon} zIndexOffset={600}>
                <Popup>{t("parking_you_are_here")}</Popup>
              </Marker>
            )}
            {filteredSpots.map((spot) => (
              <Marker
                key={spot.id}
                position={[spot.lat, spot.lon]}
                icon={selectedId === spot.id ? parkingIconSelected : parkingIcon}
                zIndexOffset={selectedId === spot.id ? 300 : 0}
                ref={(marker) => {
                  if (marker) markerRefs.current[spot.id] = marker;
                }}
              >
                <Popup>
                  <div className="parking-popup">
                    <strong>{spotName(spot, t("parking_area"))}</strong>
                    <span>
                      {t("parking_type")}: {filterLabels[spot.type] || spot.type}
                    </span>
                    {spot.distance != null && (
                      <span>
                        {t("parking_distance_label")}: {formatDistance(spot.distance)}
                      </span>
                    )}
                    <button
                      type="button"
                      className="parking-popup-button"
                      onClick={() => handleSpotOpen(spot)}
                    >
                      {t("parking_park_here")}
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          {loading && <span className="parking-map-chip">{t("parking_loading")}</span>}
        </div>

        <aside className="parking-nearby" aria-label={t("parking_nearby_title")}>
          <div className="parking-nearby-head">
            <h2 className="parking-nearby-title">{t("parking_nearby_title")}</h2>
            <span className="parking-nearby-count">
              {loading ? "…" : t("parking_nearby_count", { count: filteredSpots.length })}
            </span>
          </div>

          {error && (
            <div className="parking-status-error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="parking-retry-btn"
                onClick={() => setRetryToken((value) => value + 1)}
              >
                {t("parking_retry")}
              </button>
            </div>
          )}

          {!error && !loading && filteredSpots.length === 0 && (
            <div className="parking-empty">
              <p>{t("parking_no_results")}</p>
              <p className="parking-empty-hint">{t("parking_no_results_hint")}</p>
              {radiusKm < 12 && (
                <button
                  type="button"
                  className="parking-wider-btn"
                  onClick={() => setRadiusKm(12)}
                >
                  {t("parking_search_wider")}
                </button>
              )}
            </div>
          )}

          {!error && filteredSpots.length > 0 && (
            <ul className="parking-spot-list" aria-label={t("parking_spot_list_label")}>
              {filteredSpots.map((spot) => {
                const name = spotName(spot, t("parking_area"));
                const area = spot.tags?.["speedo:area"];
                const active = selectedId === spot.id;
                return (
                  <li
                    key={spot.id}
                    className={`parking-spot-card${active ? " is-selected" : ""}`}
                  >
                    <button
                      type="button"
                      className="parking-spot-select"
                      onClick={() => handleSpotSelect(spot)}
                      aria-pressed={active}
                    >
                      <span
                        className={`parking-type-dot parking-type-dot--${spot.type}`}
                        aria-hidden="true"
                      />
                      <span className="parking-spot-main">
                        <span className="parking-spot-name">{name}</span>
                        <span className="parking-spot-meta">
                          {filterLabels[spot.type] || spot.type}
                          {area ? ` · ${area}` : ""}
                        </span>
                      </span>
                    </button>
                    <span className="parking-spot-side">
                      <span className="parking-spot-distance">
                        {spot.distance != null ? formatDistance(spot.distance) : ""}
                      </span>
                      <button
                        type="button"
                        className="parking-spot-cta"
                        onClick={() => handleSpotOpen(spot)}
                      >
                        {t("parking_park_here")}
                        <i className="ri-arrow-right-line" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}

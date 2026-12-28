import { useEffect, useState } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./passenger.css";

const DEFAULT_CENTER = [17.6599, 75.9064];

// Keeps the map centered on the latest shared position as it refreshes.
function MapFollow({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.setView([lat, lng], Math.max(map.getZoom(), 15));
    }
  }, [lat, lng, map]);
  return null;
}

export default function RideSharePage() {
  const { language } = useLanguage();
  const t = createT(language);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const token = window.location.hash.slice(1);
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/share/view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }), cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");
        const value = await response.json();
        if (active) { setData(value); setError(false); }
      } catch { if (active) setError(true); }
    };
    load();
    const timer = setInterval(load, 15000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const lat = Number(data?.lat);
  const lng = Number(data?.lng);
  const accuracy = Number(data?.accuracy);
  const hasPosition = data && Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <main className="passenger-page">
      <section className="passenger-form-card">
        <h1>{t("share_view_title")}</h1>
        <p>{t("share_view_note")}</p>
        {error ? (
          <p role="alert">{t("share_unavailable")}</p>
        ) : data?.updatedAt ? (
          <>
            <p>{t("share_updated")}: {new Date(data.updatedAt).toLocaleString()}</p>
            {hasPosition ? (
              <div className="share-map-wrapper" role="img" aria-label={t("share_map_label")}>
                <MapContainer center={[lat, lng]} zoom={15} className="share-map" scrollWheelZoom={false}>
                  <TileLayer
                    attribution="© OpenStreetMap contributors"
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <CircleMarker center={[lat, lng]} radius={7} />
                  {Number.isFinite(accuracy) && accuracy > 0 ? (
                    <Circle center={[lat, lng]} radius={Math.min(accuracy, 500)} />
                  ) : null}
                  <MapFollow lat={lat} lng={lng} />
                </MapContainer>
              </div>
            ) : (
              <p>{t("share_waiting")}</p>
            )}
            {Number.isFinite(accuracy) && accuracy > 0 ? (
              <p>{t("share_accuracy")}: {Math.round(accuracy)} m</p>
            ) : null}
            {hasPosition ? (
              <a
                href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=16/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`}
                target="_blank"
                rel="noreferrer"
              >
                {t("share_open_map")}
              </a>
            ) : null}
          </>
        ) : (
          <p>{t("share_waiting")}</p>
        )}
      </section>
    </main>
  );
}

import { useEffect, useState } from "react";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./passenger.css";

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
  return <main className="passenger-page"><section className="passenger-form-card">
    <h1>{t("share_view_title")}</h1><p>{t("share_view_note")}</p>
    {error ? <p role="alert">{t("share_unavailable")}</p> : data?.updatedAt ? <>
      <p>{t("share_updated")}: {new Date(data.updatedAt).toLocaleString()}</p>
      <p>{t("share_accuracy")}: {Math.round(data.accuracy)} m</p>
      <a href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(data.lat)}&mlon=${encodeURIComponent(data.lng)}#map=16/${encodeURIComponent(data.lat)}/${encodeURIComponent(data.lng)}`} target="_blank" rel="noreferrer">{t("share_open_map")}</a>
    </> : <p>{t("share_waiting")}</p>}
  </section></main>;
}

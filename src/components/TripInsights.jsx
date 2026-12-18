import { useState } from "react";
import { PLACES } from "../data/places";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";

export default function TripInsights() {
  const { language } = useLanguage();
  const t = createT(language);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [arrival, setArrival] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const estimate = async (event) => {
    event.preventDefault();
    setBusy(true); setError(false); setResult(null);
    try {
      const params = new URLSearchParams({ from, to });
      const response = await fetch(`/api/ai/eta?${params}`);
      if (!response.ok) throw new Error("unavailable");
      setResult(await response.json());
    } catch { setError(true); }
    finally { setBusy(false); }
  };
  const leave = result?.available && arrival && !Number.isNaN(new Date(arrival).getTime())
    ? new Date(new Date(arrival).getTime() - Math.ceil(result.minutes * 1.2) * 60000)
    : null;
  return <section className="ai-panel trip-insights">
    <h2 className="ai-panel-title">{t("eta_title")}</h2>
    <p>{t("eta_note")}</p>
    <form onSubmit={estimate} className="trip-insights__form">
      <label>{t("eta_from")}<select value={from} onChange={(e) => { setFrom(e.target.value); setResult(null); }} required><option value="">—</option>{PLACES.map(place => <option key={place}>{place}</option>)}</select></label>
      <label>{t("eta_to")}<select value={to} onChange={(e) => { setTo(e.target.value); setResult(null); }} required><option value="">—</option>{PLACES.map(place => <option key={place}>{place}</option>)}</select></label>
      <label>{t("eta_arrival")}<input type="datetime-local" value={arrival} onChange={(e) => setArrival(e.target.value)} /></label>
      <button className="ai-button ai-button--primary" disabled={busy || !from || !to || from === to}>{t("eta_get")}</button>
    </form>
    {error && <p role="alert">{t("eta_error")}</p>}
    {result && <div role="status">{result.available ? <>
      <p>{t("eta_result", { minutes: result.minutes, count: result.sampleSize })}</p>
      {leave && <p>{t("eta_leave", { time: leave.toLocaleString() })}</p>}
    </> : <p>{t("eta_insufficient")}</p>}</div>}
  </section>;
}

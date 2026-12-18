import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useAuth } from "../contexts/AuthContext";

export default function LiveRideShare({ rideId }) {
  const { getIdToken } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const watch = useRef(null);
  const lastSent = useRef(0);
  const stopWatch = () => { if (watch.current !== null) navigator.geolocation.clearWatch(watch.current); watch.current = null; };
  useEffect(() => () => stopWatch(), []);
  const call = async (path, method, body) => {
    const token = await getIdToken();
    const response = await fetch(`/api/rides/${encodeURIComponent(rideId)}/${path}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok) throw new Error(t("share_error"));
    return response.status === 204 ? null : response.json();
  };
  const stop = async () => {
    stopWatch(); setBusy(true);
    try { await call("share", "DELETE"); setLink(""); setError(""); }
    catch { setError(t("share_stop_error")); }
    finally { setBusy(false); }
  };
  const start = async () => {
    if (!navigator.geolocation) { setError(t("share_error")); return; }
    setBusy(true); setError("");
    try {
      // Ask for permission before creating a bearer link.
      const first = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000 }));
      const result = await call("share", "POST");
      const send = async (position) => {
        if (Date.now() - lastSent.current < 10000) return;
        lastSent.current = Date.now();
        try { await call("location", "POST", { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy }); }
        catch { stopWatch(); setError(t("share_error")); throw new Error("Location update failed"); }
      };
      try { await send(first); } catch (error) { await call("share", "DELETE").catch(() => {}); throw error; }
      setLink(`${window.location.origin}/ride-share#${result.token}`);
      watch.current = navigator.geolocation.watchPosition((position) => { send(position).catch(() => {}); }, () => setError(t("share_error")), { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
    } catch { setError(t("share_error")); }
    finally { setBusy(false); }
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Speedo", text: t("share_message"), url: link });
      else await navigator.clipboard.writeText(link);
    } catch { setError(t("share_copy_error")); }
  };
  return <section className="ride-sharing">
    <h3>{t("share_title")}</h3><p>{t("share_note")}</p>
    {!link ? <div className="status-actions"><button className="btn-secondary" disabled={busy} onClick={start}>{t("share_start")}</button><button className="btn-danger" disabled={busy} onClick={stop}>{t("share_stop")}</button></div> : <>
      <label htmlFor="share-link">{t("share_link")}</label><input id="share-link" readOnly value={link} onFocus={(e) => e.target.select()} />
      <div className="status-actions"><button className="btn-secondary" onClick={share}>{t("share_send")}</button><button className="btn-danger" disabled={busy} onClick={stop}>{t("share_stop")}</button></div>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

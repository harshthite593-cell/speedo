import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { addSlot, getSlots } from "./services/parking";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

export default function Slots() {
  const { parkingId } = useParams();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const [slots, setSlots] = useState([]);
  const [slotNumber, setSlotNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!parkingId) return undefined;
    let cancelled = false;
    setLoading(true);
    getSlots(parkingId)
      .then((items) => {
        if (!cancelled) setSlots(items);
      })
      .catch(() => {
        if (!cancelled) showToast(t("admin_slots_load_error"), "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [parkingId, showToast, t]);

  const handleAddSlot = async (event) => {
    event.preventDefault();
    if (!slotNumber.trim()) return;
    setSubmitting(true);
    try {
      const slot = await addSlot({ parkingId, slotNumber });
      setSlots((current) =>
        [...current, slot].sort((a, b) => String(a.slotNumber).localeCompare(String(b.slotNumber)))
      );
      setSlotNumber("");
      showToast(t("admin_slot_added"), "success");
    } catch {
      showToast(t("admin_slot_add_error"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-title">{t("admin_slots_title")}</h1>
          <p className="admin-subtitle">
            {t("admin_slots_subtitle", { parkingId })}
          </p>
        </div>
      </div>

      <form className="admin-actions" onSubmit={handleAddSlot}>
        <input
          className="admin-input"
          style={{ maxWidth: 260 }}
          value={slotNumber}
          onChange={(event) => setSlotNumber(event.target.value)}
          placeholder={t("admin_slot_number_placeholder")}
          aria-label={t("admin_slot_number")}
          required
        />
        <button className="admin-btn" type="submit" disabled={submitting}>
          {submitting ? t("admin_adding_slot") : t("admin_add_slot")}
        </button>
      </form>

      {loading ? (
        <div className="admin-empty">{t("admin_slots_loading")}</div>
      ) : slots.length === 0 ? (
        <div className="admin-empty">{t("admin_slots_empty")}</div>
      ) : (
        <div className="slot-list">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className={`slot-card ${slot.status === "occupied" ? "slot-card--occupied" : "slot-card--vacant"}`}
            >
              {slot.slotNumber}
              <div style={{ fontSize: 12, marginTop: 6 }}>
                {slot.status === "occupied"
                  ? t("dashboard_status_occupied")
                  : t("dashboard_status_free")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

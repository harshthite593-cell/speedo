import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getSlots, getVehicles, parkVehicle, releaseVehicle } from "./services/parking";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { isValidVehicleReg, normalizeVehicleReg } from "./utils/validation";

export default function Vehicles() {
  const { parkingId } = useParams();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const [slots, setSlots] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [slotNumber, setSlotNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!parkingId) return;
    setLoading(true);
    try {
      const [slotItems, vehicleItems] = await Promise.all([
        getSlots(parkingId),
        getVehicles(parkingId),
      ]);
      setSlots(slotItems);
      setVehicles(vehicleItems);
    } catch {
      showToast(t("admin_vehicles_load_error"), "error");
    } finally {
      setLoading(false);
    }
  }, [parkingId, showToast, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePark = async (event) => {
    event.preventDefault();
    if (!isValidVehicleReg(vehicleNumber) || !ownerName.trim() || !slotNumber) {
      showToast(t("admin_invalid_vehicle"), "error");
      return;
    }
    setSubmitting(true);
    try {
      await parkVehicle({
        parkingId,
        vehicleNumber: normalizeVehicleReg(vehicleNumber),
        ownerName: ownerName.trim(),
        slotNumber,
      });
      setVehicleNumber("");
      setOwnerName("");
      setSlotNumber("");
      showToast(t("admin_vehicle_parked"), "success");
      await load();
    } catch (error) {
      showToast(
        error?.message === "SLOT_OCCUPIED"
          ? t("admin_slot_occupied")
          : t("admin_vehicle_park_error"),
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async (vehicle) => {
    setSubmitting(true);
    try {
      await releaseVehicle(vehicle.id);
      showToast(t("admin_vehicle_released"), "success");
      await load();
    } catch {
      showToast(t("admin_vehicle_release_error"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-title">{t("admin_vehicles_title")}</h1>
          <p className="admin-subtitle">
            {t("admin_vehicles_subtitle", { parkingId })}
          </p>
        </div>
      </div>

      <form className="admin-actions" onSubmit={handlePark}>
        <input
          className="admin-input"
          value={vehicleNumber}
          onChange={(event) => setVehicleNumber(event.target.value)}
          placeholder={t("admin_vehicle_number_placeholder")}
          aria-label={t("admin_vehicle_number")}
          required
        />
        <input
          className="admin-input"
          value={ownerName}
          onChange={(event) => setOwnerName(event.target.value)}
          placeholder={t("admin_owner_name_placeholder")}
          aria-label={t("admin_owner_name")}
          required
        />
        <select
          className="admin-select"
          value={slotNumber}
          onChange={(event) => setSlotNumber(event.target.value)}
          aria-label={t("admin_vacant_slot")}
          required
        >
          <option value="">{t("admin_vacant_slot")}</option>
          {slots
            .filter((slot) => slot.status === "vacant")
            .map((slot) => (
              <option key={slot.id} value={slot.slotNumber}>{slot.slotNumber}</option>
            ))}
        </select>
        <button className="admin-btn" type="submit" disabled={submitting}>
          {submitting ? t("admin_saving") : t("admin_park_vehicle")}
        </button>
      </form>

      {loading ? (
        <div className="admin-empty">{t("admin_vehicles_loading")}</div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t("admin_table_vehicle")}</th>
                <th>{t("admin_table_owner")}</th>
                <th>{t("admin_table_slot")}</th>
                <th>{t("admin_table_status")}</th>
                <th>{t("admin_table_action")}</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.length === 0 && (
                <tr><td colSpan={5} className="admin-empty">{t("admin_no_vehicles")}</td></tr>
              )}
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td data-label={t("admin_table_vehicle")} className="admin-table-primary">
                    {vehicle.vehicleNumber}
                  </td>
                  <td data-label={t("admin_table_owner")}>{vehicle.ownerName}</td>
                  <td data-label={t("admin_table_slot")}>{vehicle.selectedSlot}</td>
                  <td data-label={t("admin_table_status")}>
                    <span className={`status-pill ${vehicle.status === "parked" ? "status-pill--active" : "status-pill--inactive"}`}>
                      {vehicle.status === "parked"
                        ? t("admin_status_parked")
                        : t("admin_status_left")}
                    </span>
                  </td>
                  <td data-label={t("admin_table_action")}>
                    {vehicle.status === "parked" && (
                      <button
                        className="admin-btn admin-btn--danger"
                        onClick={() => handleRelease(vehicle)}
                        disabled={submitting}
                      >
                        {t("admin_vehicle_release")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

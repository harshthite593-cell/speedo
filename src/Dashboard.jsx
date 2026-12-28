import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useParams } from "react-router-dom";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./Firebase";
import { useAuth } from "./contexts/AuthContext";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { parkVehicle, prepareParkingLot, releaseVehicle } from "./services/parking";
import { isValidVehicleReg, normalizeVehicleReg } from "./utils/validation";
import { parkingDisplayName } from "./utils/parking";
import "./dashboard.css";

export default function Dashboard() {
  const { parkingId } = useParams();
  const location = useLocation();
  const { user, roles, getIdToken } = useAuth();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);

  const stateName = location.state?.name || "";
  const stateTotalSlots = Number(location.state?.totalSlots) || 0;

  const [lotName, setLotName] = useState(() => stateName || parkingDisplayName(parkingId));
  const [slots, setSlots] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [slotsLoaded, setSlotsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [setupToken, setSetupToken] = useState(0);
  const [setupState, setSetupState] = useState("idle");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [releasingId, setReleasingId] = useState(null);
  const preparedRef = useRef("");

  useEffect(() => {
    setLotName(stateName || parkingDisplayName(parkingId));
    setSlots([]);
    setVehicles([]);
    setSlotsLoaded(false);
    setSelectedSlot("");
    setSetupState("idle");
    setSetupToken(0);
    preparedRef.current = "";
  }, [parkingId, stateName]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    getDoc(doc(db, "users", user.uid))
      .then((snapshot) => {
        if (!active) return;
        const data = snapshot.exists() ? snapshot.data() : {};
        setOwnerName((current) => current || data.name || user.displayName || "");
        setVehicleNumber((current) => current || normalizeVehicleReg(data.vehicleRegNo || ""));
      })
      .catch(() => {
        if (!active) return;
        setOwnerName((current) => current || user.displayName || "");
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!parkingId) return undefined;
    const unsubscribe = onSnapshot(
      doc(db, "parkingLots", parkingId),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setLotName(data.name || t("dashboard_title"));
        }
        setLoading(false);
      },
      () => {
        showToast(t("dashboard_details_load_error"), "error");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [parkingId, showToast, t]);

  useEffect(() => {
    if (!parkingId) return undefined;
    const slotsQuery = query(
      collection(db, "slots"),
      where("parkingId", "==", parkingId)
    );
    const unsubscribe = onSnapshot(
      slotsQuery,
      (snapshot) => {
        setSlots(
          snapshot.docs
            .map((item) => {
              const data = item.data();
              const label = data.slotNumber || item.id;
              return {
                id: item.id,
                label,
                slotNumber: label,
                occupied: data.status === "occupied" || Boolean(data.occupied),
                currentVehicleId: data.currentVehicleId || "",
              };
            })
            .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }))
        );
        setSlotsLoaded(true);
      },
      () => {
        showToast(t("dashboard_slots_load_error"), "error");
        setSlotsLoaded(true);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [parkingId, showToast, t]);

  useEffect(() => {
    if (!parkingId) return undefined;
    const vehiclesQuery = query(
      collection(db, "vehicles"),
      where("parkingId", "==", parkingId)
    );
    const unsubscribe = onSnapshot(
      vehiclesQuery,
      (snapshot) => {
        setVehicles(
          snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
        );
      },
      () => {}
    );
    return () => unsubscribe();
  }, [parkingId]);

  useEffect(() => {
    if (!parkingId || loading || !slotsLoaded || slots.length > 0) return;
    const key = `${parkingId}:${setupToken}`;
    if (preparedRef.current === key) return;
    preparedRef.current = key;
    setSetupState("loading");
    prepareParkingLot(parkingId, {
      name: stateName || lotName,
      totalSlots: stateTotalSlots || 6,
      getIdToken,
    })
      .then(() => {
        setSetupState("idle");
      })
      .catch(() => {
        setSetupState("error");
        showToast(t("dashboard_setup_error"), "error");
      });
  }, [
    parkingId,
    loading,
    slotsLoaded,
    slots.length,
    setupToken,
    stateName,
    stateTotalSlots,
    lotName,
    getIdToken,
    showToast,
    t,
  ]);

  const freeSlots = useMemo(() => slots.filter((slot) => !slot.occupied), [slots]);

  const myVehicles = useMemo(
    () =>
      vehicles.filter(
        (vehicle) => vehicle.status === "parked" && user && vehicle.ownerUid === user.uid
      ),
    [vehicles, user]
  );

  const myVehicleIds = useMemo(
    () => new Set(myVehicles.map((vehicle) => vehicle.id)),
    [myVehicles]
  );

  useEffect(() => {
    if (!selectedSlot) return;
    if (!freeSlots.some((slot) => slot.slotNumber === selectedSlot)) {
      setSelectedSlot("");
    }
  }, [freeSlots, selectedSlot]);

  const stats = useMemo(() => {
    const total = slots.length;
    const occupied = slots.filter((slot) => slot.occupied).length;
    return { total, occupied, free: total - occupied };
  }, [slots]);

  const handlePark = async (event) => {
    event.preventDefault();
    const vehicle = normalizeVehicleReg(vehicleNumber);
    const owner = ownerName.trim();
    if (!isValidVehicleReg(vehicle) || !owner || owner.length > 120 || !selectedSlot) {
      showToast(t("dashboard_park_invalid"), "error");
      return;
    }
    if (!user) return;
    setSubmitting(true);
    try {
      await parkVehicle({
        parkingId,
        vehicleNumber: vehicle,
        ownerName: owner,
        slotNumber: selectedSlot,
        ownerUid: user.uid,
      });
      showToast(t("dashboard_park_success", { slot: selectedSlot }), "success");
      setSelectedSlot("");
    } catch (error) {
      if (error?.message === "SLOT_OCCUPIED") {
        showToast(t("dashboard_slot_taken"), "error");
        setSelectedSlot("");
      } else {
        showToast(t("dashboard_action_error"), "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async (vehicle) => {
    setReleasingId(vehicle.id);
    try {
      await releaseVehicle(vehicle.id);
      showToast(t("dashboard_release_success"), "success");
    } catch {
      showToast(t("dashboard_action_error"), "error");
    } finally {
      setReleasingId(null);
    }
  };

  const isParkingAdmin = roles.includes("parkingAdmin");
  const slotsBusy = loading || setupState === "loading";

  return (
    <div className="dashboard-page">
      <div className="dashboard-shell">
        <Link to="/parkingpage" className="dashboard-back-link">
          <i className="ri-arrow-left-line" aria-hidden="true" />
          {t("nav_parking")}
        </Link>

        <div className="dashboard-header">
          <div className="dashboard-header-copy">
            <p className="dashboard-eyebrow">{t("dashboard_eyebrow")}</p>
            <h1 className="dashboard-title">{lotName}</h1>
            <p className="dashboard-subtitle">{t("dashboard_subtitle")}</p>
          </div>
          {isParkingAdmin && (
            <div className="dashboard-admin-links">
              <NavLink
                to={`/parking-admin/${encodeURIComponent(parkingId)}/slots`}
                className="dashboard-admin-link"
              >
                {t("dashboard_manage_slots")}
              </NavLink>
              <NavLink
                to={`/parking-admin/${encodeURIComponent(parkingId)}/vehicles`}
                className="dashboard-admin-link"
              >
                {t("dashboard_manage_vehicles")}
              </NavLink>
            </div>
          )}
        </div>

        <div className="dashboard-stats-grid">
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_total_slots")}</p>
            <p className="dashboard-stat-value">{stats.total}</p>
          </div>
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_occupied")}</p>
            <p className="dashboard-stat-value dashboard-stat-value--occupied">{stats.occupied}</p>
          </div>
          <div className="dashboard-stat-card">
            <p className="dashboard-stat-label">{t("dashboard_available")}</p>
            <p className="dashboard-stat-value dashboard-stat-value--free">{stats.free}</p>
          </div>
        </div>

        <div className="dashboard-columns">
          <section className="dashboard-panel dashboard-park-panel" aria-labelledby="dashboard-park-title">
            <h2 className="dashboard-panel-title" id="dashboard-park-title">
              {t("dashboard_park_title")}
            </h2>
            <p className="dashboard-panel-text">{t("dashboard_park_subtitle")}</p>

            {slotsBusy ? (
              <p className="dashboard-panel-note">
                {loading ? t("dashboard_loading") : t("dashboard_setup_loading")}
              </p>
            ) : slots.length === 0 ? (
              <p className="dashboard-panel-note">{t("dashboard_empty")}</p>
            ) : freeSlots.length === 0 ? (
              <div className="dashboard-full-note">
                <p>{t("dashboard_no_free_slots")}</p>
                <p className="dashboard-panel-text">{t("dashboard_all_full")}</p>
                <Link to="/parkingpage" className="dashboard-secondary-link">
                  {t("nav_parking")}
                </Link>
              </div>
            ) : (
              <form className="dashboard-park-form" onSubmit={handlePark}>
                <label className="dashboard-field" htmlFor="dashboard-vehicle-number">
                  <span className="dashboard-field-label">{t("dashboard_vehicle_number")}</span>
                  <input
                    id="dashboard-vehicle-number"
                    className="dashboard-input"
                    type="text"
                    value={vehicleNumber}
                    onChange={(event) => setVehicleNumber(event.target.value)}
                    placeholder={t("dashboard_vehicle_number_placeholder")}
                    autoComplete="off"
                    maxLength={24}
                    required
                  />
                </label>
                <label className="dashboard-field" htmlFor="dashboard-owner-name">
                  <span className="dashboard-field-label">{t("dashboard_owner_name")}</span>
                  <input
                    id="dashboard-owner-name"
                    className="dashboard-input"
                    type="text"
                    value={ownerName}
                    onChange={(event) => setOwnerName(event.target.value)}
                    placeholder={t("dashboard_owner_name_placeholder")}
                    autoComplete="name"
                    maxLength={120}
                    required
                  />
                </label>
                <label className="dashboard-field" htmlFor="dashboard-slot-select">
                  <span className="dashboard-field-label">{t("dashboard_slot_label")}</span>
                  <select
                    id="dashboard-slot-select"
                    className="dashboard-input dashboard-select"
                    value={selectedSlot}
                    onChange={(event) => setSelectedSlot(event.target.value)}
                    disabled={freeSlots.length === 0}
                    required
                  >
                    <option value="">{t("dashboard_select_slot")}</option>
                    {freeSlots.map((slot) => (
                      <option key={slot.id} value={slot.slotNumber}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="dashboard-submit-btn"
                  disabled={submitting || freeSlots.length === 0}
                >
                  <i className="ri-parking-box-line" aria-hidden="true" />
                  {submitting ? t("dashboard_parking_busy") : t("dashboard_park_button")}
                </button>
              </form>
            )}
          </section>

          {myVehicles.length > 0 && (
            <section className="dashboard-panel dashboard-vehicle-card" aria-labelledby="dashboard-vehicle-title">
              <h2 className="dashboard-panel-title" id="dashboard-vehicle-title">
                {t("dashboard_your_vehicle_title")}
              </h2>
              <ul className="dashboard-vehicle-list">
                {myVehicles.map((vehicle) => (
                  <li key={vehicle.id} className="dashboard-vehicle-item">
                    <p className="dashboard-vehicle-text">
                      <i className="ri-car-line" aria-hidden="true" />
                      <span>
                        {t("dashboard_parked_in", {
                          vehicle: vehicle.vehicleNumber,
                          slot: vehicle.selectedSlot,
                        })}
                      </span>
                    </p>
                    <p className="dashboard-vehicle-owner">{vehicle.ownerName}</p>
                    <button
                      type="button"
                      className="dashboard-release-btn"
                      onClick={() => handleRelease(vehicle)}
                      disabled={releasingId === vehicle.id}
                    >
                      {releasingId === vehicle.id
                        ? t("dashboard_releasing")
                        : t("dashboard_release_button")}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <h2 className="dashboard-slots-title">{t("dashboard_slots_title")}</h2>
        {slotsBusy ? (
          <p className="dashboard-empty">
            {loading ? t("dashboard_loading") : t("dashboard_setup_loading")}
          </p>
        ) : slots.length === 0 ? (
          <div className="dashboard-empty dashboard-empty--setup">
            <p>{t("dashboard_empty")}</p>
            {setupState === "error" && (
              <button
                type="button"
                className="dashboard-secondary-btn"
                onClick={() => setSetupToken((value) => value + 1)}
              >
                {t("parking_retry")}
              </button>
            )}
          </div>
        ) : (
          <div className="dashboard-slots-grid">
            {slots.map((slot) => {
              const mine = slot.occupied && myVehicleIds.has(slot.currentVehicleId);
              return (
                <div
                  key={slot.id}
                  className={`dashboard-slot ${
                    slot.occupied ? "dashboard-slot--occupied" : "dashboard-slot--free"
                  }${mine ? " dashboard-slot--mine" : ""}`}
                >
                  <span className="dashboard-slot-id">{slot.label}</span>
                  <span className="dashboard-slot-status">
                    {slot.occupied ? t("dashboard_status_occupied") : t("dashboard_status_free")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// src/pages/PassengerPage.jsx
import { useEffect, useState } from "react";
import { auth, db } from "./Firebase";
import { useToast } from "./ToastContext";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  onSnapshot,
  doc,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import "./passenger.css";

const PLACES = [
  "Solapur Railway Station",
  "Central Bus Stand Shivaji Chowk",
  "Solapur Near Bus Stand",
  "Saat Rasta",
  "Rajendra Chowk",
  "Park Chowk",
  "Lucky Chowk",
  "Ashok Chowk",
  "Kontam Chowk",
  "Shivaji Chowk",
  "Chatrapati Sambhaji Chowk",
  "Saraf Katta Market",
  "Market Yard Chowk",
  "Jule Solapur Road",
  "Navipeth",
  "Bhande Gully",
  "Siddheshwar Temple and Lake",
  "Bhuikot Fort",
  "Rukmini Temple",
  "Dharmaveer Sambhaji Lake Garden",
  "Mahatma Gandhi Zoo",
  "Indira Gandhi Stadium",
  "Walchand Institute of Technology",
  "N B Navale Sinhgad College of Engineering",
  "Nagesh Karajagi Orchid College of Engineering and Technology",
  "Dr V M Government Medical College",
  "Ashwini Rural Medical College",
  "Government Polytechnic Solapur",
  "Rukmai Institute of Technology",
  "DGB Dayanand College of Arts and Science",
  "Sangameshwar College",
  "Rajashri Shahu Law College",
  "Punyashlok Ahilyadevi Holkar Solapur University",
  "AG Patil Institute of Technology",
  "Industrial Training Institute Solapur",
  "Gandhi Natha Rangaji Homoeopathic College",
  "Hotgi Road",
  "Vijapur Road",
  "Gandhi Nagar Kambar Talav",
];

function PassengerPage() {
  const [startArea, setStartArea] = useState("");
  const [endArea, setEndArea] = useState("");
  const [desiredTime, setDesiredTime] = useState("");
  const [routes, setRoutes] = useState([]);
  const { showToast } = useToast();

  const [requestStatus, setRequestStatus] = useState({
    state: "none",
    riderName: "",
    riderPhone: "",
    vehicleRegNo: "",
    riderId: "",
    charge: 0,
  });

  const [vehicleConfirmed, setVehicleConfirmed] = useState(false);

  const [rideStarted, setRideStarted] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(5);

  const handleSearch = async () => {
    if (!startArea || !endArea || !desiredTime) {
      showToast("Please fill pickup, drop, and time.", "error");
      return;
    }

    try {
      const q = query(
        collection(db, "routes"),
        where("startArea", "==", startArea),
        where("endArea", "==", endArea)
      );

      const snap = await getDocs(q);
      const rawRoutes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const routesWithRating = await Promise.all(
        rawRoutes.map(async (route) => {
          try {
            const riderRef = doc(db, "users", route.riderId);
            const riderSnap = await getDoc(riderRef);
            const riderData = riderSnap.exists() ? riderSnap.data() : {};
            return {
              ...route,
              riderRatingAvg: riderData.ratingAvg || 0,
              vehicleRegNo:
                route.vehicleRegNo || riderData.vehicleRegNo || "",
            };
          } catch {
            return {
              ...route,
              riderRatingAvg: 0,
              vehicleRegNo: route.vehicleRegNo || "",
            };
          }
        })
      );

      setRoutes(routesWithRating);
      if (routesWithRating.length === 0) {
        showToast("No routes found for this selection.", "info");
      }
    } catch {
      showToast("Error searching routes. Please try again.", "error");
    }
  };

  const handleRequest = async (route) => {
    const user = auth.currentUser;
    if (!user) {
      showToast("Please login to request a seat.", "error");
      return;
    }

    try {
      await addDoc(collection(db, "rideRequests"), {
        routeId: route.id,
        riderId: route.riderId,
        passengerId: user.uid,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      showToast("Request sent to rider.", "success");
      setRequestStatus((s) => ({ ...s, state: "pending" }));
      setVehicleConfirmed(false);
      setRideStarted(false);
      setShowRating(false);
    } catch {
      showToast("Error sending request. Please try again.", "error");
    }
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "rideRequests"),
      where("passengerId", "==", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const accepted = list.find((r) => r.status === "accepted");
      const pendingExists = list.some((r) => r.status === "pending");

      if (accepted) {
        setRequestStatus({
          state: "accepted",
          riderName: accepted.riderName || "",
          riderPhone: accepted.riderPhone || "",
          vehicleRegNo: accepted.vehicleRegNo || "",
          riderId: accepted.riderId || "",
          charge: Number(accepted.charge || 0),
        });
      } else if (pendingExists) {
        setRequestStatus((s) => ({
          ...s,
          state: "pending",
        }));
      } else {
        setRequestStatus({
          state: "none",
          riderName: "",
          riderPhone: "",
          vehicleRegNo: "",
          riderId: "",
          charge: 0,
        });
        setVehicleConfirmed(false);
        setRideStarted(false);
        setShowRating(false);
      }
    });

    return () => unsub();
  }, []);

  const handleConfirmVehicle = (checked) => {
    setVehicleConfirmed(checked);
    if (!checked) {
      setRideStarted(false);
      setShowRating(false);
    }
  };

  const handleStartRide = () => {
    if (!vehicleConfirmed) {
      showToast("Please confirm the vehicle number first.", "error");
      return;
    }
    setRideStarted(true);
    showToast("Ride started.", "success");
  };

  const handleEndRide = () => {
    if (!vehicleConfirmed) {
      showToast("Please confirm the vehicle number first.", "error");
      return;
    }
    if (!rideStarted) {
      showToast("Please start the ride first.", "error");
      return;
    }
    setShowRating(true);
  };

  const handleEmergency = () => {
    window.location.href = "tel:100";
  };

  const handleSubmitRating = async () => {
    if (!requestStatus.riderId) {
      showToast("Rider info missing.", "error");
      return;
    }
    if (!rating || rating < 1 || rating > 5) {
      showToast("Please select a rating between 1 and 5.", "error");
      return;
    }

    try {
      const riderRef = doc(db, "users", requestStatus.riderId);
      const riderSnap = await getDoc(riderRef);
      const riderData = riderSnap.exists() ? riderSnap.data() : {};

      const prevAvg = Number(riderData.ratingAvg || 0);
      const prevCount = Number(riderData.ratingCount || 0);
      const newCount = prevCount + 1;
      const newAvg =
        (prevAvg * prevCount + Number(rating)) / (newCount || 1);

      await updateDoc(riderRef, {
        ratingAvg: newAvg,
        ratingCount: newCount,
        lastRatedAt: new Date(),
      });

      showToast("Thank you for rating your rider.", "success");
      setShowRating(false);
      setRideStarted(false);
    } catch {
      showToast("Error saving rating. Please try again.", "error");
    }
  };

  return (
    <div className="passenger-page">
      {/* Top panel: title, status, search form */}
      <section className="passenger-top">
        <div className="passenger-header">
          <h1 className="passenger-title">Find a ride in Solapur</h1>
          <p className="passenger-subtitle">
            Select your route, see trusted local riders, and request a safe bike
            ride.
          </p>
        </div>

        {requestStatus.state === "accepted" && (
          <div className="status-banner status-banner--accepted">
            <p className="status-main">
              Your ride has been <strong>accepted</strong> by :{" "}
              <span className="status-name">
                {requestStatus.riderName || "Rider"}
              </span>
              <div className="contact">
                Contact : {requestStatus.riderPhone || "no phone"}
              </div>
            </p>
            <p className="status-sub" id="no">
              Vehicle registration number:{" "}
              <strong>{requestStatus.vehicleRegNo || "not provided"}</strong>
            </p>
            {requestStatus.charge > 0 && (
              <p className="status-sub">
                Charge for this ride:{" "}
                <strong>₹{requestStatus.charge.toFixed(0)}</strong>
              </p>
            )}

            <label className="status-checkbox">
              <input
                type="checkbox"
                checked={vehicleConfirmed}
                onChange={(e) => handleConfirmVehicle(e.target.checked)}
              />
              <span className="checkbox">
                I confirm this vehicle registration matches the actual vehicle
                that arrived for pickup.
              </span>
            </label>

            {vehicleConfirmed && (
              <div className="status-actions">
                <button
                  onClick={handleStartRide}
                  disabled={rideStarted}
                  className="btn-secondary"
                >
                  {rideStarted ? "Ride in progress" : "Start ride"}
                </button>
                <button
                  onClick={handleEndRide}
                  disabled={!rideStarted}
                  className="btn-secondary"
                >
                  End ride
                </button>
                <button
                  onClick={handleEmergency}
                  className="btn-danger"
                >
                  Emergency (Call 100)
                </button>
              </div>
            )}
          </div>
        )}

        {requestStatus.state === "pending" && (
          <div className="status-banner status-banner--pending">
            Your ride request has been sent to nearby riders. You will see an
            update here when someone accepts.
          </div>
        )}

        <div className="passenger-form-card">
          <h2 className="passenger-form-title" id="search">
            Search routes <i className="ri-search-line"></i>
          </h2>
          <p className="passenger-form-help">
            Pick a popular landmark as your pickup and drop to find the closest
            matching rides.
          </p>

          <div className="passenger-form-grid">
            <div className="field">
              <label className="field-label">
                Pickup<i className="ri-map-pin-fill"></i>
              </label>
              <select
                value={startArea}
                onChange={(e) => setStartArea(e.target.value)}
                className="field-input"
              >
                <option value="">
                  Pickup<i className="ri-map-pin-fill"></i>
                </option>
                {PLACES.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">
                Drop<i className="ri-map-pin-fill"></i>
              </label>
              <select
                value={endArea}
                onChange={(e) => setEndArea(e.target.value)}
                className="field-input"
              >
                <option value="">
                  Drop point<i className="ri-map-pin-fill"></i>
                </option>
                {PLACES.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">Preferred time</label>
              <input
                type="datetime-local"
                value={desiredTime}
                onChange={(e) => setDesiredTime(e.target.value)}
                className="field-input"
              />
            </div>

            <div className="field field-button">
              <button
                className="btn-primary"
                id="button2"
                onClick={handleSearch}
              >
                Search routes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Available routes list */}
      <section className="routes-section">
        <div className="routes-header">
          <h2 className="routes-title">Available routes</h2>
          <p className="routes-subtitle">
            Browse riders going along your route and request a seat with one
            tap.
          </p>
        </div>

        {routes.length === 0 && (
          <p className="routes-empty">
            No routes found yet. Try changing your pickup, drop, or preferred
            time.
          </p>
        )}

        <div className="routes-list">
          {routes.map((route) => (
            <div key={route.id} className="route-card">
              <div className="route-main">
                <p className="route-path">
                  <span className="route-point route-point--from">
                    {route.startArea}
                  </span>
                  <span className="route-arrow">→</span>
                  <span className="route-point route-point--to">
                    {route.endArea}
                  </span>
                </p>
                <p className="route-rider">
                  Rider: <strong>{route.riderName || route.riderId}</strong>
                </p>
              </div>

              <div className="route-meta">
                <p className="route-meta-item">
                  Vehicle:{" "}
                  <strong>{route.vehicleRegNo || "not provided"}</strong>
                </p>
                <p className="route-meta-item">
                  Rating:{" "}
                  {route.riderRatingAvg
                    ? `${route.riderRatingAvg.toFixed(1)} ★`
                    : "No rating yet"}
                </p>
                <p className="route-meta-item">
                  Seats: <strong>{route.seatsAvailable}</strong>
                </p>
                <p className="route-meta-item">
                  Charge:{" "}
                  {route.charge
                    ? `₹${Number(route.charge).toFixed(0)}`
                    : "Not set"}
                </p>
              </div>

              <div className="route-actions">
                <button
                  className="btn-primary btn-primary--sm"
                  onClick={() => handleRequest(route)}
                >
                  Request seat
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rating modal – only rating, no price/ km */}
      {showRating && (
        <div className="rating-backdrop">
          <div className="rating-modal">
            <h3 className="rating-title">Rate your rider</h3>
            <p className="rating-rider">
              Rider: <strong>{requestStatus.riderName}</strong>
            </p>

            <label className="rating-field">
              <span>Rating (1–5)</span>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="rating-select"
              >
                <option value={1}>1 ★</option>
                <option value={2}>2 ★★</option>
                <option value={3}>3 ★★★</option>
                <option value={4}>4 ★★★★</option>
                <option value={5}>5 ★★★★★</option>
              </select>
            </label>

            <div className="rating-actions">
              <button
                className="btn-primary btn-primary--sm"
                onClick={handleSubmitRating}
              >
                Submit rating
              </button>
              <button
                className="btn-secondary btn-secondary--ghost"
                onClick={() => setShowRating(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PassengerPage;

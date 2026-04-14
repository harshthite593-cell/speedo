// src/pages/ParkingOptionsPage.jsx
import { useLocation, useParams, useNavigate } from "react-router-dom";
import "./parking-options.css";

function ParkingOptionsPage() {
  const { hotspot } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const hotspotName =
    state?.hotspotName || decodeURIComponent(hotspot || "");

  const handleParkVehicle = () => {
    navigate("/parking/parking-admin/vehicles", {
      state: { parkingContextId: hotspotName, title: hotspotName },
    });
  };

  const handleCreateParking = () => {
    navigate("/parking/parking-admin/slots", {
      state: { parkingContextId: hotspotName, title: hotspotName },
    });
  };

  return (
    <div className="parking-options-shell animate-fade-in">
      <h1 className="parking-options-title">
        {hotspotName || "Selected hotspot"}
      </h1>
      <p className="parking-options-subtitle">
        What would you like to do at this location?
      </p>

      <div className="parking-options-grid">
        <button
          className="parking-option-card primary"
          onClick={handleParkVehicle}
        >
          <div className="parking-option-icon">🚗</div>
          <h2>Park a Vehicle</h2>
          <p>Find and book a real-time parking slot at this hotspot.</p>
        </button>

        <button
          className="parking-option-card"
          onClick={handleCreateParking}
        >
          <div className="parking-option-icon">🅿️</div>
          <h2>Create Parking</h2>
          <p>Set up or manage parking slots for this hotspot as an admin.</p>
        </button>
      </div>
    </div>
  );
}

export default ParkingOptionsPage;

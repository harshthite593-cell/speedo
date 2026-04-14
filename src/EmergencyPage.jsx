// src/pages/EmergencyPage.jsx
import { useState } from "react";
import { rtdb, ref, set } from "./Firebase";
import "./emergency.css";

function EmergencyPage() {
  const [active, setActive] = useState(false);

  const toggleEmergency = () => {
    const newState = !active;
    setActive(newState);
    set(ref(rtdb, "buzzer"), newState ? "ON" : "OFF");
  };

  return (
    <div className="em-body">
      <div className="em-panel">
        <div className="em-title">
          <div className="em-logo">🏍</div>
          <h1>SPEEDO</h1>
        </div>

        <div
          className={`em-status-box${active ? " em-status-active" : ""}`}
        >
          {active ? "🚨 Emergency Alert Activated" : "Emergency System Standby"}
        </div>

        <label className="em-switch">
          <input
            type="checkbox"
            checked={active}
            onChange={toggleEmergency}
          />
          <span className="em-slider" />
        </label>

        <div className="em-label">Emergency Control</div>
        <div className="em-footer">Vehicle Emergency Monitoring System</div>
      </div>
    </div>
  );
}

export default EmergencyPage;

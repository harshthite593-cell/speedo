// src/Alerts.jsx
import React from "react";

const mockAlerts = [
  {
    id: 1,
    type: "Overstay",
    message: "Vehicle MH12 AB 1234 exceeded reserved time by 30 minutes",
    location: "City Center Parking",
    severity: "High",
    time: "2026-03-07 10:15",
  },
  {
    id: 2,
    type: "Slot misuse",
    message: "Two-wheel slot occupied by four-wheeler MH14 CD 5678",
    location: "Station Parking",
    severity: "Medium",
    time: "2026-03-07 09:40",
  },
  {
    id: 3,
    type: "Sensor offline",
    message: "Slot S-21 sensor not responding",
    location: "Mall Basement",
    severity: "Low",
    time: "2026-03-07 09:05",
  },
];

const badgeColor = (severity) => {
  switch (severity) {
    case "High":
      return "#b91c1c";
    case "Medium":
      return "#b45309";
    case "Low":
    default:
      return "#15803d";
  }
};

const Alerts = () => {
  return (
    <div style={{ padding: "16px" }}>
      <h2 style={{ marginBottom: 16 }}>Parking Alerts</h2>

      <div
        style={{
          overflowX: "auto",
          borderRadius: 8,
          border: "1px solid #e5e7eb",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 14,
          }}
        >
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>ID</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Type</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>
                Message
              </th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>
                Location
              </th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>
                Severity
              </th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Time</th>
            </tr>
          </thead>
          <tbody>
            {mockAlerts.map((alert) => (
              <tr
                key={alert.id}
                style={{ borderTop: "1px solid #e5e7eb" }}
              >
                <td style={{ padding: "8px 12px" }}>{alert.id}</td>
                <td style={{ padding: "8px 12px" }}>{alert.type}</td>
                <td style={{ padding: "8px 12px" }}>{alert.message}</td>
                <td style={{ padding: "8px 12px" }}>{alert.location}</td>
                <td style={{ padding: "8px 12px" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: 9999,
                      fontSize: 12,
                      color: "white",
                      background: badgeColor(alert.severity),
                    }}
                  >
                    {alert.severity}
                  </span>
                </td>
                <td style={{ padding: "8px 12px" }}>{alert.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Alerts;

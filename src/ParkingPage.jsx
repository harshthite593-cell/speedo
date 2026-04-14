// src/pages/ParkingPage.jsx
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "./parking.css";

const DEFAULT_CENTER = [17.6599, 75.9064];

const parkingIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Fixed list of Solapur hotspots (names only)
const HOTSPOTS = [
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
  "Abhijit Kadam Institute of Management and Social Sciences, Solapur",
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

function ParkingPage() {
  const [parkingSpots, setParkingSpots] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [selectedHotspotName, setSelectedHotspotName] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    fetchParking();
  }, []);

  const fetchParking = async () => {
    try {
      setLoading(true);
      setError(null);

      const query = `
        [out:json][timeout:25];
        node["amenity"="parking"]
        (around:3000, ${DEFAULT_CENTER[0]}, ${DEFAULT_CENTER[1]});
        out body;
      `;

      const body = `data=${encodeURIComponent(query)}`;

      const endpoints = [
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass-api.de/api/interpreter",
      ];

      let data = null;
      let lastError = null;

      for (const url of endpoints) {
        try {
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body,
          });

          if (!response.ok) {
            throw new Error(`Overpass server error: ${response.status}`);
          }

          const text = await response.text();
          try {
            data = JSON.parse(text);
            break;
          } catch (e) {
            console.error("Overpass non‑JSON response from", url, text);
            throw new Error("Invalid JSON from Overpass");
          }
        } catch (e) {
          console.error("Overpass error on", url, e);
          lastError = e;
        }
      }

      if (!data || !data.elements) {
        throw new Error(
          lastError?.message || "Invalid API response from Overpass"
        );
      }

      const categorized = data.elements
        .map((spot) => {
          const tags = spot.tags || {};
          const name = (tags.name || "").toLowerCase();
          const operator = (tags.operator || "").toLowerCase();

          if (name.includes("hospital") || operator.includes("hospital")) {
            return null;
          }

          let type = "public";

          if (tags.access === "private") {
            type = "private";
          } else if (tags.parking === "surface") {
            type = "open";
          } else if (name.includes("mall")) {
            type = "mall";
          }

          return { ...spot, type };
        })
        .filter((spot) => spot !== null);

      setParkingSpots(categorized);
    } catch (err) {
      console.error("Parking fetch error (final):", err);
      setError("Unable to load parking data. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  const filteredSpots =
    filter === "all"
      ? parkingSpots
      : parkingSpots.filter((spot) => spot.type === filter);

  const handleSpotClick = (spot) => {
    navigate(`/dashboard/${spot.id}`, {
      state: {
        id: spot.id,
        name: spot.tags?.name || "Parking Area",
        type: spot.type,
        lat: spot.lat,
        lon: spot.lon,
      },
    });
  };

  // When user selects hotspot name + clicks Search Parking
  const handleSearchParking = () => {
    if (!selectedHotspotName) return;

    const encoded = encodeURIComponent(selectedHotspotName);
    navigate(`/parking-options/${encoded}`);
  };

  return (
    <div className="parking-page-shell">
      {/* Dropdown + Search button */}
      <div className="parking-hotspot-toolbar">
        <select
          className="parking-hotspot-select"
          value={selectedHotspotName}
          onChange={(e) => setSelectedHotspotName(e.target.value)}
        >
          <option value="">Select a hotspot in Solapur</option>
          {HOTSPOTS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <button
          className="parking-hotspot-search-btn"
          onClick={handleSearchParking}
          disabled={!selectedHotspotName}
        >
          Search Parking
        </button>
      </div>

      <div className="parking-toolbar">
        <button onClick={() => setFilter("all")}>All</button>
        <button onClick={() => setFilter("public")}>Public</button>
        <button onClick={() => setFilter("private")}>Private</button>
        <button onClick={() => setFilter("mall")}>Mall</button>
        <button onClick={() => setFilter("open")}>Open</button>
      </div>

      {loading && <p className="parking-status-text">Loading...</p>}
      {error && (
        <p className="parking-status-text parking-status-error">
          {error}
        </p>
      )}

      <div className="parking-map-frame">
        <div className="parking-map-glow" />
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={14}
          className="parking-map-inner"
        >
          <TileLayer
            attribution="© OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {filteredSpots.map((spot) => (
            <Marker
              key={spot.id}
              position={[spot.lat, spot.lon]}
              icon={parkingIcon}
              eventHandlers={{
                click: () => handleSpotClick(spot),
              }}
            >
              <Popup>
                <strong>{spot.tags?.name || "Parking Area"}</strong>
                <br />
                Type: {spot.type}
                <br />
                <button
                  className="parking-popup-button"
                  onClick={() => handleSpotClick(spot)}
                >
                  Open Dashboard
                </button>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default ParkingPage;

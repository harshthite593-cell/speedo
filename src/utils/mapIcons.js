import L from "leaflet";

export const parkingIcon = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--parking",
  html: '<span aria-hidden="true">P</span>',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
});

export const trafficIcon = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--traffic",
  html: '<span aria-hidden="true">!</span>',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
});

export const crowdIcon = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--crowd",
  html: '<span aria-hidden="true">C</span>',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
});

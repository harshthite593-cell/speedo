import L from "leaflet";

export const parkingIcon = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--parking",
  html: '<span aria-hidden="true">P</span>',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -28],
});

export const parkingIconSelected = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--parking is-selected",
  html: '<span aria-hidden="true">P</span>',
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -34],
});

export const userIcon = L.divIcon({
  className: "speedo-map-marker speedo-map-marker--user",
  html: '<span aria-hidden="true"><i class="ri-navigation-fill"></i></span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -16],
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

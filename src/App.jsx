// src/App.jsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./LanguageContext";
import { ThemeProvider } from "./ThemeContext"; // you create this

import Nav from "./Nav";
import Home from "./Home";
import RiderPage from "./RiderPage";
import PassengerPage from "./PassengerPage";
// import TrafficPolicePage from "./pages/TrafficPolicePage"; // later
import "leaflet/dist/leaflet.css";  // <-- ADD THIS

function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <Nav/>
         
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;

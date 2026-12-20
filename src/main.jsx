import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import "remixicon/fonts/remixicon.css";
import "./index.css";
import "./App.css";
import App from "./App";
import "./ui-enhancements.css";
import "./commuterBackground.css";
import { ToastProvider } from "./ToastContext";
import { LanguageProvider } from "./LanguageContext";
import { ThemeProvider } from "./ThemeContext";
import AuthProvider from "./contexts/AuthProvider";
import { BookingCelebrationProvider } from "./contexts/BookingCelebrationContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <LanguageProvider>
          <ThemeProvider>
            <AuthProvider>
              <BookingCelebrationProvider>
                <App />
              </BookingCelebrationProvider>
            </AuthProvider>
          </ThemeProvider>
        </LanguageProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Offline fallback only. Live ride data and API responses are never cached.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

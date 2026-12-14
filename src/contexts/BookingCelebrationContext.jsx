import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLanguage } from "../LanguageContext";
import { useToast } from "../ToastContext";
import { createT } from "../i18n";
import "../bookingCelebration.css";

const BookingCelebrationContext = createContext(null);

function BookingCelebration({ celebration, onDone, t }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 3200);
    return () => clearTimeout(timer);
  }, [celebration.id, onDone]);

  return (
    <div className="booking-celebration" role="status" aria-live="assertive">
      <div className="booking-celebration__card">
        <div className="booking-celebration__confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, index) => (
            <span key={index} style={{ "--i": index }} />
          ))}
        </div>
        <div className="booking-celebration__check" aria-hidden="true">
          <i className="ri-check-line" />
        </div>
        <h2 className="booking-celebration__title">
          {t("booking_overlay_title")}
        </h2>
        <p className="booking-celebration__text">
          {t("booking_overlay_text", {
            from: celebration.from || t("voice_ride_unknown_place"),
            to: celebration.to || t("voice_ride_unknown_place"),
          })}
        </p>
        {celebration.price > 0 && (
          <p className="booking-celebration__price">₹{celebration.price.toFixed(0)}</p>
        )}
      </div>
    </div>
  );
}

export function BookingCelebrationProvider({ children }) {
  const { language } = useLanguage();
  const { showToast } = useToast();
  const t = createT(language);
  const [celebration, setCelebration] = useState(null);
  const tRef = useRef(t);
  const showToastRef = useRef(showToast);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const requestNotificationPermission = useCallback(() => {
    if (typeof window === "undefined" || typeof window.Notification === "undefined") {
      return;
    }
    if (
      window.Notification.permission === "default" &&
      typeof window.Notification.requestPermission === "function"
    ) {
      const result = window.Notification.requestPermission();
      if (result && typeof result.catch === "function") result.catch(() => {});
    }
  }, []);

  const celebrateBooking = useCallback((details = {}) => {
    const from = details.startArea || details.from || "";
    const to = details.endArea || details.to || "";
    const price = Math.max(0, Number(details.charge || 0));
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const currentT = tRef.current;

    setCelebration({ id, from, to, price });
    showToastRef.current(currentT("booking_toast"), "success", 4000);

    if (
      typeof window !== "undefined" &&
      typeof window.Notification !== "undefined" &&
      window.Notification.permission === "granted"
    ) {
      try {
        new window.Notification(currentT("booking_notification_title"), {
          body: currentT("booking_notification_body", {
            from: from || currentT("voice_ride_unknown_place"),
            to: to || currentT("voice_ride_unknown_place"),
          }),
          icon: "/speedo.svg",
          tag: "speedo-ride-booked",
        });
      } catch {
        // Browser notifications are optional; the in-app toast still fires.
      }
    }
  }, []);

  const clearCelebration = useCallback(() => setCelebration(null), []);

  const value = useMemo(
    () => ({ celebrateBooking, requestNotificationPermission }),
    [celebrateBooking, requestNotificationPermission]
  );

  return (
    <BookingCelebrationContext.Provider value={value}>
      {children}
      {celebration && (
        <BookingCelebration
          celebration={celebration}
          onDone={clearCelebration}
          t={t}
        />
      )}
    </BookingCelebrationContext.Provider>
  );
}

export function useBookingCelebration() {
  return useContext(BookingCelebrationContext);
}

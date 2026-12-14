import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { useBookingCelebration } from "../contexts/BookingCelebrationContext";
import { createT } from "../i18n";
import {
  chooseVoiceDesiredTime,
  createRideRequest,
  searchVoiceRoutes,
} from "../services/rides";
import {
  canonicalVoicePlace,
  extractRideLocations,
  formatRidePrice,
  isAffirmativeCommand,
  isNegativeCommand,
  pickCheapestRoute,
} from "../utils/voiceRide";
import "../voiceRide.css";

const RECOGNITION_LANGS = {
  en: "en-IN",
  mr: "mr-IN",
  hi: "hi-IN",
};

export default function VoiceRideAssistant() {
  const { language } = useLanguage();
  const { user, getIdToken } = useAuth();
  const booking = useBookingCelebration() || {};
  const { celebrateBooking, requestNotificationPermission } = booking;
  const t = createT(language);

  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState(() => [
    { from: "bot", text: t("voice_ride_greeting"), kind: "default" },
  ]);
  const [textInput, setTextInput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [stage, setStage] = useState("idle");
  const [offer, setOffer] = useState(null);
  const [busy, setBusy] = useState(false);

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const greetedRef = useRef(false);
  const stageRef = useRef(stage);
  const offerRef = useRef(offer);
  const userRef = useRef(user);
  const getIdTokenRef = useRef(getIdToken);
  const tRef = useRef(t);
  const celebrateRef = useRef(celebrateBooking);
  const busyRef = useRef(busy);

  const supported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const speechSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    offerRef.current = offer;
  }, [offer]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    getIdTokenRef.current = getIdToken;
  }, [getIdToken]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    celebrateRef.current = celebrateBooking;
  }, [celebrateBooking]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    },
    []
  );

  const updateStage = useCallback((next) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  const updateOffer = useCallback((next) => {
    offerRef.current = next;
    setOffer(next);
  }, []);

  const addMessage = useCallback((from, text, kind = "default") => {
    setMessages((current) => [...current, { from, text, kind }]);
  }, []);

  const speak = useCallback(
    (text) => {
      if (!text || !speechSupported) return;
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = RECOGNITION_LANGS[language] || "en-IN";
      utterance.rate = 0.96;
      utterance.pitch = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [language, speechSupported]
  );

  const botSay = useCallback(
    (text, kind = "default") => {
      addMessage("bot", text, kind);
      speak(text);
    },
    [addMessage, speak]
  );

  const searchRide = useCallback(
    async (startArea, endArea) => {
      const currentT = tRef.current;
      if (!startArea || !endArea) {
        botSay(currentT("voice_ride_no_locations"));
        updateStage("idle");
        updateOffer(null);
        return;
      }

      setBusy(true);
      busyRef.current = true;
      try {
        const routes = await searchVoiceRoutes({ startArea, endArea });
        const bestRoute = pickCheapestRoute(routes);
        if (!bestRoute) {
          botSay(currentT("voice_ride_no_routes"));
          updateStage("idle");
          updateOffer(null);
          return;
        }

        const desiredTime = chooseVoiceDesiredTime(bestRoute);
        updateOffer({
          route: bestRoute,
          desiredTime,
          startArea,
          endArea,
        });
        updateStage("awaiting_confirmation");

        const price =
          Number(bestRoute.charge || 0) > 0
            ? formatRidePrice(bestRoute.charge)
            : currentT("voice_ride_price_unknown");
        const priceMessage = currentT("voice_ride_price", {
          price,
          from: startArea,
          to: endArea,
          rider: bestRoute.riderName || currentT("common_rider"),
        });
        botSay(`${priceMessage} ${currentT("voice_ride_confirm_prompt")}`);
      } catch {
        botSay(currentT("voice_ride_search_error"));
        updateStage("idle");
        updateOffer(null);
      } finally {
        setBusy(false);
        busyRef.current = false;
      }
    },
    [botSay, updateOffer, updateStage]
  );

  const bookRide = useCallback(async () => {
    const currentT = tRef.current;
    const currentOffer = offerRef.current;
    const currentUser = userRef.current;

    if (!currentOffer?.route) {
      botSay(currentT("voice_ride_repeat"));
      updateStage("idle");
      return;
    }
    if (!currentUser) {
      botSay(currentT("voice_ride_login_required"));
      updateStage("idle");
      updateOffer(null);
      return;
    }

    setBusy(true);
    busyRef.current = true;
    try {
      await createRideRequest({
        route: currentOffer.route,
        passengerId: currentUser.uid,
        desiredTime: currentOffer.desiredTime,
      });
      celebrateRef.current?.({
        startArea: currentOffer.route.startArea,
        endArea: currentOffer.route.endArea,
        charge: currentOffer.route.charge,
      });
      botSay(currentT("voice_ride_booked"), "success");
      updateStage("idle");
      updateOffer(null);
    } catch (error) {
      botSay(
        error?.message === "REQUEST_EXISTS"
          ? currentT("voice_ride_request_exists")
          : currentT("voice_ride_booking_error")
      );
      updateStage("idle");
      updateOffer(null);
    } finally {
      setBusy(false);
      busyRef.current = false;
    }
  }, [botSay, updateOffer, updateStage]);

  const cancelOffer = useCallback(() => {
    botSay(tRef.current("voice_ride_cancelled"));
    updateStage("idle");
    updateOffer(null);
  }, [botSay, updateOffer, updateStage]);

  const runAiCommand = useCallback(
    async (text) => {
      setBusy(true);
      busyRef.current = true;
      let action = { type: "repeat" };

      try {
        if (!userRef.current || !getIdTokenRef.current) {
          action = { type: "login" };
        } else {
          const token = await getIdTokenRef.current();
          if (!token) {
            action = { type: "login" };
          } else {
            const response = await fetch("/api/ai/command", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ message: text, language }),
            });
            if (!response.ok) throw new Error("AI command failed");
            const payload = await response.json();
            const startArea = canonicalVoicePlace(payload.startArea || "");
            const endArea = canonicalVoicePlace(payload.endArea || "");

            if (payload.safetySignal?.triggered) {
              action = { type: "safety" };
            } else if (payload.cancel || payload.intent === "cancel") {
              action = { type: "cancel" };
            } else if (payload.confirm && stageRef.current === "awaiting_confirmation") {
              action = { type: "book" };
            } else if (startArea && endArea) {
              action = { type: "search", startArea, endArea };
            }
          }
        }
      } catch {
        action = { type: "repeat" };
      } finally {
        setBusy(false);
        busyRef.current = false;
      }

      const currentT = tRef.current;
      switch (action.type) {
        case "login":
          botSay(currentT("voice_ride_login_required"));
          break;
        case "safety":
          botSay(currentT("voice_ride_safety_detected"));
          break;
        case "cancel":
          cancelOffer();
          break;
        case "book":
          bookRide();
          break;
        case "search":
          searchRide(action.startArea, action.endArea);
          break;
        default:
          botSay(currentT("voice_ride_repeat"));
      }
    },
    [bookRide, botSay, cancelOffer, language, searchRide]
  );

  const handleCommand = useCallback(
    (rawText) => {
      const text = String(rawText || "").trim();
      if (!text || busyRef.current) return;

      addMessage("user", text);
      const parsed = extractRideLocations(text);
      if (parsed) {
        searchRide(parsed.startArea, parsed.endArea);
        return;
      }

      const currentT = tRef.current;
      if (stageRef.current === "awaiting_confirmation") {
        if (isAffirmativeCommand(text)) {
          bookRide();
          return;
        }
        if (isNegativeCommand(text)) {
          cancelOffer();
          return;
        }
        botSay(currentT("voice_ride_confirm_prompt"));
        return;
      }
      runAiCommand(text);
    },
    [addMessage, bookRide, botSay, cancelOffer, runAiCommand, searchRide]
  );

  const startListening = useCallback(() => {
    if (!supported) {
      botSay(tRef.current("voice_ride_not_supported"));
      return;
    }
    if (listeningRef.current) {
      recognitionRef.current?.stop();
      return;
    }

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = RECOGNITION_LANGS[language] || "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      listeningRef.current = true;
      setIsListening(true);
    };
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      setTranscript(text);
      handleCommand(text);
    };
    recognition.onerror = (event) => {
      listeningRef.current = false;
      setIsListening(false);
      const errorKey =
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "voice_ride_mic_denied"
          : event.error === "no-speech"
            ? "voice_ride_no_speech"
            : "voice_ride_mic_error";
      botSay(tRef.current(errorKey));
    };
    recognition.onend = () => {
      listeningRef.current = false;
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    window.speechSynthesis?.cancel();
    try {
      recognition.start();
    } catch {
      listeningRef.current = false;
      setIsListening(false);
      botSay(tRef.current("voice_ride_mic_error"));
    }
  }, [botSay, handleCommand, language, supported]);

  const toggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    requestNotificationPermission?.();
    if (next) {
      if (!greetedRef.current) {
        greetedRef.current = true;
        speak(`${t("voice_ride_greeting")} ${t("voice_ride_prompt")}`);
      }
    } else {
      recognitionRef.current?.abort();
      listeningRef.current = false;
      setIsListening(false);
      window.speechSynthesis?.cancel();
    }
  };

  const clearConversation = () => {
    setMessages([{ from: "bot", text: t("voice_ride_prompt"), kind: "default" }]);
    setTranscript("");
    updateStage("idle");
    updateOffer(null);
    speak(t("voice_ride_prompt"));
  };

  const handleTextSubmit = (event) => {
    event.preventDefault();
    const value = textInput.trim();
    if (!value) return;
    setTextInput("");
    handleCommand(value);
  };

  const statusText = isListening
    ? t("voice_ride_listening")
    : stage === "awaiting_confirmation"
      ? t("voice_ride_status_confirm")
      : t("voice_ride_status_ready");

  const offerPrice =
    offer?.route && Number(offer.route.charge || 0) > 0
      ? formatRidePrice(offer.route.charge)
      : t("voice_ride_price_unknown");

  return (
    <>
      <button
        type="button"
        className={`voice-assistant-toggle${isOpen ? " is-open" : ""}${isListening ? " is-listening" : ""}`}
        onClick={toggleOpen}
        aria-expanded={isOpen}
        aria-controls="voice-ride-panel"
        aria-label={isOpen ? t("voice_ride_toggle_close") : t("voice_ride_toggle_open")}
      >
        <i className={isListening ? "ri-mic-fill" : "ri-mic-line"} aria-hidden="true" />
        {isListening && <span className="voice-assistant-pulse" aria-hidden="true" />}
      </button>

      {isOpen && (
        <section
          className="voice-assistant-panel"
          id="voice-ride-panel"
          role="dialog"
          aria-label={t("voice_ride_title")}
        >
          <header className="voice-assistant-header">
            <div>
              <p className="voice-assistant-eyebrow">Speedo</p>
              <h2 className="voice-assistant-title">{t("voice_ride_title")}</h2>
            </div>
            <button
              type="button"
              className="voice-assistant-close"
              onClick={toggleOpen}
              aria-label={t("voice_ride_toggle_close")}
            >
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </header>

          <div className={`voice-assistant-status${isListening ? " is-listening" : ""}`}>
            <span className="voice-assistant-status-dot" aria-hidden="true" />
            {statusText}
          </div>

          {transcript && (
            <p className="voice-assistant-transcript">
              <span>{t("voice_ride_transcript_label")}</span> {transcript}
            </p>
          )}

          <div className="voice-assistant-messages" role="log" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.from}-${message.kind}`}
                className={`voice-assistant-message voice-assistant-message--${message.from}${
                  message.kind === "success" ? " voice-assistant-message--success" : ""
                }`}
              >
                {message.text}
              </div>
            ))}
            {busy && (
              <div className="voice-assistant-message voice-assistant-message--bot">
                {t("speedobot_typing")}
              </div>
            )}
          </div>

          {offer?.route && stage === "awaiting_confirmation" && (
            <div className="voice-assistant-offer">
              <p className="voice-assistant-offer-route">
                {offer.startArea} <span aria-hidden="true">→</span> {offer.endArea}
              </p>
              <p className="voice-assistant-offer-price">{offerPrice}</p>
              <div className="voice-assistant-offer-actions">
                <button
                  type="button"
                  className="voice-assistant-action voice-assistant-action--primary"
                  onClick={bookRide}
                  disabled={busy}
                >
                  {t("voice_ride_book_button")}
                </button>
                <button
                  type="button"
                  className="voice-assistant-action"
                  onClick={cancelOffer}
                  disabled={busy}
                >
                  {t("voice_ride_cancel_button")}
                </button>
              </div>
            </div>
          )}

          <form className="voice-assistant-input-row" onSubmit={handleTextSubmit}>
            <input
              value={textInput}
              onChange={(event) => setTextInput(event.target.value)}
              placeholder={t("voice_ride_text_placeholder")}
              aria-label={t("voice_ride_text_placeholder")}
              disabled={busy}
            />
            <button type="submit" className="voice-assistant-action" disabled={busy}>
              <i className="ri-send-plane-line" aria-hidden="true" />
              <span>{t("voice_ride_send")}</span>
            </button>
          </form>

          <div className="voice-assistant-controls">
            <button
              type="button"
              className={`voice-assistant-mic${isListening ? " is-listening" : ""}`}
              onClick={startListening}
              disabled={!supported || busy}
            >
              <i className={isListening ? "ri-mic-fill" : "ri-mic-line"} aria-hidden="true" />
              {isListening ? t("voice_ride_stop") : t("voice_ride_start")}
            </button>
            <button
              type="button"
              className="voice-assistant-clear"
              onClick={clearConversation}
              disabled={busy}
            >
              <i className="ri-delete-bin-line" aria-hidden="true" />
              {t("voice_ride_clear")}
            </button>
          </div>

          {!supported && (
            <p className="voice-assistant-warning">{t("voice_ride_not_supported")}</p>
          )}
          <p className="voice-assistant-example">{t("voice_ride_example")}</p>
        </section>
      )}
    </>
  );
}

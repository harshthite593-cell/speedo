import { useState } from "react";
import "./speedobot.css";
import { useAuth } from "./contexts/AuthContext";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

export default function SpeedoBot() {
  const { user, getIdToken } = useAuth();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const [isOpen, setIsOpen] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState(() => [
    { from: "bot", text: t("speedobot_greeting") },
  ]);

  const toggleOpen = () => setIsOpen((value) => !value);

  const handleSend = async () => {
    if (!textInput.trim() || isSending) return;
    if (!user) {
      showToast(t("speedobot_login_required"), "error");
      return;
    }

    const userMessage = textInput.trim();
    setMessages((current) => [...current, { from: "user", text: userMessage }]);
    setTextInput("");
    setIsSending(true);

    try {
      const token = await getIdToken();
      if (!token) throw new Error("Missing authentication token.");

      const response = await fetch("/api/speedo-ai-text", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: userMessage }),
      });
      if (!response.ok) throw new Error("API error");

      const data = await response.json();
      setMessages((current) => [
        ...current,
        { from: "bot", text: data.reply || t("speedobot_fallback") },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        { from: "bot", text: t("speedobot_unavailable") },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleStartVoice = () => {
    const agentId = import.meta.env.VITE_RETELL_AGENT_ID;
    if (agentId && window.Retell && typeof window.Retell.startCall === "function") {
      window.Retell.startCall({ agentId });
    } else {
      showToast(t("speedobot_voice_not_configured"), "error");
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <button
        className="speedobot-toggle"
        onClick={toggleOpen}
        aria-label={isOpen ? t("speedobot_toggle_close") : t("speedobot_toggle_open")}
        aria-expanded={isOpen}
      >
        <i className="ri-robot-2-line" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="speedobot-window" role="dialog" aria-label={t("speedobot_title")}>
          <div className="speedobot-header">
            <span>{t("speedobot_title")}</span>
            <button
              onClick={handleStartVoice}
              className="speedobot-voice-btn"
              title={t("speedobot_voice_button")}
              aria-label={t("speedobot_voice_button")}
            >
              <i className="ri-mic-line" aria-hidden="true" />
            </button>
            <button
              onClick={toggleOpen}
              className="speedobot-close-btn"
              title={t("speedobot_close_button")}
              aria-label={t("speedobot_close_button")}
            >
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>

          <div className="speedobot-messages" role="log" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.from}`}
                className={
                  message.from === "user"
                    ? "speedobot-msg speedobot-msg-user"
                    : "speedobot-msg speedobot-msg-bot"
                }
              >
                {message.text}
              </div>
            ))}
            {isSending && (
              <div className="speedobot-msg speedobot-msg-bot">{t("speedobot_typing")}</div>
            )}
          </div>

          <div className="speedobot-input-row">
            <input
              value={textInput}
              onChange={(event) => setTextInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("speedobot_placeholder")}
              aria-label={t("speedobot_title")}
            />
            <button onClick={handleSend} disabled={isSending}>
              {isSending ? t("speedobot_sending") : t("speedobot_send")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

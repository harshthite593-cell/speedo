// src/pages/Speedobot.jsx
import React, { useState } from "react";
import "./speedobot.css";

const SpeedoBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Hi, I’m Speedo AI Guide. Ask me about booking rides, offering rides or traffic alerts.",
    },
  ]);
  const [isSending, setIsSending] = useState(false);

  const toggleOpen = () => setIsOpen((v) => !v);

  const handleSend = async () => {
    if (!textInput.trim() || isSending) return;
    const userMsg = textInput.trim();

    setMessages((msgs) => [...msgs, { from: "user", text: userMsg }]);
    setTextInput("");
    setIsSending(true);

    try {
      // Call your backend which uses RETELL_API_KEY + llm_id
      const res = await fetch("/api/speedo-ai-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg }),
      });

      if (!res.ok) {
        throw new Error("API error");
      }

      const data = await res.json();
      const botReply =
        data.reply || "Speedo AI could not answer this right now.";

      setMessages((msgs) => [
        ...msgs,
        { from: "bot", text: botReply },
      ]);
    } catch (e) {
      console.error(e);
      setMessages((msgs) => [
        ...msgs,
        { from: "bot", text: "Speedo AI is not available right now." },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleStartVoice = () => {
    // Requires Retell Web SDK loaded globally and your real agent_id
    if (window.Retell && typeof window.Retell.startCall === "function") {
      window.Retell.startCall({
        agentId: "YOUR_RETELL_AGENT_ID_HERE", // <- put your agent_id
      });
    } else {
      alert("Retell voice SDK is not loaded or not configured yet.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button className="speedobot-toggle" onClick={toggleOpen}>
        💬
      </button>

      {/* Chat window */}
      {isOpen && (
        <div className="speedobot-window">
          <div className="speedobot-header">
            <span>Speedo AI Guide</span>
            <button
              onClick={handleStartVoice}
              className="speedobot-voice-btn"
              title="Start voice chat"
            >
              🎤
            </button>
            <button
              onClick={toggleOpen}
              className="speedobot-close-btn"
              title="Close"
            >
              ✕
            </button>
          </div>

          <div className="speedobot-messages">
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.from === "user"
                    ? "speedobot-msg speedobot-msg-user"
                    : "speedobot-msg speedobot-msg-bot"
                }
              >
                {m.text}
              </div>
            ))}
            {isSending && (
              <div className="speedobot-msg speedobot-msg-bot">
                Typing…
              </div>
            )}
          </div>

          <div className="speedobot-input-row">
            <input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Speedo about rides, routes…"
            />
            <button onClick={handleSend} disabled={isSending}>
              {isSending ? "..." : "Send"}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default SpeedoBot;

import { useEffect } from "react";

export default function RetellWidget() {
  useEffect(() => {
    const publicKey = import.meta.env.VITE_RETELL_PUBLIC_KEY;
    const agentId = import.meta.env.VITE_RETELL_AGENT_ID;
    if (!publicKey || !agentId || document.getElementById("retell-widget")) {
      return undefined;
    }

    const script = document.createElement("script");
    script.id = "retell-widget";
    script.src = "https://dashboard.retellai.com/retell-widget.js";
    script.type = "module";
    script.dataset.publicKey = publicKey;
    script.dataset.agentId = agentId;
    script.dataset.mode = "voice";
    script.dataset.title = "Speedo Voice Assistant";
    script.dataset.color = "#2563eb";
    script.dataset.botName = "Speedobot";
    script.dataset.startCallText = "Talk to Speedo AI";
    script.dataset.autoOpen = "false";
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  return null;
}

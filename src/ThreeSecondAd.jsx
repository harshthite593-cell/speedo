import { useEffect, useRef } from "react";
import "./threeSecondAd.css";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

export default function ThreeSecondAd({ onClose }) {
  const { language } = useLanguage();
  const t = createT(language);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const timer = setTimeout(() => onCloseRef.current?.(), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="ad-backdrop" role="dialog" aria-modal="true" aria-label={t("ad_title")}>
      <div className="ad-modal">
        <h3 className="ad-title">{t("ad_title")}</h3>
        <p className="ad-text">{t("ad_text")}</p>
        <button className="ad-close-btn" onClick={onClose}>
          {t("ad_close")}
        </button>
      </div>
    </div>
  );
}

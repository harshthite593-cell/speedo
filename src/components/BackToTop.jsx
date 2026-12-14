import { useEffect, useState } from "react";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";

export default function BackToTop() {
  const { language } = useLanguage();
  const t = createT(language);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      className={`back-to-top${visible ? " is-visible" : ""}`}
      onClick={scrollToTop}
      aria-label={t("back_to_top")}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <i className="ri-arrow-up-line" aria-hidden="true" />
    </button>
  );
}

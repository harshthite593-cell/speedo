// src/pages/SpeedoInfoPage.jsx
import "./speedoInfo.css";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

function SpeedoInfoPage() {
  const { language } = useLanguage();
  const t = createT(language);

  return (
    <div className="speedo-info">
      <header className="speedo-info__hero">
        <div className="speedo-info__hero-inner">
          <div className="speedo-info__hero-content">
            <p className="speedo-info__eyebrow">
              {t("speedo_info_chip_beta")}
            </p>
            <h1 className="speedo-info__title">
              {t("speedo_info_title")}
            </h1>
            <p className="speedo-info__subtitle">
              {t("speedo_info_subtitle")}
            </p>
          </div>

          <div className="speedo-info__hero-badge">
            <div className="speedo-info__pulse"></div>
            <div className="speedo-info__badge-core">
              <span className="speedo-info__badge-label">
                {t("speedo_info_badge_realtime")}
              </span>
            </div>
          </div>
        </div>
        <div className="speedo-info__hero-gradient" />
      </header>

      <main className="speedo-info__main">
        {/* How it works */}
        <section className="speedo-info__section">
          <div className="speedo-info__section-header">
            <h2 className="speedo-info__section-title">
              {t("speedo_info_how_title")}
            </h2>
            <p className="speedo-info__section-text">
              {t("speedo_info_how_text")}
            </p>
          </div>

          <div className="speedo-info__grid speedo-info__grid--3">
            <div className="speedo-info__card speedo-info__card--delay-1">
              <h3 className="speedo-info__card-title">
                {t("speedo_info_card_reports_title")}
              </h3>
              <p className="speedo-info__card-text">
                {t("speedo_info_card_reports_text")}
              </p>
            </div>
            <div className="speedo-info__card speedo-info__card--delay-2">
              <h3 className="speedo-info__card-title">
                {t("speedo_info_card_hotspots_title")}
              </h3>
              <p className="speedo-info__card-text">
                {t("speedo_info_card_hotspots_text")}
              </p>
            </div>
            <div className="speedo-info__card speedo-info__card--delay-3">
              <h3 className="speedo-info__card-title">
                {t("speedo_info_card_guidance_title")}
              </h3>
              <p className="speedo-info__card-text">
                {t("speedo_info_card_guidance_text")}
              </p>
            </div>
          </div>
        </section>

        {/* Data sources */}
        <section className="speedo-info__section">
          <div className="speedo-info__section-header">
            <h2 className="speedo-info__section-title">
              {t("speedo_info_data_title")}
            </h2>
            <p className="speedo-info__section-text">
              {t("speedo_info_data_text")}
            </p>
          </div>

          <ul className="speedo-info__timeline">
            <li className="speedo-info__timeline-item">
              <div className="speedo-info__timeline-dot"></div>
              <div className="speedo-info__timeline-body">
                <h3 className="speedo-info__timeline-title">
                  {t("speedo_info_data_item_police_title")}
                </h3>
                <p className="speedo-info__timeline-text">
                  {t("speedo_info_data_item_police")}
                </p>
              </div>
            </li>
            <li className="speedo-info__timeline-item">
              <div className="speedo-info__timeline-dot"></div>
              <div className="speedo-info__timeline-body">
                <h3 className="speedo-info__timeline-title">
                  {t("speedo_info_data_item_parking_title")}
                </h3>
                <p className="speedo-info__timeline-text">
                  {t("speedo_info_data_item_parking")}
                </p>
              </div>
            </li>
            <li className="speedo-info__timeline-item">
              <div className="speedo-info__timeline-dot"></div>
              <div className="speedo-info__timeline-body">
                <h3 className="speedo-info__timeline-title">
                  {t("speedo_info_data_item_history_title")}
                </h3>
                <p className="speedo-info__timeline-text">
                  {t("speedo_info_data_item_history")}
                </p>
              </div>
            </li>
          </ul>
        </section>

        {/* Features */}
        <section className="speedo-info__section">
          <div className="speedo-info__section-header">
            <h2 className="speedo-info__section-title">
              {t("speedo_info_features_title")}
            </h2>
          </div>

          <div className="speedo-info__grid speedo-info__grid--2">
            <div className="speedo-info__feature">
              <h3 className="speedo-info__feature-title">
                {t("speedo_info_features_traffic_title")}
              </h3>
              <p className="speedo-info__feature-text">
                {t("speedo_info_features_traffic_text")}
              </p>
            </div>
            <div className="speedo-info__feature">
              <h3 className="speedo_info_features_parking_title">
                {t("speedo_info_features_parking_title")}
              </h3>
              <p className="speedo-info__feature-text">
                {t("speedo_info_features_parking_text")}
              </p>
            </div>
            <div className="speedo-info__feature">
              <h3 className="speedo-info__feature-title">
                {t("speedo_info_features_hotspots_title")}
              </h3>
              <p className="speedo-info__feature-text">
                {t("speedo_info_features_hotspots_text")}
              </p>
            </div>
            <div className="speedo-info__feature">
              <h3 className="speedo-info__feature-title">
                {t("speedo_info_features_safety_title")}
              </h3>
              <p className="speedo-info__feature-text">
                {t("speedo_info_features_safety_text")}
              </p>
            </div>
          </div>
        </section>

        {/* Solapur focus */}
        <section className="speedo-info__section speedo-info__section--accent">
          <div className="speedo-info__section-header">
            <h2 className="speedo-info__section-title">
              {t("speedo_info_solapur_title")}
            </h2>
          </div>
          <p className="speedo-info__section-text">
            {t("speedo_info_solapur_text")}
          </p>
        </section>
      </main>
    </div>
  );
}

export default SpeedoInfoPage;

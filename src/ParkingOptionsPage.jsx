import { useNavigate, useParams } from "react-router-dom";
import { parkingIdFromName } from "./utils/parking";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

export default function ParkingOptionsPage() {
  const { hotspot } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const t = createT(language);
  const parkingId = parkingIdFromName(hotspot);

  const options = [
    { id: parkingId, label: t("parking_options_main"), type: "public", typeLabel: t("parking_filter_public") },
    { id: `${parkingId}-open`, label: t("parking_options_open"), type: "open", typeLabel: t("parking_filter_open") },
    { id: `${parkingId}-private`, label: t("parking_options_private"), type: "private", typeLabel: t("parking_filter_private") },
  ];

  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-title">{t("parking_options_title")}</h1>
          <p className="admin-subtitle">
            {t("parking_options_subtitle", { hotspot })}
          </p>
        </div>
      </div>

      <div className="slot-list">
        {options.map((option) => (
          <button
            key={option.id}
            className="slot-card slot-card--vacant"
            onClick={() =>
              navigate(`/dashboard/${encodeURIComponent(option.id)}`, {
                state: { id: option.id, name: option.label, type: option.type, hotspot },
              })
            }
          >
            {option.label}
            <div style={{ fontSize: 12, marginTop: 6 }}>{option.typeLabel}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

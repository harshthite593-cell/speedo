// src/pages/Dashboard.jsx (Speedo app)
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import "./dashboard.css";

function Dashboard() {
  const { id } = useParams();
  const { state } = useLocation();
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();

  const title =
    state?.nameKey ? t(state.nameKey) : state?.name || state?.rawName || id;
  const description =
    state?.descriptionKey
      ? t(state.descriptionKey)
      : state?.rawDescription || "";

  const handleParkVehicleClick = () => {
    navigate("/parking/parking-admin/vehicles", {
      state: { parkingContextId: id, title },
    });
  };

  const handleManageParkingClick = () => {
    navigate("/parking/parking-admin/slots", {
      state: { parkingContextId: id, title },
    });
  };

  return (
    <div className="dashboard-page animate-fade-in">
      <header className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard for {title}</h1>
          {description && (
            <p className="dashboard-subtitle">{description}</p>
          )}
        </div>
      </header>

      <section className="dashboard-actions">
        <button
          className="dashboard-card dashboard-card-primary"
          onClick={handleParkVehicleClick}
        >
          <div className="dashboard-card-icon">🚗</div>
          <h2 className="dashboard-card-title">Park Vehicle</h2>
          <p className="dashboard-card-text">
            Park a vehicle in an available slot, update its status in real time.
          </p>
        </button>

        <button
          className="dashboard-card dashboard-card-secondary"
          onClick={handleManageParkingClick}
        >
          <div className="dashboard-card-icon">🅿️</div>
          <h2 className="dashboard-card-title">Add / Manage Parking</h2>
          <p className="dashboard-card-text">
            Add new slots and manage their availability for this location.
          </p>
        </button>
      </section>
    </div>
  );
}

export default Dashboard;

import { useEffect, useRef, useState } from "react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  doc,
} from "firebase/firestore";
import { db } from "../Firebase";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useToast } from "../ToastContext";
import {
  crowdStatus,
  isActiveCrowdReport,
  normalizeCrowdKind,
  normalizeCrowdSeverity,
} from "../utils/crowd";
import "../crowd.css";

export default function CrowdPoliceQueue() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const { showToast } = useToast();
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(false);
  const busyId = useRef("");

  useEffect(() => {
    if (!user) return undefined;
    // Pending queue for police review. Requires the crowdReports
    // status+createdAt composite index from firestore.indexes.json.
    const pendingQuery = query(
      collection(db, "crowdReports"),
      where("status", "==", "pending"),
      orderBy("createdAt", "desc"),
      limit(20)
    );
    const unsubscribe = onSnapshot(
      pendingQuery,
      (snapshot) => {
        setReports(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setError(false);
      },
      () => setError(true)
    );
    return () => unsubscribe();
  }, [user]);

  if (!user) return null;

  const review = async (report, status) => {
    if (busyId.current) return;
    busyId.current = report.id;
    try {
      await updateDoc(doc(db, "crowdReports", report.id), {
        status,
        verifiedAt: serverTimestamp(),
        verifiedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      showToast(
        status === "verified" ? t("crowd_police_verified_toast") : t("crowd_police_rejected_toast"),
        "success"
      );
    } catch {
      showToast(t("crowd_police_action_error"), "error");
    } finally {
      busyId.current = "";
    }
  };

  const visible = reports.filter((report) => isActiveCrowdReport(report));

  return (
    <section className="crowd-card crowd-card--police" aria-label={t("crowd_police_title")}>
      <h3 className="crowd-card-title">{t("crowd_police_title")}</h3>
      <p className="crowd-card-text">{t("crowd_police_subtitle")}</p>
      {error ? (
        <p className="crowd-card-text" role="alert">
          {t("crowd_police_error")}
        </p>
      ) : visible.length === 0 ? (
        <p className="crowd-card-text">{t("crowd_police_empty")}</p>
      ) : (
        <ul className="crowd-report-list">
          {visible.map((report) => {
            const kind = normalizeCrowdKind(report.kind) || "other";
            const severity = normalizeCrowdSeverity(report.severity) || "low";
            return (
              <li key={report.id} className="crowd-report-item">
                <div className="crowd-report-head">
                  <strong className="crowd-report-place">{report.place}</strong>
                  <span className={`crowd-chip crowd-chip-${severity}`}>
                    {t(`crowd_severity_${severity}`)}
                  </span>
                  <span className="crowd-chip crowd-chip-status">
                    {t(`crowd_status_${crowdStatus(report)}`)}
                  </span>
                </div>
                <p className="crowd-report-kind">{t(`crowd_kind_${kind}`)}</p>
                {report.note ? <p className="crowd-report-note">{report.note}</p> : null}
                <div className="crowd-report-actions">
                  <button
                    type="button"
                    className="crowd-btn crowd-btn--verify"
                    disabled={Boolean(busyId.current)}
                    onClick={() => review(report, "verified")}
                  >
                    {t("crowd_police_verify")}
                  </button>
                  <button
                    type="button"
                    className="crowd-btn crowd-btn--reject"
                    disabled={Boolean(busyId.current)}
                    onClick={() => review(report, "rejected")}
                  >
                    {t("crowd_police_reject")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

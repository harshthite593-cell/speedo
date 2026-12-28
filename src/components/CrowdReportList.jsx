import { useEffect, useState } from "react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "../Firebase";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";
import { useAuth } from "../contexts/AuthContext";
import {
  crowdStatus,
  isActiveCrowdReport,
  normalizeCrowdKind,
  normalizeCrowdSeverity,
} from "../utils/crowd";
import "../crowd.css";

export default function CrowdReportList() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = createT(language);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    // Render returns null for signed-out visitors, so there is nothing to
    // reset here; the snapshot callback replaces state on every update.
    if (!user) return undefined;
    // Verified reports only. Pending ones live in the police review queue.
    const verifiedQuery = query(
      collection(db, "crowdReports"),
      where("status", "==", "verified"),
      orderBy("createdAt", "desc"),
      limit(8)
    );
    const unsubscribe = onSnapshot(
      verifiedQuery,
      (snapshot) => {
        setReports(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setError(false);
      },
      () => setError(true)
    );
    return () => unsubscribe();
  }, [user]);

  if (!user) return null;

  const visible = reports.filter((report) => isActiveCrowdReport(report));

  return (
    <section className="crowd-card" aria-label={t("crowd_list_title")}>
      <h3 className="crowd-card-title">{t("crowd_list_title")}</h3>
      {error ? (
        <p className="crowd-card-text" role="alert">
          {t("crowd_list_error")}
        </p>
      ) : visible.length === 0 ? (
        <p className="crowd-card-text">{t("crowd_list_empty")}</p>
      ) : (
        <ul className="crowd-report-list">
          {visible.map((report) => {
            const kind = normalizeCrowdKind(report.kind) || "other";
            const severity = normalizeCrowdSeverity(report.severity) || "low";
            const expiry = report.expiresAt?.toDate?.() || report.expiresAt;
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
                {expiry ? (
                  <p className="crowd-report-expiry">
                    {t("crowd_expires_note")}: {new Date(expiry).toLocaleTimeString()}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

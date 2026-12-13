import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "./Firebase";
import "./userProfile.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { useAuth } from "./contexts/AuthContext";

const REWARD_TARGET = 10;

function avatarTypeFrom(profile) {
  const gender = String(profile?.gender || "").toLowerCase();
  if (gender === "male" || gender === "m") return "male";
  if (gender === "female" || gender === "f") return "female";
  return "neutral";
}

function verificationKey(status) {
  if (status === "verified") return "profile_verif_verified";
  if (status === "pending") return "profile_verif_pending";
  if (status === "rejected") return "profile_verif_rejected";
  return "profile_verif_none";
}

export default function UserProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [ridesCreated, setRidesCreated] = useState(0);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;

    Promise.all([
      getDoc(doc(db, "users", user.uid)),
      getCountFromServer(
        query(collection(db, "routes"), where("riderId", "==", user.uid))
      ),
    ])
      .then(([profileSnap, ridesCount]) => {
        if (cancelled) return;
        setProfile(
          profileSnap.exists()
            ? { email: user.email, ...profileSnap.data() }
            : { email: user.email }
        );
        setRidesCreated(ridesCount.data().count);
      })
      .catch(() => {
        if (!cancelled) showToast(t("profile_load_error"), "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast, t]);

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-card">
          <p className="profile-loading">{t("profile_loading")}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-card">
          <p className="profile-loading">{t("profile_no_data")}</p>
        </div>
      </div>
    );
  }

  const verificationStatus = profile.riderVerificationStatus || "none";
  const badgeClass = `profile-badge--${verificationStatus}`;
  const clampedProgress = Math.min(
    100,
    Math.round((ridesCreated / REWARD_TARGET) * 100)
  );

  return (
    <div className="profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <div className={`profile-avatar profile-avatar--${avatarTypeFrom(profile)}`}>
            <span className="profile-avatar-face">🙂</span>
          </div>
          <div className="profile-header-text">
            <h1 className="profile-name">
              {profile.username || profile.name || profile.email || t("common_user")}
            </h1>
            <p className="profile-tagline">{t("profile_tagline")}</p>
            <div className="profile-badge-row">
              <span className={`profile-badge ${badgeClass}`}>
                {t(verificationKey(verificationStatus))}
              </span>
            </div>
          </div>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_email")}</span>
            <span className="profile-info-value">{profile.email || t("profile_not_provided")}</span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_phone")}</span>
            <span className="profile-info-value">{profile.phone || t("profile_not_provided")}</span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_gender")}</span>
            <span className="profile-info-value">{profile.gender || t("profile_not_provided")}</span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_vehicle")}</span>
            <span className="profile-info-value">{profile.vehicleRegNo || t("profile_not_provided")}</span>
          </div>
        </div>

        <div className="profile-progress-card">
          <div className="profile-progress-header">
            <h2 className="profile-progress-title">{t("profile_rider_progress_title")}</h2>
            <span className="profile-progress-count">{ridesCreated}/{REWARD_TARGET}</span>
          </div>
          <p className="profile-progress-text">
            {t("profile_rider_progress_text", {
              current: ridesCreated,
              target: REWARD_TARGET,
            })}
          </p>
          <div className="profile-progress-bar">
            <div className="profile-progress-bar-fill" style={{ width: `${clampedProgress}%` }} />
          </div>
          <p className="profile-progress-sub">
            {ridesCreated >= REWARD_TARGET
              ? t("profile_rider_progress_done")
              : t("profile_rider_progress_hint")}
          </p>
        </div>
      </div>
    </div>
  );
}

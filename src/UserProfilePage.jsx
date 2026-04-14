// src/pages/UserProfilePage.jsx
import { useEffect, useState } from "react";
import { auth, db } from "./Firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import "./userProfile.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

const REWARD_TARGET = 10; // rides needed for first reward

function UserProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [ridesCreated, setRidesCreated] = useState(0);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);

  useEffect(() => {
    const load = async () => {
      const user = auth.currentUser;
      if (!user) {
        showToast(t("profile_login_first"), "error");
        setLoading(false);
        return;
      }

      try {
        // Load basic profile
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setProfile({
            email: user.email,
            ...snap.data(),
          });
        } else {
          setProfile({
            email: user.email,
          });
        }

        // Count rides created by this rider (routes collection)
        const q = query(
          collection(db, "routes"),
          where("riderId", "==", user.uid)
        );
        const routesSnap = await getDocs(q);
        setRidesCreated(routesSnap.size);
      } catch (e) {
        console.error(e);
        showToast(t("profile_load_error"), "error");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [showToast, t]);

  const getAvatarType = () => {
    const gender = profile?.gender?.toLowerCase();
    if (gender === "male" || gender === "m") return "male";
    if (gender === "female" || gender === "f") return "female";
    return "neutral";
  };

  const getVerificationKey = () => {
    const status = profile?.riderVerificationStatus || "none";
    if (status === "verified") return "profile_verif_verified";
    if (status === "pending") return "profile_verif_pending";
    if (status === "rejected") return "profile_verif_rejected";
    return "profile_verif_none";
  };

  const getVerificationBadgeClass = () => {
    const status = profile?.riderVerificationStatus || "none";
    if (status === "verified") return "profile-badge--verified";
    if (status === "pending") return "profile-badge--pending";
    if (status === "rejected") return "profile-badge--rejected";
    return "profile-badge--none";
  };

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

  const avatarType = getAvatarType();
  const verificationText = t(getVerificationKey());
  const badgeClass = getVerificationBadgeClass();

  const clampedProgress = Math.min(
    100,
    Math.round((ridesCreated / REWARD_TARGET) * 100)
  );

  return (
    <div className="profile-page">
      <div className="profile-card">
        {/* Top header section */}
        <div className="profile-header">
          <div className={`profile-avatar profile-avatar--${avatarType}`}>
            <span className="profile-avatar-face">🙂</span>
          </div>

          <div className="profile-header-text">
            <h1 className="profile-name">
              {profile.username || profile.name || profile.email || "User"}
            </h1>
            <p className="profile-tagline">{t("profile_tagline")}</p>

            {/* Rider verification badge */}
            <div className="profile-badge-row">
              <span className={`profile-badge ${badgeClass}`}>
                {verificationText}
              </span>
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="profile-info-grid">
          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_email")}</span>
            <span className="profile-info-value">
              {profile.email || t("profile_not_provided")}
            </span>
          </div>

          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_phone")}</span>
            <span className="profile-info-value">
              {profile.phone || t("profile_not_provided")}
            </span>
          </div>

          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_gender")}</span>
            <span className="profile-info-value">
              {profile.gender || t("profile_not_provided")}
            </span>
          </div>

          <div className="profile-info-row">
            <span className="profile-info-label">{t("profile_vehicle")}</span>
            <span className="profile-info-value">
              {profile.vehicleRegNo || t("profile_not_provided")}
            </span>
          </div>
        </div>

        {/* Rider progress section */}
        <div className="profile-progress-card">
          <div className="profile-progress-header">
            <h2 className="profile-progress-title">
              {t("profile_rider_progress_title") /* e.g. "Ride progress" */}
            </h2>
            <span className="profile-progress-count">
              {ridesCreated}/{REWARD_TARGET}
            </span>
          </div>

          <p className="profile-progress-text">
            {t("profile_rider_progress_text", {
              current: ridesCreated,
              target: REWARD_TARGET,
            })}
          </p>

          <div className="profile-progress-bar">
            <div
              className="profile-progress-bar-fill"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>

          <p className="profile-progress-sub">
            {ridesCreated >= REWARD_TARGET
              ? t("profile_rider_progress_done") // e.g. "You unlocked your first reward!"
              : t("profile_rider_progress_hint")} // e.g. "Complete 10 rides to unlock your reward."
          </p>
        </div>
      </div>
    </div>
  );
}

export default UserProfilePage;

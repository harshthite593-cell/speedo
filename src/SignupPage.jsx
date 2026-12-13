import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, googleProvider, storage } from "./Firebase";
import { createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { createUserProfile } from "./services/profiles";
import {
  isValidEmail,
  isValidLicenceFile,
  isValidPassword,
  isValidPhone,
  isValidVehicleReg,
  normalizeVehicleReg,
} from "./utils/validation";
import "./signup.css";
import { useToast } from "./ToastContext";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";

function destinationFrom(location) {
  const from = location.state?.from;
  return typeof from === "string" && from.startsWith("/") ? from : "/";
}

export default function SignupPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleRegNo, setVehicleRegNo] = useState("");
  const [gender, setGender] = useState("");
  const [licenceFile, setLicenceFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const { language } = useLanguage();
  const t = createT(language);
  const navigate = useNavigate();
  const location = useLocation();
  const destination = destinationFrom(location);

  const uploadLicenceIfAny = async (user) => {
    if (!licenceFile) {
      return { licenceImageUrl: "", riderVerificationStatus: "none", licenceRef: null };
    }
    const extension =
      (licenceFile.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "jpg";
    const storageRef = ref(storage, `licenses/${user.uid}/license.${extension}`);
    try {
      await uploadBytes(storageRef, licenceFile, { contentType: licenceFile.type });
      return {
        licenceImageUrl: await getDownloadURL(storageRef),
        riderVerificationStatus: "pending",
        licenceRef: storageRef,
      };
    } catch (error) {
      try {
        await deleteObject(storageRef);
      } catch {
        // The upload failed; no additional cleanup is possible.
      }
      throw error;
    }
  };

  const finishSignup = async (user) => {
    const licenceExtra = await uploadLicenceIfAny(user);
    try {
      await createUserProfile(user, {
        name,
        phone,
        email,
        vehicleRegNo: normalizeVehicleReg(vehicleRegNo),
        gender,
        licenceImageUrl: licenceExtra.licenceImageUrl,
        riderVerificationStatus: licenceExtra.riderVerificationStatus,
      });
    } catch (error) {
      if (licenceExtra.licenceRef) {
        try {
          await deleteObject(licenceExtra.licenceRef);
        } catch {
          // Profile creation failed; orphaned uploads require manual cleanup.
        }
      }
      throw error;
    }
    showToast(t("signup_success"), "success");
    navigate(destination, { replace: true });
  };

  const validateForm = (requireContactFields) => {
    if (requireContactFields && (!name.trim() || !isValidPhone(phone))) {
      return t("signup_error_name_phone");
    }
    if (requireContactFields && (!isValidEmail(email) || !isValidPassword(password))) {
      return t("signup_error_email_password");
    }
    if (!isValidVehicleReg(vehicleRegNo)) {
      return t("signup_error_vehicle");
    }
    if (!gender) return t("signup_error_gender");
    if (!isValidLicenceFile(licenceFile)) {
      return t("signup_error_licence");
    }
    return "";
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    const validationError = validateForm(true);
    if (validationError) {
      showToast(validationError, "error");
      return;
    }

    setLoading(true);
    let createdUser = null;
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      createdUser = credential.user;
      await finishSignup(createdUser);
    } catch {
      if (createdUser) {
        try {
          await createdUser.delete();
        } catch {
          // The account exists without a profile; the user can retry profile setup after login.
        }
      }
      showToast(t("signup_generic_error"), "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    const validationError = validateForm(false);
    if (validationError) {
      showToast(validationError, "error");
      return;
    }
    setLoading(true);
    let signedInUser = null;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      signedInUser = result.user;
      await finishSignup(signedInUser);
    } catch {
      if (signedInUser) {
        try {
          await signedInUser.delete();
        } catch {
          // The Google account exists without a profile; retry after signing in.
        }
      }
      showToast(t("signup_google_error"), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-header">
          <h1 className="signup-title">{t("signup_title")}</h1>
          <p className="signup-subtitle">{t("signup_subtitle")}</p>
        </div>

        <form className="signup-form" onSubmit={handleRegister}>
          <label className="signup-label">
            {t("signup_name")}
            <input
              className="signup-input"
              placeholder={t("signup_name_placeholder")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              type="text"
              autoComplete="name"
              required
            />
          </label>

          <label className="signup-label">
            {t("signup_phone")}
            <input
              className="signup-input"
              placeholder={t("signup_phone_placeholder")}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              type="tel"
              autoComplete="tel"
              required
            />
          </label>

          <label className="signup-label">
            {t("signup_email")}
            <input
              className="signup-input"
              placeholder={t("signup_email_placeholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </label>

          <label className="signup-label">
            {t("signup_password")}
            <input
              className="signup-input"
              placeholder={t("signup_password_placeholder")}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>

          <label className="signup-label">
            {t("signup_gender")}
            <select
              className="signup-input"
              value={gender}
              onChange={(event) => setGender(event.target.value)}
              required
            >
              <option value="">{t("signup_gender_placeholder")}</option>
              <option value="female">{t("signup_gender_female")}</option>
              <option value="male">{t("signup_gender_male")}</option>
              <option value="other">{t("signup_gender_other")}</option>
            </select>
          </label>

          <label className="signup-label">
            {t("signup_vehicle")}
            <input
              className="signup-input"
              placeholder={t("signup_vehicle_placeholder")}
              value={vehicleRegNo}
              onChange={(event) => setVehicleRegNo(event.target.value)}
              type="text"
              autoComplete="off"
              required
            />
          </label>

          <label className="signup-label">
            {t("signup_licence")}
            <input
              className="signup-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setLicenceFile(event.target.files?.[0] || null)}
            />
            <span className="signup-help">{t("signup_licence_help")}</span>
          </label>

          <button className="signup-btn-primary" type="submit" disabled={loading}>
            {loading ? t("signup_busy") : t("signup_button")}
          </button>
        </form>

        <div className="signup-divider">
          <span className="signup-divider-line" />
          <span className="signup-divider-text">{t("signup_or")}</span>
          <span className="signup-divider-line" />
        </div>

        <button
          className="signup-btn-google"
          onClick={handleGoogleSignUp}
          type="button"
          disabled={loading}
        >
          <i className="ri-google-fill" aria-hidden="true"></i> {t("signup_google")}
        </button>
      </div>
    </div>
  );
}

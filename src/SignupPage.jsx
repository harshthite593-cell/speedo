// src/pages/SignupPage.jsx
import { useState } from "react";
import { auth, db, googleProvider, storage } from "./Firebase";
import { createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import "./signup.css";
import { useToast } from "./ToastContext";

function SignupPage({ onAuthSuccess }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleRegNo, setVehicleRegNo] = useState("");
  const [gender, setGender] = useState(""); // required
  const [licenceFile, setLicenceFile] = useState(null); // optional
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const uploadLicenceIfAny = async (user) => {
    if (!licenceFile) return { licenceImageUrl: "", licenceStatus: "none" };

    try {
      const ext = licenceFile.name.split(".").pop() || "jpg";
      const storageRef = ref(storage, `licenses/${user.uid}/license.${ext}`);
      await uploadBytes(storageRef, licenceFile);
      const url = await getDownloadURL(storageRef);
      return {
        licenceImageUrl: url,
        licenceStatus: "pending",
      };
    } catch (err) {
      console.error("Licence upload error", err);
      showToast(
        "Licence upload failed, you can upload it later in your profile.",
        "error"
      );
      // Do NOT block signup if upload fails
      return { licenceImageUrl: "", licenceStatus: "none" };
    }
  };

  const saveUserProfile = async (user, extra = {}) => {
    const refDoc = doc(db, "users", user.uid);
    await setDoc(
      refDoc,
      {
        name: name || user.displayName || "",
        phone,
        email: user.email,
        vehicleRegNo: vehicleRegNo || extra.vehicleRegNo || "",
        gender: gender || extra.gender || "",
        createdAt: new Date(),
        ...extra,
      },
      { merge: true }
    );
  };

  const handleRegister = async () => {
    if (!name || !phone || !email || !password || !vehicleRegNo || !gender) {
      showToast(
        "Please fill all fields, including gender and vehicle number.",
        "error"
      );
      return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const licenceExtra = await uploadLicenceIfAny(cred.user);
      await saveUserProfile(cred.user, {
        ...licenceExtra,
        gender,
      });
      showToast("Account created successfully.", "success");
      onAuthSuccess?.(cred.user);
    } catch (err) {
      console.error("Email signup error", err);
      showToast(
        err?.message || "Sign up failed. Please check details and try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!vehicleRegNo || !gender) {
      showToast(
        "Please enter vehicle number and gender before Google sign up.",
        "error"
      );
      return;
    }
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const licenceExtra = await uploadLicenceIfAny(user);
      await saveUserProfile(user, {
        vehicleRegNo,
        gender,
        ...licenceExtra,
      });
      showToast("Signed up with Google.", "success");
      onAuthSuccess?.(user);
    } catch (err) {
      showToast(
        err?.message || "Google sign up failed. Please try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-header">
          <h1 className="signup-title">Create your Speedo account</h1>
          <p className="signup-subtitle">
            Join riders and passengers in Solapur and get started with safer,
            verified bike rides.
          </p>
        </div>

        <div className="signup-form">
          <label className="signup-label">
            Full name
            <input
              className="signup-input"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
            />
          </label>

          <label className="signup-label">
            Phone number
            <input
              className="signup-input"
              placeholder="10-digit phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
            />
          </label>

          <label className="signup-label">
            Email
            <input
              className="signup-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
            />
          </label>

          <label className="signup-label">
            Password
            <input
              className="signup-input"
              placeholder="Create a strong password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {/* Gender */}
          <label className="signup-label">
            Gender
            <select
              className="signup-input"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">Select gender</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other / Prefer not to say</option>
            </select>
          </label>

          <label className="signup-label">
            Vehicle registration number
            <input
              className="signup-input"
              placeholder="MH-13-XXXX"
              value={vehicleRegNo}
              onChange={(e) => setVehicleRegNo(e.target.value)}
              type="text"
            />
          </label>

          {/* Optional licence upload */}
          <label className="signup-label">
            Driving licence (optional for now)
            <input
              className="signup-input"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setLicenceFile(e.target.files?.[0] || null)}
            />
            <span className="signup-help">
              You can skip this now, but uploading your licence will help us
              verify you as a rider later.
            </span>
          </label>

          <button
            className="signup-btn-primary"
            onClick={handleRegister}
            disabled={loading}
          >
            {loading ? "Signing up..." : "Sign up"}
          </button>

          <div className="signup-divider">
            <span className="signup-divider-line" />
            <span className="signup-divider-text">or</span>
            <span className="signup-divider-line" />
          </div>

          <button
            className="signup-btn-google"
            onClick={handleGoogleSignUp}
            disabled={loading}
          >
            <span className="signup-google-icon" />
            <span>
              <i className="ri-google-fill"></i>Sign up with Google
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;

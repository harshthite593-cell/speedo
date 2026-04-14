// src/pages/LoginPage.jsx
import { useState } from "react";
import { auth, db, googleProvider } from "./Firebase";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import "./auth.css";
import { useToast } from "./ToastContext";

function LoginPage({ onAuthSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { showToast } = useToast();

  const ensureUserProfile = async (user) => {
    const ref = doc(db, "usersrr", user.uid);
    await setDoc(
      ref,
      {
        name: user.displayName || "",
        email: user.email,
      },
      { merge: true }
    );
  };
  const handleLogin = async () => {
    if (!email || !password) {
      showToast("Email and password required", "error");
      return;
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      showToast("Logged in successfully", "success");
      onAuthSuccess?.(cred.user);
    } catch (err) {
      console.error(err);
      showToast("Wrong email or password", "error");
    }
  };
  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      await ensureUserProfile(user);
      showToast("Logged in with Google", "success");
      onAuthSuccess?.(user);
    } catch (err) {
      console.error(err);
      showToast("Google login failed. Please try again.", "error");
    }
  };
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Welcome back to Speedo</h1>
          <p className="login-subtitle">
            Sign in to manage your rides, track trips, and stay updated in Solapur.
          </p>
        </div>
        <div className="login-form">
          <label className="login-label">
            Email
            <input
              className="login-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
            />
          </label>

          <label className="login-label">
            Password
            <input
              className="login-input"
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button className="login-btn-primary" onClick={handleLogin}>
            Login
          </button>

          <div className="login-divider">
            <span className="login-divider-line" />
            <span className="login-divider-text">or</span>
            <span className="login-divider-line" />
          </div>

          <button className="login-btn-google" onClick={handleGoogleLogin}>
            <span className="login-google-icon" />
            <span><i className="ri-google-fill"></i> Continue with Google</span>
          </button>
        </div>
      </div>
    </div>
  );
}
export default LoginPage;

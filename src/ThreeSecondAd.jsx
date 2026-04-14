// src/components/ThreeSecondAd.jsx
import { useEffect } from "react";
import "./threeSecondAd.css";

function ThreeSecondAd({ onClose }) {
  useEffect(() => {
    console.log("ThreeSecondAd mounted");
    const id = setTimeout(() => {
      console.log("ThreeSecondAd auto-close");
      onClose?.();
    }, 3000);
    return () => clearTimeout(id);
  }, [onClose]);

  return (
    <div className="ad-backdrop">
      <div className="ad-modal">
        <h3 className="ad-title">Ad: How this app earns</h3>
        <p className="ad-text">
          We show a short message when rides are created to support the platform.
        </p>
        <button className="ad-close-btn" onClick={onClose}>
          Close now
        </button>
      </div>
    </div>
  );
}

export default ThreeSecondAd;

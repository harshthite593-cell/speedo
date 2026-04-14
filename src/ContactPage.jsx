// src/pages/ContactPage.jsx
import { useState } from "react";
import "./contact.css";
import { useLanguage } from "./LanguageContext";
import { createT } from "./i18n";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./Firebase";

function ContactPage() {
  const { language } = useLanguage();
  const t = createT(language);

  const [form, setForm] = useState({
    name: "",
    email: "",
    type: "traffic",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (submitted) setSubmitted(false);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.message) return;

    try {
      setSubmitting(true);
      setError("");

      await addDoc(collection(db, "contactReports"), {
        name: form.name,
        email: form.email || null,
        type: form.type,
        message: form.message,
        language,
        createdAt: serverTimestamp(),
      });

      setSubmitted(true);
      setForm((prev) => ({
        ...prev,
        message: "",
      }));
    } catch (err) {
      console.error("Error saving contact report:", err);
      setError("Unable to send your message right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contactPage">
      <div className="contactShell">
        <header className="contactHeader">
          <div className="contactHeaderLeft">
            <p className="contactChip">{t("contact_chip_label")}</p>
            <h1 className="contactTitle">
              <span className="contactIconWrapper">
                <i className="ri-motorbike-fill contactIcon" />
              </span>
              {t("contact_title")}
            </h1>
            <p className="contactSubtitle">
              {t("contact_subtitle")}
            </p>
          </div>
        </header>

        <div className="contactContent">
          <section className="contactFormSection">
            <h2 className="contactSectionTitle">
              {t("contact_form_title")}
            </h2>
            <p className="contactSectionText">
              {t("contact_form_text")}
            </p>

            <form className="contactForm" onSubmit={handleSubmit}>
              <div className="contactField">
                <label htmlFor="name" className="contactLabel">
                  {t("contact_field_name")}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="contactInput"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t("contact_field_name_placeholder")}
                  required
                />
              </div>

              <div className="contactField">
                <label htmlFor="email" className="contactLabel">
                  {t("contact_field_email")}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className="contactInput"
                  value={form.email}
                  onChange={handleChange}
                  placeholder={t("contact_field_email_placeholder")}
                />
              </div>

              <div className="contactField">
                <label htmlFor="type" className="contactLabel">
                  {t("contact_field_type")}
                </label>
                <select
                  id="type"
                  name="type"
                  className="contactSelect"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option value="traffic">
                    {t("contact_field_type_option_traffic")}
                  </option>
                  <option value="parking">
                    {t("contact_field_type_option_parking")}
                  </option>
                  <option value="feedback">
                    {t("contact_field_type_option_feedback")}
                  </option>
                  <option value="issue">
                    {t("contact_field_type_option_issue")}
                  </option>
                </select>
              </div>

              <div className="contactField">
                <label htmlFor="message" className="contactLabel">
                  {t("contact_field_message")}
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  className="contactTextarea"
                  value={form.message}
                  onChange={handleChange}
                  placeholder={t("contact_field_message_placeholder")}
                  required
                />
              </div>

              <button
                type="submit"
                className="contactSubmit"
                disabled={submitting || !form.name || !form.message}
              >
                {submitting
                  ? t("contact_button_submitting")
                  : t("contact_button_submit")}
              </button>

              {error && (
                <p className="contactError">
                  {error}
                </p>
              )}

              {submitted && !error && (
                <p className="contactSuccess">
                  {t("contact_success_message")}
                </p>
              )}
            </form>
          </section>

          <aside className="contactInfo">
            <h2 className="contactSectionTitle">
              {t("contact_info_title")}
            </h2>
            <p className="contactSectionText contactSectionTextTight">
              {t("contact_info_text")}
            </p>

            <div className="contactInfoBlock">
              <h3 className="contactInfoLabel">
                {t("contact_info_support")}
              </h3>
              <p className="contactInfoValue">
                speedo.solapur@gmail.com
              </p>
            </div>

            <div className="contactInfoBlock">
              <h3 className="contactInfoLabel">
                {t("contact_info_police")}
              </h3>
              <p className="contactInfoValue">
                {t("contact_info_police_text")}
              </p>
            </div>

            <div className="contactInfoBlock">
              <h3 className="contactInfoLabel">
                {t("contact_info_app_title")}
              </h3>
              <p className="contactInfoValue">
                {t("contact_info_app_text")}
              </p>
            </div>

            <p className="contactInfoFootnote">
              {t("contact_info_disclaimer")}
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;

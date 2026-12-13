import { translations, createT } from "./i18n";

describe("translations", () => {
  it("keeps every language in parity", () => {
    const englishKeys = Object.keys(translations.en).sort();
    for (const language of Object.keys(translations)) {
      expect(Object.keys(translations[language]).sort()).toEqual(englishKeys);
    }
  });

  it("contains the fourth hotspot in every language", () => {
    for (const language of Object.keys(translations)) {
      expect(translations[language].hotspot_4_title).toBeTruthy();
      expect(translations[language].hotspot_4_description).toBeTruthy();
    }
  });

  it("returns a stable translator and interpolates values", () => {
    const en = createT("en");
    expect(createT("en")).toBe(en);
    expect(en("profile_rider_progress_text", { current: 3, target: 10 })).toBe(
      "You have created 3 of 10 rides."
    );
    expect(en("unknown_key")).toBe("unknown_key");
    expect(createT("xx")).toBe(createT("en"));
  });

  it("falls back to English for a missing localized key", () => {
    delete translations.mr.profile_rider_progress_text;
    expect(createT("mr")("profile_rider_progress_text", { current: 1, target: 2 })).toBe(
      "You have created 1 of 2 rides."
    );
  });
});

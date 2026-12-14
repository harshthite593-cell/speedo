import {
  canonicalVoicePlace,
  extractRideLocations,
  formatRidePrice,
  isAffirmativeCommand,
  isNegativeCommand,
  pickCheapestRoute,
} from "./voiceRide";

describe("voice ride place matching", () => {
  it("maps spoken aliases to fixed Speedo spots", () => {
    expect(canonicalVoicePlace("satrasta")).toBe("Saat Rasta");
    expect(canonicalVoicePlace("shivaji chowk")).toBe("Shivaji Chowk");
    expect(canonicalVoicePlace("central bus stand")).toBe(
      "Central Bus Stand Shivaji Chowk"
    );
    expect(canonicalVoicePlace("railway station")).toBe("Solapur Railway Station");
  });

  it("rejects places outside the fixed list", () => {
    expect(canonicalVoicePlace("unknown planet")).toBeNull();
    expect(canonicalVoicePlace("")).toBeNull();
  });
});

describe("voice ride intent parsing", () => {
  it("understands the booking example with a spoken 'form' typo", () => {
    const result = extractRideLocations(
      "I want to book the ride form the Shivaji Chowk to satrasta"
    );
    expect(result).toMatchObject({
      startArea: "Shivaji Chowk",
      endArea: "Saat Rasta",
      valid: true,
    });
  });

  it("returns invalid when either spot is not a fixed location", () => {
    const result = extractRideLocations(
      "book a ride from Shivaji Chowk to Moon Base please"
    );
    expect(result).toMatchObject({
      startArea: "Shivaji Chowk",
      endArea: null,
      valid: false,
    });
  });

  it("returns null when there is no pickup/drop phrase", () => {
    expect(extractRideLocations("yes book it")).toBeNull();
    expect(extractRideLocations("hello Speedo")).toBeNull();
  });
});

describe("voice confirmation helpers", () => {
  it("recognizes yes and no commands", () => {
    expect(isAffirmativeCommand("Yes, book")).toBe(true);
    expect(isAffirmativeCommand("होय, बुक करा")).toBe(true);
    expect(isNegativeCommand("No, cancel")).toBe(true);
    expect(isNegativeCommand("नाही")).toBe(true);
    expect(isAffirmativeCommand("No, cancel")).toBe(false);
  });

  it("picks the cheapest available route and formats its price", () => {
    const routes = [
      { id: "a", charge: 180, seatsAvailable: 4 },
      { id: "b", charge: 120, seatsAvailable: 1 },
      { id: "c", charge: 120, seatsAvailable: 3 },
    ];
    expect(pickCheapestRoute(routes)).toMatchObject({ id: "c" });
    expect(pickCheapestRoute([])).toBeNull();
    expect(formatRidePrice(120.6)).toBe("₹121");
    expect(formatRidePrice(0)).toBe("₹0");
  });
});

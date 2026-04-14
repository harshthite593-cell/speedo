// src/components/Slots.jsx
import { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getSlots, addSlot } from "./Firebase";

const Slots = () => {
  const { state } = useLocation();
  const parkingId = state?.parkingContextId;
  const navigate = useNavigate();
  
  const [slots, setSlots] = useState({
    inputValue: "",
    slotsData: [],
    sortedData: [],
  });

  const { theme } = useContext(Theme);

  // Load slots from Firebase
  async function loadSlots() {
    if (!parkingId) return;
    try {
      const data = await getSlots(parkingId);
      setSlots((prev) => ({
        ...prev,
        slotsData: data,
        sortedData: data,
      }));
    } catch (e) {
      console.error("Loading slots from Firebase error:", e);
    }
  }

  useEffect(() => {
    if (!parkingId) {
      alert("No parking location selected!");
      navigate(-1);
    } else {
      loadSlots();
    }
  }, [parkingId]);

  // Add slot
  async function handleAddSlots() {
    try {
      if (!slots.inputValue) return;

      const inputValueRegex = /^[a-zA-Z][0-9]$/;
      const slotNumber =
        slots.inputValue[0].toUpperCase() + slots.inputValue.slice(1);

      if (
        inputValueRegex.test(slots.inputValue) &&
        !slots.slotsData.find((v) => v.slotNumber === slotNumber)
      ) {
        const newItem = { slotNumber, status: "vacant", parkingId };
        await addSlot(newItem);
        await loadSlots();
        setSlots((prev) => ({ ...prev, inputValue: "" }));
      } else {
        alert(
          "The Slot number is already present or incorrect (one character + one number, e.g., D1)"
        );
      }
    } catch (error) {
      console.error("Adding slots - Error -", error);
    }
  }

  // Sorting
  async function handleSorting(filter) {
    if (filter === "vacant") {
      const values = slots.slotsData.filter((v) => v.status === "vacant");
      setSlots((prev) => ({ ...prev, sortedData: values }));
    } else if (filter === "occupied") {
      const values = slots.slotsData.filter((v) => v.status === "occupied");
      setSlots((prev) => ({ ...prev, sortedData: values }));
    } else {
      // all
      await loadSlots();
    }
  }

  return (
    <div
      className={`space-y-6 font-semibold py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-slide-up ${
        theme === "dark"
          ? "bg-gray-900  text-white"
          : "bg-gray-100 text-black"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <h2 className="text-2xl font-bold">Parking Slots</h2>
        <div className="flex gap-2">
          <select
            className={`px-3 py-2 border border-gray-300 rounded-lg cursor-pointer ${
              theme === "dark"
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-black"
            }`}
            onChange={(e) => handleSorting(e.target.value)}
          >
            <option value="">All Slots</option>
            <option value="vacant">Vacant</option>
            <option value="occupied">Occupied</option>
          </select>
        </div>
      </div>

      <div className="flex shrink-0 space-x-7 flex-wrap">
        {slots.sortedData.length > 0 ? (
          slots.sortedData.map((value) => (
            <div
              key={value.id}
              className={`p-4 rounded-lg border-2 text-center shrink-0 w-40 mt-3 transition-colors ${
                value.status === "occupied"
                  ? "bg-red-50 border-red-300 text-red-800"
                  : "bg-green-50 border-green-300 text-green-800"
              }`}
            >
              <ParkingCircle className="h-8 w-8 mx-auto mb-2" />
              <p className="font-bold text-lg">{value.slotNumber}</p>
              <p className="text-sm capitalize">{value.status}</p>
            </div>
          ))
        ) : (
          <h1 className="text-center w-full text-2xl text-red-600">
            No Slots to show. Add a Slot
          </h1>
        )}
      </div>

      {/* Add Slot Form */}
      <div className="border rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Add New Slot</h3>
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            placeholder="Slot Number (e.g., D1)"
            className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg outline-0 ${
              theme === "dark"
                ? "bg-gray-900 placeholder:text-gray-400  text-white"
                : "bg-gray-100 text-black placeholder:text-gray-400"
            }`}
            value={slots.inputValue}
            onChange={(e) =>
              setSlots((prev) => ({ ...prev, inputValue: e.target.value }))
            }
          />
          <button
            className="bg-green-600 px-6 py-2 rounded-lg hover:bg-green-700 transition-colors text-white"
            onClick={handleAddSlots}
          >
            Add Slot
          </button>
        </div>
      </div>
    </div>
  );
};

export default Slots;

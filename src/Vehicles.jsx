// src/components/Vehicles.jsx
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getSlots,
  getVehicles,
  addVehicle,
  updateVehicle,
} from "./Firebase";

const Vehicles = () => {
  const { state } = useLocation();
  const parkingId = state?.parkingContextId;
  const navigate = useNavigate();

  const [vehiclesData, setVehiclesData] = useState({
    originalData: [],
    filteredData: [],
  });

  const [inputValue, setInputValue] = useState({
    vehicleNumber: "",
    ownerName: "",
    selectedSlot: "",
  });

  const [slots, setSlots] = useState({
    originalData: [],
    sortedData: [],
  });

  // Load vehicles from Firebase
  async function loadVehicles() {
    if (!parkingId) return;
    try {
      const data = await getVehicles(parkingId);
      // data should be an array of { id, vehicleNumber, ownerName, selectedSlot, status }
      setVehiclesData({ originalData: data, filteredData: data });
    } catch (err) {
      console.error("Error loading vehicles:", err);
    }
  }

  // Load slots from Firebase
  async function loadSlots() {
    if (!parkingId) return;
    try {
      const data = await getSlots(parkingId);
      // data should be an array of { id, slotNumber, status }
      setSlots({ originalData: data, sortedData: data });
    } catch (err) {
      console.error("Error loading slots:", err);
    }
  }

  useEffect(() => {
    if (!parkingId) {
      alert("No parking location selected!");
      navigate(-1);
    } else {
      loadVehicles();
      loadSlots();
    }
  }, [parkingId]);

  // Mark occupied slots based on parked vehicles
  useEffect(() => {
    if (!vehiclesData.originalData.length || !slots.sortedData.length) return;

    const taken = vehiclesData.originalData
      .filter((v) => v.selectedSlot && v.status === "parked")
      .map((v) => v.selectedSlot);

    const updatedSlots = slots.sortedData.map((s) =>
      taken.includes(s.slotNumber) ? { ...s, status: "occupied" } : s
    );

    setSlots((prev) => ({ ...prev, sortedData: updatedSlots }));
  }, [vehiclesData.originalData, slots.sortedData]);

  // Add vehicle (writes to Firebase)
  async function handleAddVehicles() {
    try {
      if (
        !inputValue.vehicleNumber ||
        !inputValue.ownerName ||
        !inputValue.selectedSlot
      ) {
        alert(
          "Enter Vehicle number and Owner name and also select slot number"
        );
        return;
      }

      const numberRegex = /^[a-zA-Z]{2}[0-9]{2}[a-zA-Z]{2}[0-9]{4}$/;
      const ownerNameRegex = /^[a-zA-Z\s]+$/;

      if (
        !numberRegex.test(inputValue.vehicleNumber) ||
        !ownerNameRegex.test(inputValue.ownerName)
      ) {
        alert("Enter correct vehicle number (e.g., GJ05AB1525) and owner name");
        return;
      }

      const correctNumber = inputValue.vehicleNumber.toUpperCase();
      const correctName =
        inputValue.ownerName[0].toUpperCase() +
        inputValue.ownerName.slice(1);

      const newItem = {
        vehicleNumber: correctNumber,
        ownerName: correctName,
        selectedSlot: inputValue.selectedSlot,
        status: "parked",
        parkingId,
      };

      await addVehicle(newItem); // Firebase write
      await loadVehicles();      // refresh from Firebase
      setInputValue({ vehicleNumber: "", ownerName: "", selectedSlot: "" });
    } catch (error) {
      console.error("Adding vehicles - Error -", error);
    }
  }

  // Search (client-side on Firebase-loaded data)
  function handleSearching(value) {
    const search = value.trim();
    if (search) {
      const correctSearchInput = search.toUpperCase();
      const filtered = vehiclesData.originalData.filter((v) =>
        v.vehicleNumber.includes(correctSearchInput)
      );
      setVehiclesData((prev) => ({ ...prev, filteredData: filtered }));
    } else {
      setVehiclesData((prev) => ({
        ...prev,
        filteredData: prev.originalData,
      }));
    }
  }

  // Filter by status (client-side)
  function handleSorting(value) {
    if (value === "parked") {
      const filtered = vehiclesData.originalData.filter(
        (v) => v.status === "parked"
      );
      setVehiclesData((prev) => ({ ...prev, filteredData: filtered }));
    } else if (value === "left") {
      const filtered = vehiclesData.originalData.filter(
        (v) => v.status === "left"
      );
      setVehiclesData((prev) => ({ ...prev, filteredData: filtered }));
    } else {
      setVehiclesData((prev) => ({
        ...prev,
        filteredData: prev.originalData,
      }));
    }
  }

  // Mark vehicle as left (updates Firebase)
  async function handleDelete(id) {
    try {
      const current = vehiclesData.originalData.find((v) => v.id === id);
      if (!current) return;

      const newData = { ...current, status: "left" };
      await updateVehicle(id, newData); // Firebase update
      await loadVehicles();             // reload from Firebase
    } catch (err) {
      console.error("Error updating vehicle:", err);
    }
  }

  return (
    <div className="space-y-6 py-3 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 bg-gray-100 text-black animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <h2 className="text-2xl font-bold">Vehicle Management</h2>
      </div>

      {/* Add Vehicle Form */}
      <div className="rounded-lg shadow p-6 bg-white text-black">
        <h3 className="text-lg font-semibold mb-4">Park New Vehicle</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Vehicle Number"
            className="px-3 py-2 border border-gray-300 rounded-lg"
            value={inputValue.vehicleNumber}
            onChange={(e) =>
              setInputValue((prev) => ({
                ...prev,
                vehicleNumber: e.target.value,
              }))
            }
          />

          <input
            type="text"
            placeholder="Owner Name"
            className="px-3 py-2 border border-gray-300 rounded-lg"
            value={inputValue.ownerName}
            onChange={(e) =>
              setInputValue((prev) => ({
                ...prev,
                ownerName: e.target.value,
              }))
            }
          />

          <select
            className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-black"
            value={inputValue.selectedSlot}
            onChange={(e) =>
              setInputValue((prev) => ({
                ...prev,
                selectedSlot: e.target.value,
              }))
            }
          >
            <option value="">Select Slot</option>
            {slots.sortedData &&
              [...slots.sortedData]
                .sort((a, b) => a.slotNumber.localeCompare(b.slotNumber))
                .map((value) => {
                  if (value.status !== "occupied") {
                    return (
                      <option key={value.id} value={value.slotNumber}>
                        {value.slotNumber}
                      </option>
                    );
                  }
                  return null;
                })}
          </select>
        </div>

        <button
          className="mt-4 px-6 py-2 rounded-lg hover:bg-blue-700 bg-blue-600 text-white transition-colors"
          onClick={handleAddVehicles}
        >
          Park Vehicle
        </button>
      </div>

      {/* Search & filter */}
      <div className="flex flex-col sm:flex-row gap-4 bg-gray-100 text-black">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" />
          <input
            type="text"
            placeholder="Search by vehicle number"
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
            onChange={(e) => handleSearching(e.target.value)}
          />
        </div>
        <select
          className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-black"
          onChange={(e) => handleSorting(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="parked">Parked</option>
          <option value="left">Left</option>
        </select>
      </div>

      {/* Vehicle table */}
      <div className="rounded-lg shadow overflow-hidden mb-6 bg-white text-black">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-300">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Vehicle Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Owner Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Slot
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  Remove Vehicle
                </th>
              </tr>
            </thead>

            <tbody className="divide-y bg-white text-black divide-gray-200 border border-gray-200">
              {vehiclesData.filteredData.length > 0 ? (
                vehiclesData.filteredData.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {vehicle.vehicleNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {vehicle.ownerName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {vehicle.selectedSlot}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          vehicle.status === "parked"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                    <td
                      className={`px-6 py-4 whitespace-nowrap text-sm ${
                        vehicle.status === "left" ? "hidden" : ""
                      }`}
                    >
                      <button
                        className="text-red-500"
                        onClick={() => handleDelete(vehicle.id)}
                      >
                        Remove Vehicle
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="text-center w-full">
                  <td
                    colSpan="5"
                    className="px-6 py-4 text-md text-red-500 font-semibold text-center"
                  >
                    No Vehicles Data found. Add Vehicles to show
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Vehicles;

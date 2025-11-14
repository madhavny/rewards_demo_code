// src/components/DistributorDropdown/DistributorDropdown.jsx
import React, { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  MapPin,
  Star,
  Building,
  Search,
  Check,
} from "lucide-react";
import { useGetDistributorDataMutation } from "../../store/services/getDistributorDetail";
import { useGetStockiestDataMutation } from "../../store/services/getSuperStockiestList";
import { showToast } from "../Toast/showToast";

const DistributorDropdown = ({
  multipleCoupon = [],
  onSelectDistributor,
  isMultipleCoupon = false,
  placeholder = "",
  value = null,
  disabled = false,
  className = "",
  isSearch = false,
  isOpened = false,
  count = 0,
  role = "",
}) => {
  const [isOpen, setIsOpen] = useState(isOpened);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDistributor, setSelectedDistributor] = useState(value);
  const [users, setUsers] = useState([]);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const [getDistributorDetail] = useGetDistributorDataMutation();
  const [getSuperStockiestDetail] = useGetStockiestDataMutation();
  useEffect(() => {
    if (!isMultipleCoupon) {
      getUsersList(searchTerm);
    }
  }, [searchTerm]);

  useEffect(() => {
    if (isMultipleCoupon) {
      setUsers(multipleCoupon);
    }
  }, [multipleCoupon]);

  const getUsersList = async (searchItem) => {
    setSearchTerm(searchItem);
    try {
      let response;
      if (role == 5) {
        response = await getDistributorDetail({ search: searchItem }).unwrap();
      } else {
        response = await getSuperStockiestDetail({
          search: searchItem,
        }).unwrap();
      }
      if (response.success == true) {
        setUsers(response.result);
      } else {
        setUsers([]);
      }
    } catch (error) {
      showToast("error", "Error", "Error submitting form. Please try again.");
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedDistributor(value);
  }, [value]);

  const handleSelect = (distributor) => {
    setSelectedDistributor(distributor);
    setIsOpen(false);
    setSearchTerm("");
    if (onSelectDistributor) {
      onSelectDistributor(distributor);
    }
  };

  const handleToggle = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
      if (!isOpen) {
        setSearchTerm("");
      }
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedDistributor(null);
    if (onSelectDistributor) {
      onSelectDistributor(null);
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <div
        onClick={handleToggle}
        className={`
          w-full p-3 border rounded-lg cursor-pointer transition-all
          ${
            disabled
              ? "bg-gray-100 cursor-not-allowed border-gray-300"
              : "bg-white hover:border-gray-400 border-gray-300"
          }
          ${isOpen ? "border-blue-500 ring-2 ring-blue-100" : ""}
          flex items-center justify-between
        `}
      >
        <div className="flex-1">
          {selectedDistributor ? (
            <div className="flex items-center gap-3">
              <div>
                <div className="font-medium text-gray-900">
                  {selectedDistributor.name}
                </div>
                <div className="text-sm text-gray-500 flex items-center gap-4">
                  {selectedDistributor.location && (
                    <span className="flex items-center gap-1">
                      <MapPin size={12} />
                      {selectedDistributor.location}
                    </span>
                  )}
                  {selectedDistributor.rating && (
                    <span className="flex items-center gap-1">
                      <Star
                        size={12}
                        className="text-yellow-500 fill-current"
                      />
                      {selectedDistributor.rating}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <span className="text-gray-500">
              Select a {placeholder} from the list
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {count && !disabled && (
            <button
              className="text-gray-400  hover:text-gray-600 p-1"
              title="Clear selection"
            >
              {count}
            </button>
          )}
          <ChevronDown
            size={20}
            className={`text-gray-400 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 max-h-96 flex flex-col">
          {isSearch && (
            <div className="p-3 border-b border-gray-200">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={`Search ${placeholder}...`}
                  value={searchTerm}
                  onChange={(e) => getUsersList(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border text-black border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                />
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto max-h-80">
            {users.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <Building size={24} className="mx-auto mb-2 text-gray-400" />
                <p className="text-sm">
                  {searchTerm
                    ? "No data found matching your search."
                    : "No data available."}
                </p>
              </div>
            ) : (
              <div className="py-1">
                {users.map((distributor, index) => (
                  <div
                    key={distributor.id}
                    onClick={() => {
                      isSearch ? handleSelect(distributor) : "";
                    }}
                    className={`
                      px-4 py-3 cursor-pointer transition-colors hover:bg-gray-50
                      ${
                        selectedDistributor?.id === distributor.id
                          ? "bg-blue-50"
                          : ""
                      }
                      border-b border-gray-100 last:border-b-0
                    `}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-gray-900 text-sm">
                            {index + 1}. {distributor?.name}
                            {distributor.mobileNo
                              ? distributor.mobileNo + " - "
                              : ""}
                            {distributor?.uniqueId && (
                              <span className="text-orange-600 font-bold ">
                                {" "}
                                ({distributor?.uniqueId})
                              </span>
                            )}
                          </h4>
                          {selectedDistributor?.id === distributor.id && (
                            <Check size={14} className="text-blue-600" />
                          )}
                        </div>

                        <div className="text-xs text-gray-500 space-y-1">
                          {distributor.location && (
                            <div className="flex items-center gap-1">
                              <MapPin size={10} />
                              <span>{distributor.location}</span>
                            </div>
                          )}

                          {distributor.region && (
                            <div className="flex items-center gap-1">
                              <Building size={10} />
                              <span>Region: {distributor.region}</span>
                            </div>
                          )}

                          {distributor.specialties &&
                            distributor.specialties.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {distributor.specialties
                                  .slice(0, 2)
                                  .map((specialty, index) => (
                                    <span
                                      key={index}
                                      className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                                    >
                                      {specialty}
                                    </span>
                                  ))}
                                {distributor.specialties.length > 2 && (
                                  <span className="text-xs text-gray-400">
                                    +{distributor.specialties.length - 2} more
                                  </span>
                                )}
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DistributorDropdown;

import React, { useState, useEffect } from "react";
import { X, Building } from "lucide-react";
import DistributorDropdown from "../DistributorDropDown";

import { useGetCuponDataMutation } from "../../store/services/getCuponCodeDetail";
import { useSelector } from "react-redux";
import { showToast } from "../Toast/showToast";


const DistributorSelectionModel = ({
  setDistributorData,
  onClose,
  onSelection,
  role,
}) => {
  const [selectedDistributor, setSelectedDistributor] = useState(null);
  const [selectedStockiest, setSelectedStockiest] = useState(null);



  const [getCuponCode, { isLoading }] = useGetCuponDataMutation();

  let qrCodeValue = useSelector((state) => state.qr.scannedQR);

 

  const getCouponData = async (result) => {
    let qrParam = result || qrCodeValue;
    try {
      const response = await getCuponCode({
        couponCode: qrParam,
        distributorId: selectedDistributor.id,
      }).unwrap();

      if (response.success) {
        showToast("success", "Success", response.message);
        onClose();
      } else {
        showToast("warning", "Alert !", response.message);
      }
    } catch (error) {
      showToast("error", "Error", "Error submitting form. Please try again.");
    }
  };



  const handleCloseModel = () => {
    if (!isLoading) {
      getCouponData();
    }
  };

  const handleSelectDistributor = (distributor) => {
    setSelectedDistributor(distributor);
    setDistributorData(distributor);
    onSelection();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl p-4 w-full max-w-md flex flex-col shadow-2xl h-[80%] transform scale-100 animate-in slide-in-from-bottom-4 duration-300 justify-between mx-auto">
        <div className="h-[100%]">
          <div>
            <div className="flex justify-between items-center mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {role == 5 ? "Choose Distributor" : "Super Stockiest" }
              </label>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200 rounded-full group"
              >
                <X className="w-6 h-6 group-hover:scale-110 transition-transform duration-200" />
              </button>
            </div>

            <DistributorDropdown
              onSelectDistributor={handleSelectDistributor}
              value={role == 5 ? selectedDistributor : selectedStockiest}
              placeholder={role == 5 ? "distributor" : "super stockiest"}
              className="w-full"
              isSearch={true}
              isOpened={true}
              role={role}
            />
          </div>

          {(selectedDistributor || selectedStockiest) ? (
            <div className="mt-10 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">
                {role == 5
                  ? "Selected Super Stockiest Details"
                  : "Selected Distributor Details:"}
              </h3>
              <div className="text-blue-800 space-y-1">
                <p>
                  <strong>Name:</strong> {selectedDistributor?.name}
                </p>
                <p>
                  <strong>Mobile Number:</strong>{" "}
                  {selectedDistributor?.mobileNo}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 mt-16 text-center text-gray-500">
              <Building size={24} className="mx-auto mb-2 text-gray-400" />
              <p className="text-sm">
                {role == 5
                  ? "Selected Super Stockiest to proceed"
                  : "Select distributor to proceed"}
              </p>
            </div>
          )}
        </div>

        {selectedDistributor && (
          <button
            disabled={isLoading}
            onClick={handleCloseModel}
            className="w-full bg-gradient-to-r from-gray-600 to-black text-white py-4 px-6 rounded-2xl font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 flex items-center justify-center group "
          >
            <span>{isLoading ? "Processing.." : "Proceed"}</span>
            {!isLoading && (
              <svg
                className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default DistributorSelectionModel;

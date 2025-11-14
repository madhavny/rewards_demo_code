import { useEffect, useState } from "react";
import { X, Search, Check, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import {
  factoryToSSStockOut,
  fetchCouponCodes,
  fetchCouponEndList,
  fetchCouponStartList,
  fetchDistributors,
  fetchFactoryAndSSList,
  fetchSSAsignedDist,
  fetchSSList,
  ssDistAssign,
  ssStockOutManual,
} from "../store/dashboardSlice";
import Select from "react-select";
import { showToast } from "./ShowToast";
const FactoryQrCodeStockout = ({
  isOpen,
  onClose,
  title,
  assignedDistributors = [],
}) => {
  const {
    loading,
    superStockistList,
    fetchCouponStartListData,
    fetchCouponEndListData,
    fetchFactoryAndSSListData,
    ssDistributors,
    couponCodes,
  } = useSelector((state) => state.dashboard);
  const dispatch = useDispatch();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCoupons, setSelectedCoupons] = useState([]);
  const [selectedDistributor, setSelectedDistributor] = useState({});
  const [selectedStockist, setSelectedStockist] = useState({});
  const [selectedStartCoupon, setSelectedStartCoupon] = useState({});
  const [selectedCouponEnd, setSelectedCouponEnd] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [ssID, setSSID] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  useEffect(() => {
    if (isOpen) {
      // dispatch(fetchSSList({ search: searchQuery }));
      dispatch(fetchFactoryAndSSList({ search: searchQuery }));
      setSearchQuery("");
    }
  }, [isOpen]);
  const searchCoupon = (value) => {
    setSearchQuery(value);
    dispatch(fetchCouponStartList({ search: value }));
  };

  const handleToggleCoupons = (couponCode) => {
    setSelectedCoupons((prev) => {
      if (prev.includes(couponCode)) {
        return prev.filter((c) => c !== couponCode);
      } else {
        return [...prev, couponCode];
      }
    });
  };

  const handleSave = () => {
    setShowConfirm(true);
  };
  const handleModelClose = () => {
    setSelectedStockist("");
    setSelectedStartCoupon("");
    setSelectedCouponEnd("");
    setShowConfirm(false);
    onClose();
  };
  const handleConfirmSave = async () => {
    let factoryId = fetchFactoryAndSSListData?.factory?.id;
    let ssId = selectedStockist.value;
    let couponStart = selectedStartCoupon.value;
    let couponEnd = selectedCouponEnd.value;

    const result = await dispatch(
      factoryToSSStockOut({ factoryId, ssId, couponStart, couponEnd })
    ).unwrap();
    if (result.success) {
      showToast("success", "Success", result.message);
      handleModelClose();
    } else {
      showToast("error", "Error", result.message);
    }
    setShowConfirm(false);
    onClose();
  };
  const handleSearchChange = (searchVlaue, type) => {
    if (searchVlaue == "") {
      return;
    }
    if (type == "stock") {
      dispatch(fetchFactoryAndSSList({ search: searchVlaue }));
    } else if (type == "couponStart") {
      dispatch(fetchCouponStartList({ search: searchVlaue }));
    } else if (type == "couponEnd") {
      dispatch(fetchCouponEndList({ search: searchVlaue,serial_no: selectedStartCoupon.value}));
    }
  };
  const handleStockist = (value) => {
    setSelectedStockist(value);
    let ssID = value.value;
    // dispatch(fetchSSAsignedDist({ ssID, search: searchQuery }));
    dispatch(fetchCouponStartList({ search: searchQuery }));
  };

  const handleStartCoupon = (value) => {
    setSelectedStartCoupon(value);
    dispatch(
      fetchCouponEndList({ serial_no: value.value, search: searchQuery })
    );
  };
  const handleCouponEndList = (value) => {
    setSelectedCouponEnd(value);
  };

  const getChanges = () => {
    const originalIds = assignedDistributors;
    const toAdd = selectedCoupons?.filter((id) => !originalIds.includes(id));
    const toRemove = originalIds.filter((id) => !selectedCoupons.includes(id));
    return { toAdd, toRemove };
  };

  const changes = getChanges();
  const hasChanges = changes.toAdd.length > 0 || changes.toRemove.length > 0;

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <Users className="w-5 h-5" />
                {title} Stock Out
              </h2>
            </div>
            <button
              onClick={() => handleModelClose()}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 ml-6 mr-6 mb-4">
            <div>
              <label className="text-gray-400 text-sm">Factory Name</label>
              <div className="w-full border py-1.5 font-bold border-1 border-gray-300 rounded-md items-center pl-4 flex">
                <p className="text-gray-400">
                  {fetchFactoryAndSSListData?.factory?.name} -{" "}
                  {fetchFactoryAndSSListData?.factory?.uniqueId}
                </p>
              </div>
            </div>
            <div className="relative w-full">
              <label className="text-gray-400 text-sm">
                Select Super Stockist
              </label>
              <Select
                value={selectedStockist || ""}
                onChange={(option) => handleStockist(option)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onInputChange={(e) => handleSearchChange(e, "stock")}
                options={fetchFactoryAndSSListData?.result?.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${s.uniqueId})`,
                }))}
                placeholder="Select Super Stockist"
                isSearchable
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 ml-6 mr-6 mb-4">
            <div className="relative w-full">
              <label className="text-gray-400 text-sm">
                Select Coupon Codes Start Range
              </label>

              <Select
                value={selectedStartCoupon || null}
                onChange={(option) => handleStartCoupon(option)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onInputChange={(e) => handleSearchChange(e, "couponStart")}
                options={fetchCouponStartListData?.map((s) => ({
                  value: s.serial_no,
                  label: `${s.serial_no}`,
                }))}
                placeholder="Coupon Codes Start Range"
                isSearchable
                styles={{
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999, // High z-index for dropdown menu
                  }),
                  menuPortal: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
                menuPortalTarget={document.body} // Render menu in portal
              />
            </div>

            <div className="relative w-full">
               <label className="text-gray-400 text-sm">
                Select Coupon Codes End Range
              </label>
              <Select
                value={selectedCouponEnd || null}
                onChange={(option) => handleCouponEndList(option)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onInputChange={(e) => handleSearchChange(e, "couponEnd")}
                options={fetchCouponEndListData?.map((s) => ({
                  value: s.serial_no,
                  label: `${s.serial_no}`,
                }))}
                placeholder="Coupon Codes End Range"
                isSearchable
                styles={{
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                  menuPortal: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                }}
                menuPortalTarget={document.body}
              />
            </div>
          </div>
          {/* <div className="grid grid-cols-2">
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="px-6 py-4 border-b space-y-3">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search by code, serial no ..."
                    value={searchQuery}
                    onChange={(e) => searchCoupon(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : couponCodes?.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">
                      {searchQuery
                        ? "No distributors found"
                        : "No distributors available"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {couponCodes?.map((items) => {
                      const isSelected = selectedCoupons.includes(
                        items.couponCode
                      );
                      return (
                        <div
                          key={items.id}
                          onClick={() => handleToggleCoupons(items.couponCode)}
                          className={`
                        flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-all
                        ${
                          isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300 bg-white"
                        }
                      `}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div
                              className={`
                            w-5 h-5 rounded border-2 flex items-center justify-center transition-colors
                            ${
                              isSelected
                                ? "bg-blue-600 border-blue-600"
                                : "border-gray-300"
                            }
                          `}
                            >
                              {isSelected && (
                                <Check className="w-3 h-3 text-white" />
                              )}
                            </div>

                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-medium text-gray-900">
                                  {items.couponCode}
                                </h3>
                              </div>
                              <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                <span>Serial no. : {items.serial_no}</span>
                                <span>
                                  Product Detail : {items.productDetail}
                                </span>
                              </div>
                            </div>
                          </div>

                          {items.totalStockOut !== undefined && (
                            <div className="text-right ml-4">
                              <div className="text-xs text-gray-500">
                                Stock Out
                              </div>
                              <div className="text-sm font-medium text-gray-900">
                                {items.totalStockOut.toLocaleString()}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div> */}
          {/* Footer */}
          <div className="px-6 py-4 border-t bg-gray-50 rounded-b-lg">
            <div className="flex justify-end gap-3">
              <button
                onClick={() => handleModelClose()}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                // disabled={!hasChanges || loading}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Confirm Changes</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to stock out ?
            </p>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleModelClose()}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                disabled={loading}
                onClick={handleConfirmSave}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700  disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Please wait..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FactoryQrCodeStockout;

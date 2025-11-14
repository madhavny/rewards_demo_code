import { useEffect, useState } from "react";
import { X, Search, Check, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import {
  fetchCouponCodes,
  fetchDistributors,
  fetchSSAsignedDist,
  fetchSSList,
  ssDistAssign,
  ssStockOutManual,
} from "../store/dashboardSlice";
import Select from "react-select";
import { showToast } from "./ShowToast";
const QrCodeStockout = ({
  isOpen,
  onClose,
  title,
  assignedDistributors = [],
}) => {
  const { loading, superStockistList, ssDistributors, couponCodes } =
    useSelector((state) => state.dashboard);
  const dispatch = useDispatch();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCoupons, setSelectedCoupons] = useState([]);
  const [selectedDistributor, setSelectedDistributor] = useState({});
  const [selectedStockist, setSelectedStockist] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  const [ssID, setSSID] = useState("");

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchSSList({ search: searchQuery }));
      dispatch(fetchCouponCodes({ search: searchQuery }));
      setSearchQuery("");
    }
  }, [isOpen]);
  const searchCoupon = (value) => {
    setSearchQuery(value);
    dispatch(fetchCouponCodes({ search: value }));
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
const handleModelClose = () =>{
    setSelectedStockist("")
    setSelectedDistributor("")
    setSelectedCoupons([])
    setShowConfirm(false);
    onClose()
}
  const handleConfirmSave = async () => {
    let ssId = selectedStockist.value
    let distId = selectedDistributor.value
    let couponCodes = selectedCoupons
    const result = await dispatch(
      ssStockOutManual({ couponCodes,ssId ,distId})
    ).unwrap();
    if (result.success) {
      showToast("success", "Success", result.message);
      handleModelClose()
    } else {
      showToast("error", "Error", result.message);
    }
    setShowConfirm(false);
    onClose();
  };
  const handleSearchChange = (searchVlaue, type) => {
    if (type == "stock") {
      dispatch(fetchSSList({ search: searchVlaue }));
    } else if(type == "dist") {
        let ssID = selectedStockist.value
      dispatch(fetchSSAsignedDist({ ssID, search: searchVlaue }));
    }
  };
  const handleStockist = (value) => {
    
    setSelectedStockist(value);
    let ssID = value.value
    dispatch(fetchSSAsignedDist({ ssID, search: searchQuery }));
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
              onClick={()=> handleModelClose()}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 m-6">
          
            <Select
              value={selectedStockist || ""}
              onChange={(option) => handleStockist(option)}
              onInputChange={(e) => handleSearchChange(e, "stock")}
              options={superStockistList?.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.uniqueId})`,
              }))}
              placeholder="Select Super Stockist"
              isSearchable
            />

            {selectedStockist != "" && (
              <Select
                value={selectedDistributor || ""}
                onChange={(option) => setSelectedDistributor(option)}
                onInputChange={(e) => handleSearchChange(e, "dist")}
                options={ssDistributors?.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${s.uniqueId})`,
                }))}
                placeholder="Select Distributor"
                isSearchable
              />
            )}
          </div>
          {/* Search and Select All */}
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

            {/* <div className="flex items-center justify-between">
              <button
                onClick={handleSelectAll}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {selectedCoupons.length === distributors?.data.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
              <span className="text-sm text-gray-600">
                {selectedCoupons.length} of {distributors?.data.length}{" "}
                selected
              </span>
            </div> */}
          </div>

          {/* Distributors List */}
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
                  const isSelected = selectedCoupons.includes(items.couponCode);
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
                            <span>Product Detail : {items.productDetail}</span>
                          </div>
                        </div>
                      </div>

                      {items.totalStockOut !== undefined && (
                        <div className="text-right ml-4">
                          <div className="text-xs text-gray-500">Stock Out</div>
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
                disabled={!hasChanges || loading}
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
              Are you sure you want to stock out from {selectedStockist.label} to distributor {selectedDistributor.label} ?
            </p>
           

            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleModelClose()}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default QrCodeStockout;

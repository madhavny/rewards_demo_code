import { useEffect, useState } from "react";
import { X, Search, Check, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import { fetchDistributors, ssDistAssign } from "../store/dashboardSlice";
import { showToast } from "./ShowToast";
const DistributorAssignmentModal = ({
  isOpen,
  onClose,
  userId,
  userName,
  assignedDistributors = [],
}) => {
  const { loading, distributors } = useSelector((state) => state.dashboard);
  const dispatch = useDispatch();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistributors, setSelectedDistributors] = useState([]);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchDistributors({ search: searchQuery }));
      // Initialize with already assigned distributors
      setSelectedDistributors(assignedDistributors);
      setSearchQuery("");
    }
  }, [isOpen, assignedDistributors]);
  const searchDistributors = (value) => {
   
    setSearchQuery(value);
    dispatch(fetchDistributors({ search: value }));
  };
  //   const filteredDistributors = distributors.filter((distributor) => {
  //     const searchLower = searchQuery.toLowerCase();
  //     return (
  //       distributor.name?.toLowerCase().includes(searchLower) ||
  //       distributor.mobileNo?.toLowerCase().includes(searchLower) ||
  //       distributor.id?.toString().includes(searchLower)
  //     );
  //   });

  const handleToggleDistributor = (distributorId) => {
    setSelectedDistributors((prev) => {
      if (prev.includes(distributorId)) {
        return prev.filter((id) => id !== distributorId);
      } else {
        return [...prev, distributorId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedDistributors.length === distributors?.data.length) {
      setSelectedDistributors([]);
    } else {
      setSelectedDistributors(distributors?.data.map((d) => d.id));
    }
  };

  const handleSave = () => {
    setShowConfirm(true);
  };

  const handleConfirmSave = async () => {
    console.log(selectedDistributors,"this is selectedDistributors")
   const result = await dispatch(ssDistAssign({ userId, distId: selectedDistributors })).unwrap();
    if(result.success){
      showToast('success',"Success",result.message)
    }else{
      showToast('error',"Error",result.message)
    }
    setShowConfirm(false);
    onClose();
  };

  const getChanges = () => {
    const originalIds = assignedDistributors;
    const toAdd = selectedDistributors.filter(
      (id) => !originalIds.includes(id)
    );
    const toRemove = originalIds.filter(
      (id) => !selectedDistributors.includes(id)
    );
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
                Assign Distributors
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Managing distributors for:{" "}
                <span className="font-medium">{userName}</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Search and Select All */}
          <div className="px-6 py-4 border-b space-y-3">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by name, phone, or ID..."
                value={searchQuery}
                onChange={(e) => searchDistributors(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={handleSelectAll}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {selectedDistributors.length === distributors?.data.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
              <span className="text-sm text-gray-600">
                {selectedDistributors.length} of {distributors?.data.length}{" "}
                selected
              </span>
            </div>
          </div>

          {/* Distributors List */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : distributors?.data.length === 0 ? (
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
                {distributors?.data.map((distributor) => {
                  const isSelected = selectedDistributors.includes(
                    distributor.id
                  );
    
                  const wasOriginallyAssigned = assignedDistributors.some(
                    (d) => d.id === distributor.id
                  );
                  const isNewlyAdded = isSelected && !wasOriginallyAssigned;
                  const isNewlyRemoved = !isSelected && wasOriginallyAssigned;


                  return (
                    <div
                      key={distributor.id}
                      onClick={() => handleToggleDistributor(distributor.id)}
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
                              {distributor.name || distributor.mobileNo}
                            </h3>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                            <span>ID: {distributor.id}</span>
                            <span>•</span>
                            <span>{distributor.mobileNo}</span>
                            {distributor.location && (
                              <>
                                <span>•</span>
                                <span>{distributor.location}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {distributor.totalStockOut !== undefined && (
                        <div className="text-right ml-4">
                          <div className="text-xs text-gray-500">Stock Out</div>
                          <div className="text-sm font-medium text-gray-900">
                            {distributor.totalStockOut.toLocaleString()}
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
                onClick={onClose}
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
              Are you sure you want to update distributor assignments for{" "}
              <span className="font-medium">{userName}</span>?
            </p>
            {/* 
            {changes.toAdd.length > 0 && (
              <div className="mb-2 text-sm text-green-700">
                ✓ Assigning {changes.toAdd.length} distributor(s)
              </div>
            )}
            {changes.toRemove.length > 0 && (
              <div className="mb-4 text-sm text-red-700">
                ✗ Unassigning {changes.toRemove.length} distributor(s)
              </div>
            )} */}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowConfirm(false)}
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

export default DistributorAssignmentModal;

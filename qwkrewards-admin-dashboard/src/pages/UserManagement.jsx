import { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchUserManagement,
  updateUserStatus,
  updateAltNumbers,
  fetchDistributors,
  assignDistributors,
  updateUpiId,
} from "../store/dashboardSlice";
import { Search, Users, Edit, Plus, Save } from "lucide-react";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import DistributorAssignmentModal from "../components/DistributorAssignmentModal";
import AddForm from "../components/AddForm";
import { showToast } from "@/components/ShowToast";

const StatusDropdown = ({
  title = "Edit",
  id,
  mobileNumbers = "",
  onAddNumber,
  onRemoveNumber,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [newNumber, setNewNumber] = useState("");
  const [numbersArray, setNumbersArray] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const parsed = mobileNumbers
      .split(",")
      .map((n) => n.trim())
      .filter((n) => n);
    setNumbersArray(parsed);
  }, [mobileNumbers]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleConfirm = (action) => {
    if (action === "continue" && pendingAction) {
      const { type, number } = pendingAction;

      if (type === "add") {
        onAddNumber(id, number, () => {
          setNewNumber("");
          setIsOpen(false);
        });
      } else if (type === "remove") {
        onRemoveNumber(id, number, () => {});
      }
    }
    setShowConfirm(false);
    setPendingAction(null);
  };

  const handleAddNumber = () => {
    const trimmedNumber = newNumber.trim();
    if (trimmedNumber && /^\d{10}$/.test(trimmedNumber)) {
      if (numbersArray.includes(trimmedNumber)) {
        alert("This number already exists");
        return;
      }
      setPendingAction({ type: "add", number: trimmedNumber });
      setShowConfirm(true);
    } else if (trimmedNumber) {
      alert("Please enter a valid 10-digit mobile number");
    }
  };

  const handleRemoveNumber = (number) => {
    setPendingAction({ type: "remove", number });
    setShowConfirm(true);
  };

  const filteredNumbers = numbersArray.filter((number) =>
    number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen((p) => !p)}
        className="flex cursor-pointer text-blue-600 mt-1 text-xs hover:underline"
      >
        <Edit className="w-4 h-4" />
      </button>
      {isOpen && (
        <div className="absolute bg-white border right-0 mt-1 border-gray-300 rounded-md shadow-lg z-50 w-64">
          <div className="p-2 border-b">
            <input
              type="text"
              placeholder="Search numbers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:border-blue-500"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="max-h-48 overflow-y-auto">
            {filteredNumbers.length > 0 ? (
              filteredNumbers.map((number, index) => (
                <div
                  key={index}
                  className="py-1 px-3 flex items-center justify-between hover:bg-gray-100"
                >
                  <span className="text-sm text-gray-900">{number}</span>
                  <button
                    onClick={() => handleRemoveNumber(number)}
                    className="text-red-500 hover:text-red-700 font-bold text-lg leading-none"
                  >
                    −
                  </button>
                </div>
              ))
            ) : (
              <div className="py-2 px-3 text-sm text-gray-500">
                No numbers found
              </div>
            )}
          </div>

          <div className="p-2 border-t flex items-center gap-1">
            <input
              type="text"
              placeholder="Add new number..."
              value={newNumber}
              onChange={(e) =>
                setNewNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleAddNumber();
                }
              }}
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:border-blue-500"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={handleAddNumber}
              className="text-green-600 hover:text-green-700 font-bold text-xl leading-none px-2"
            >
              +
            </button>
          </div>
        </div>
      )}

      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Are You Sure?</h3>
            <p className="text-gray-600 mb-4">
              {pendingAction?.type === "add"
                ? `You want to add number "${pendingAction?.number}"?`
                : `You want to remove number "${pendingAction?.number}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleConfirm("cancel")}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirm("continue")}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function UserManagement() {
  const [tab, setTab] = useState("1");
  const dispatch = useDispatch();
  const [refresh, setRefresh] = useState(false);
  const [openFormModal, setOpenFormModal] = useState(false);
  const [editableIndex, setEditableIndex] = useState(null);
  const [tempUpi, setTempUpi] = useState("");
  const { users, loading, distributors } = useSelector(
    (state) => state.dashboard
  );

  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    type: "1",
    status: "",
    search: "",
  });

  const [distributorModal, setDistributorModal] = useState({
    isOpen: false,
    userId: null,
    userName: "",
    assignedDistributors: [],
  });

  useEffect(() => {
    dispatch(fetchUserManagement(filters));
  }, [dispatch, filters, refresh]);

  const handleFilterChange = (key, value) => {
    setEditableIndex(null);
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key !== "page" && { page: 1 }),
    }));
  };

  const handleTabChange = (event, newValue) => {
    setTab(newValue);
    handleFilterChange("type", newValue);
  };

  const handleStatusUpdate = async (userId, newStatus) => {
    if (
      window.confirm(
        `Are you sure you want to ${
          newStatus === 1 ? "approve" : newStatus === 2 ? "reject" : "suspend"
        } this user?`
      )
    ) {
      await dispatch(updateUserStatus({ userId, status: newStatus }));
      dispatch(fetchUserManagement(filters));
    }
  };

  const handleAddNumber = async (userId, number, callback) => {
    try {
      const user = users.data?.find((u) => u.id === userId);
      if (!user) return;

      const currentNumbers = user.supportContactNo
        ? user.supportContactNo
            .split(",")
            .map((n) => n.trim())
            .filter((n) => n)
        : [];

      const updatedNumbers = [...currentNumbers, number];
      const finalNumbers = updatedNumbers.join(",");

      await dispatch(
        updateAltNumbers({ userId, supportContactNo: finalNumbers })
      );
      await dispatch(fetchUserManagement(filters));

      callback();
    } catch (error) {
      alert("Failed to add number. Please try again.");
    }
  };

  const handleRemoveNumber = async (userId, number, callback) => {
    try {
      const user = users.data?.find((u) => u.id === userId);
      if (!user) return;

      const currentNumbers = user.supportContactNo
        ? user.supportContactNo
            .split(",")
            .map((n) => n.trim())
            .filter((n) => n)
        : [];

      const updatedNumbers = currentNumbers.filter((n) => n !== number);
      const finalNumbers = updatedNumbers.join(",");

      await dispatch(
        updateAltNumbers({ userId, supportContactNo: finalNumbers })
      );
      await dispatch(fetchUserManagement(filters));

      callback();
    } catch (error) {
      alert("Failed to remove number. Please try again.");
    }
  };

  const handleOpenDistributorModal = (user) => {
    setDistributorModal({
      isOpen: true,
      userId: user.id,
      userName: user.name || user.mobileNo,
      assignedDistributors: user.ssAssignedDistIds || [],
    });
  };

  const handleAssignDistributors = async (userId, selectedDistributorIds) => {
    try {
      await dispatch(
        assignDistributors({ userId, distributorIds: selectedDistributorIds })
      );
      await dispatch(fetchUserManagement(filters));
      setDistributorModal({
        isOpen: false,
        userId: null,
        userName: "",
        assignedDistributors: [],
      });
    } catch (error) {
      alert("Failed to assign distributors. Please try again.");
    }
  };

  const userTypes = {
    5: "Super Stockist",
    1: "Distributor",
    3: "Retailer",
    7: "Factory",
  };

  const statusBadge = (status) => {
    const badges = {
      Pending: {
        bg: "bg-yellow-100",
        text: "text-yellow-800",
        label: "Pending",
      },
      Approved: {
        bg: "bg-green-100",
        text: "text-green-800",
        label: "Approved",
      },
      Active: { bg: "bg-green-100", text: "text-green-800", label: "Active" },
      Rejected: { bg: "bg-red-100", text: "text-red-800", label: "Rejected" },
      Suspended: {
        bg: "bg-gray-100",
        text: "text-gray-800",
        label: "Suspended",
      },
    };
    const badge = badges[status] || {
      bg: "bg-gray-100",
      text: "text-gray-800",
      label: status || "Unknown",
    };
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}
      >
        {badge.label}
      </span>
    );
  };

  const handleUpiUpdate = async (id) => {
    setEditableIndex(null);
    const result = await dispatch(
      updateUpiId({ id: id, upiId: tempUpi })
    ).unwrap();
    if (result.success) {
      console.log('inside the console')
      showToast("success", "Success", result.message);
      setRefresh(!refresh);
    } else {
      showToast("error", "Error", result.message);
    }
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
        <p className="text-gray-600 mt-2">
          Manage all users in the QWK Rewards system
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <Tabs
            value={tab}
            onChange={handleTabChange}
            textColor="green"
            indicatorColor="green"
            aria-label="secondary tabs example"
            sx={{
              "& .MuiTab-root": {
                textTransform: "none",
                borderRadius: "8px",
                mx: 0.5,
                transition: "0.3s",
                fontSize: "0.8rem",
                fontWeight: "bold",
              },
              "& .Mui-selected": {
                backgroundColor: "#314158",
                color: "#fff !important",
              },
            }}
          >
            {Object.entries(userTypes)?.map(([value, label]) => (
              <Tab key={value} value={value} label={label} />
            ))}
          </Tabs>

          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by name, phone..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          {(filters.type == 1 || filters.type == 5) && (
            <button
              className="bg-blue-800 rounded-lg shadow-lg hover:bg-blue-700 items-center justify-center py-2 pl-2 flex flex-row gap-2"
              onClick={() => setOpenFormModal(true)}
            >
              <div>
                <p className="text-sm whitespace-nowrap font-medium text-stone-100">
                  Add {filters.type == 1 ? "Distributor" : "S.S Stockiest"}
                </p>
              </div>
              <Plus className="h-6 w-6 pr-2 font-bold text-gray-100" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* <select
            value={filters.type}
            onChange={(e) => handleFilterChange("type", e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">All Types</option>
            {Object.entries(userTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select> */}

          {/* <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">All Status</option>
            <option value="0">Pending</option>
            <option value="1">Active</option>
            <option value="2">Rejected</option>
            <option value="3">Suspended</option>
          </select> */}

          {/* <select
            value={filters.limit}
            onChange={(e) =>
              handleFilterChange("limit", parseInt(e.target.value))
            }
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="10">10 per page</option>
            <option value="20">20 per page</option>
            <option value="50">50 per page</option>
            <option value="100">100 per page</option>
          </select> */}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User Id
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User Info.
                    </th>

                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>

                    {filters.type != 3 && (
                      <>
                        {filters.type != 7 && (
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Stock In
                          </th>
                        )}
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Stock Out
                        </th>
                      </>
                    )}
                    {filters.type == 3 && (
                      <>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Scans
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Payouts
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          UPI Id.
                        </th>
                      </>
                    )}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Joined
                    </th>
                    {filters.type == 5 && (
                      <>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Distributors
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Alt Numbers
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.data?.map((user, index) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          <Link
                            to={String(user.id)}
                            state={{ user: user.id }}
                            className="flex items-center gap-1 text-blue-600 hover:underline"
                          >
                            {user.uniqueId || "N/A"}
                          </Link>
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {user.name || user.mobileNo}
                          </div>
                          <div className="text-xs text-gray-500">
                            {user.mobileNo}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {user.influencerType || "N/A"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {user.mobileNo}
                        </div>
                      </td>
                      {filters.type != 3 && (
                        <>
                          {filters.type != 7 && (
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm font-medium text-green-600">
                                {(user.totalStockIn || 0).toLocaleString()}
                              </span>
                            </td>
                          )}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-medium text-red-600">
                              {(user.totalStockOut || 0).toLocaleString()}
                            </span>
                          </td>
                        </>
                      )}
                      {filters.type == 3 && (
                        <>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">
                              {(user.totalScan || 0).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-medium text-green-600">
                              ₹{(user.totalEarnings || 0).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="w-full flex items-center">
                              <input
                                type="text"
                                placeholder="..."
                                disabled={editableIndex !== index}
                                value={
                                  editableIndex === index ? tempUpi : user.upiId
                                }
                                onChange={(e) => setTempUpi(e.target.value)}
                                className="w-100 border-0 px-2 py-1  rounded text-sm focus:outline-none focus:border-blue-500"
                                onClick={(e) => e.stopPropagation()}
                              />
                              {editableIndex !== index ? (
                                <Edit
                                  onClick={() => {
                                    setEditableIndex(index);
                                    setTempUpi(user.upiId);
                                  }}
                                  className="w-4 h-4 cursor-pointer text-blue-700 fill-blue-50"
                                />
                              ) : (
                                <Save
                                  onClick={() => handleUpiUpdate(user.id)}
                                  className="w-4 h-4 cursor-pointer text-green-700 fill-green-50"
                                />
                              )}
                            </div>
                          </td>
                        </>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {statusBadge(user.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.dateCreated
                          ? format(new Date(user.dateCreated), "MMM dd, yyyy")
                          : "N/A"}
                      </td>
                      {filters.type == 5 && (
                        <>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex flex-col gap-2">
                              <button
                                onClick={() => handleOpenDistributorModal(user)}
                                className="flex items-center justify-between px-3 py-2 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors"
                              >
                                <div className="flex gap-2">
                                  <Users className="w-4 h-4" />
                                  <span className="text-xs font-medium">
                                    {user.ssAssignedDistInfo?.length || 0}{" "}
                                    Assigned
                                  </span>
                                </div>
                                <Edit className="w-4 h-4" />
                              </button>
                              {user.ssAssignedDistInfo?.length > 0 && (
                                <div className="text-xs text-gray-500 px-2">
                                  {user.ssAssignedDistInfo
                                    .slice(0, 2)
                                    .map((d, i) => (
                                      <div key={i} className="truncate">
                                        • {d.name || d.mobileNo}
                                      </div>
                                    ))}
                                  {user.ssAssignedDistInfo.length > 2 && (
                                    <div className="text-blue-600 font-medium">
                                      +{user.ssAssignedDistInfo.length - 2} more
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex flex-1 flex-col px-4 py-2 bg-gray-50 min-w-[150px] rounded-md">
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600 text-md">
                                  Alternative Numbers
                                </span>
                                <StatusDropdown
                                  title="Manage"
                                  id={user?.id}
                                  mobileNumbers={user.supportContactNo || ""}
                                  onAddNumber={handleAddNumber}
                                  onRemoveNumber={handleRemoveNumber}
                                />
                              </div>
                              <span className="line-clamp-1 text-gray-600 text-xs ">
                                {user.supportContactNo
                                  ? user.supportContactNo
                                  : "---"}
                              </span>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {users.pagination && (
              <div className="bg-white px-6 py-4 border-t flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing{" "}
                  {(users.pagination.page - 1) * users.pagination.limit + 1} to{" "}
                  {Math.min(
                    users.pagination.page * users.pagination.limit,
                    users.pagination.total
                  )}{" "}
                  of {users.pagination.total} users
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleFilterChange("page", filters.page - 1)}
                    disabled={filters.page === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handleFilterChange("page", filters.page + 1)}
                    disabled={filters.page >= users.pagination.pages}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <AddForm
        isOpen={openFormModal}
        onClose={() => {
          setOpenFormModal(false);
          setRefresh(!refresh);
        }}
        title={filters.type == 1 ? "Distributor" : "S.S Stockiest"}
        type={filters.type}
      />
      <DistributorAssignmentModal
        isOpen={distributorModal.isOpen}
        onClose={() => {
          setDistributorModal({
            isOpen: false,
            userId: null,
            userName: "",
            assignedDistributors: [],
          }),
            setRefresh(!refresh);
        }}
        userId={distributorModal.userId}
        userName={distributorModal.userName}
        assignedDistributors={distributorModal.assignedDistributors}
        allDistributors={distributors?.data || []}
        onAssign={handleAssignDistributors}
        loading={loading}
      />
    </div>
  );
}

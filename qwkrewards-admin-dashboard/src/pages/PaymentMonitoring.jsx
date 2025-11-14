import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchPaymentMonitoring,
  resetAllFailedPayments,
  resetFailedPayments,
} from "../store/dashboardSlice";
import { format } from "date-fns";
import {
  Download,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCcwDot,
  RefreshCcwDotIcon,
  RefreshCcw,
} from "lucide-react";
import FileUploadExport from "../components/UploaderModal";
import { showToast } from "../components/ShowToast";

export default function PaymentMonitoring() {
  const dispatch = useDispatch();
  const { payments, loading } = useSelector((state) => state.dashboard);
  const [refresh, setRefresh] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    status: "",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    dispatch(fetchPaymentMonitoring(filters));
  }, [dispatch, filters, refresh]);


  const resetAllPaymentsHandler = async () => {
    const result = await dispatch(
      resetAllFailedPayments({filter:''})
    ).unwrap();
    if (result.success) {
      setRefresh(!refresh);
      showToast("success", "Success", result.message);
    }else{
      showToast("error", "Error", result.message);
    }
  };
  
  const handleConfirmSave = async () => {
    resetAllPaymentsHandler()
    setShowConfirm(false)
  }

  const handleModelClose = () => {
    setShowConfirm(false)
  }
    
  //   {
  //   dispatch(resetAllFailedPayments());
  // }

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      // Only reset to page 1 if changing filters other than page
      ...(key !== "page" && { page: 1 }),
    }));
  };
  const resetPayments = async (data) => {
    const result = await dispatch(
      resetFailedPayments({
        couponCode: data.couponCode,
        infId: data.infId,
        amount: data.amount,
      })
    ).unwrap();
    console.log(result,"this is result")
    if (result.success) {
      setRefresh(!refresh);
      showToast("success", "Success", result.message);
    }else{
      showToast("error", "Error", result.message);
    }
  };
  const statusConfig = {
    success: {
      icon: CheckCircle,
      bg: "bg-green-100",
      text: "text-green-800",
      label: "Success",
    },
    pending: {
      icon: Clock,
      bg: "bg-yellow-100",
      text: "text-yellow-800",
      label: "Pending",
    },
    failed: {
      icon: XCircle,
      bg: "bg-red-100",
      text: "text-red-800",
      label: "Failed",
    },
    processing: {
      icon: AlertCircle,
      bg: "bg-blue-100",
      text: "text-blue-800",
      label: "Processing",
    },
  };

  const getStatusBadge = (data) => {
    const config = statusConfig[data?.status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <div className="flex flex-row  items-center gap-2">
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}
        >
          <Icon className="w-3 h-3 mr-1" />
          {config.label}
        </span>
        {data?.status == "failed" && (
          <RefreshCcw
            onClick={() => resetPayments(data)}
            className="w-4 h-4 stroke-blue-700 font-bold cursor-pointer hover:stroke-blue-900 transition-all"
          />
        )}
      </div>
    );
  };

  const exportToCSV = () => {
    // Create CSV from payments data
    const headers = [
      "Transaction ID",
      "Customer",
      "Amount",
      "Status",
      "UPI ID",
      "Date",
    ];
    const rows = payments.data.map((payment) => [
      payment.txnid,
      payment.customerName,
      payment.amount,
      payment.status,
      payment.upiId,
      payment.dateCreated
        ? format(new Date(payment.dateCreated), "yyyy-MM-dd HH:mm:ss")
        : "N/A",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payments_${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 items-center">
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">
            Payment Monitoring
          </h1>
          <p className="text-gray-600 mt-2">
            Track all payment transactions and their status
          </p>
        </div>
     
        <div className="flex-row gap-2 flex">
          <FileUploadExport type={"Stock Ledger"} />
          <FileUploadExport type={"Payment Ledger"} />
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 col-span-2 md:grid-cols-4 gap-4">
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">All Status</option>
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
          </select>



          <select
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
          </select>
        </div>
          <button onClick={()=>setShowConfirm(true)} className="rounded-md ml-auto bg-red-500 px-2 text-white">Reset Failed Payments</button>
      </div>

      {/* Payments Table */}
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
                      Transaction ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      UPI ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Serial No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {payments.data?.map((payment) => (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-mono text-gray-900">
                          {payment.txnid}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {payment.customerName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {payment.customerCode}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-gray-900">
                          ₹{payment.amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {payment.upiId}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {payment.serial_no}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(payment)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {payment.dateCreated
                          ? format(
                              new Date(payment.dateCreated),
                              "MMM dd, yyyy HH:mm"
                            )
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {payments.pagination && (
              <div className="bg-white px-6 py-4 border-t flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing{" "}
                  {(payments.pagination.page - 1) * payments.pagination.limit +
                    1}{" "}
                  to{" "}
                  {Math.min(
                    payments.pagination.page * payments.pagination.limit,
                    payments.pagination.total
                  )}{" "}
                  of {payments.pagination.total} payments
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
                    disabled={filters.page >= payments.pagination.pages}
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

      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Are you sure?</h3>
            <p className="text-gray-600 mb-4">
              You want to reset all payments ?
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
                {loading ? 'Please wait...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

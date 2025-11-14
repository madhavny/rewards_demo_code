import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDashboardOverview, fetchAnalytics } from '../store/dashboardSlice';
import StatCard from '../components/StatCard';
import RecentActivity from '../components/RecentActivity';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, subDays } from 'date-fns';
import {
  Users, DollarSign, QrCode, TrendingUp,
  Package, ShoppingCart, AlertCircle
} from 'lucide-react';
import FileUploadExport from '../components/UploaderModal';

export default function Overview() {
  const dispatch = useDispatch();
  const { overview, analytics, loading, error } = useSelector(state => state.dashboard);

  const [dateRange] = useState({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    groupBy: 'day',
  });

  useEffect(() => {
    dispatch(fetchDashboardOverview());
    dispatch(fetchAnalytics(dateRange));

    // Auto-refresh every 60 seconds
    const interval = setInterval(() => {
      dispatch(fetchDashboardOverview());
      dispatch(fetchAnalytics(dateRange));
    }, 60000);

    return () => clearInterval(interval);
  }, [dispatch, dateRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-red-600">Error loading dashboard: {error}</div>
      </div>
    );
  }

  const summary = overview?.summary || {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600 mt-2">Dashboard</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={summary.users?.total || 0}
          subtitle={`${summary.users?.activeToday || 0} active today`}
          icon={Users}
          trend="+5.2%"
          trendUp={true}
        />

        <StatCard
          title="Total Payouts"
          value={`₹${(summary.payouts?.totalAmount || 0).toLocaleString()}`}
          subtitle={`₹${(summary.payouts?.todayAmount || 0).toLocaleString()} today`}
          icon={DollarSign}
          trend="+12.3%"
          trendUp={true}
        />

        <StatCard
          title="Total Scans"
          value={summary.coupons?.scanned || 0}
          subtitle={`${summary.coupons?.scannedToday || 0} today`}
          icon={QrCode}
          trend="+8.1%"
          trendUp={true}
        />

        <StatCard
          title="Scan Rate"
          value={`${summary.coupons?.scanRate || 0}%`}
          subtitle={`${summary.coupons?.remaining || 0} remaining`}
          icon={TrendingUp}
          trend="+2.4%"
          trendUp={true}
        />
      </div>

   
      {/* QR Code Statistics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">QR Code Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-primary-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Total QR Codes</p>
            <p className="text-2xl font-bold text-primary-600">{summary.coupons?.total || 0}</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Scanned</p>
            <p className="text-2xl font-bold text-green-600">{summary.coupons?.scanned || 0}</p>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Remaining</p>
            <p className="text-2xl font-bold text-orange-600">{summary.coupons?.remaining || 0}</p>
          </div>
          <div className="text-center p-4 bg-accent-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Scan Rate</p>
            <p className="text-2xl font-bold text-accent-600">{summary.coupons?.scanRate || 0}%</p>
          </div>
        </div>
      </div>

      {/* User Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Users by Type</h3>
          <div className="space-y-3">
            {Object.entries(summary.users?.byType || {}).map(([type, count]) => (
              <div key={type} className="flex justify-between items-center">
                <span className="text-gray-600">{type}</span>
                <span className="font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Stock Movement</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 flex items-center">
                <Package className="w-4 h-4 mr-2" />
                Stock In
              </span>
              <span className="font-semibold">{summary.stock?.totalIn || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 flex items-center">
                <ShoppingCart className="w-4 h-4 mr-2" />
                Stock Out
              </span>
              <span className="font-semibold">{summary.stock?.totalOut || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 flex items-center">
                <QrCode className="w-4 h-4 mr-2" />
                Total Scans
              </span>
              <span className="font-semibold">{summary.stock?.totalScans || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Transactions</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total</span>
              <span className="font-semibold">{summary.transactions?.total || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Today</span>
              <span className="font-semibold">{summary.transactions?.today || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-red-600 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                Failed
              </span>
              <span className="font-semibold text-red-600">{summary.transactions?.failed || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Payouts Trend (Last 30 Days)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={analytics?.timeSeries || []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
            <Legend />
            <Line type="monotone" dataKey="earnings" stroke="#004CAC" strokeWidth={2} name="Payouts" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Scans & Users Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Daily Scans</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={analytics?.timeSeries || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="scans" fill="#004CAC" name="Scans" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">New Users by Type</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={analytics?.timeSeries || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="newUsersDistributor" stroke="#004CAC" strokeWidth={2} name="Distributor" />
              <Line type="monotone" dataKey="newUsersRetailer" stroke="#3387d6" strokeWidth={2} name="Retailer" />
              <Line type="monotone" dataKey="newUsersSuperStockist" stroke="#ffa733" strokeWidth={2} name="Super Stockist" />
              <Line type="monotone" dataKey="newUsersFactory" stroke="#FFA000" strokeWidth={2} name="Factory" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <RecentActivity
        transactions={overview?.recentActivity?.transactions || []}
        users={overview?.recentActivity?.users || []}
      />
    </div>
  );
}

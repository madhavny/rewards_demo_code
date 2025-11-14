import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSystemHealth } from '../store/dashboardSlice';
import { Database, Server, AlertTriangle, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function SystemHealth() {
  const dispatch = useDispatch();
  const { systemHealth, loading } = useSelector(state => state.dashboard);

  useEffect(() => {
    dispatch(fetchSystemHealth());

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      dispatch(fetchSystemHealth());
    }, 30000);

    return () => clearInterval(interval);
  }, [dispatch]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'error':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5" />;
      case 'error':
        return <XCircle className="w-5 h-5" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">System Health</h1>
        <p className="text-gray-600 mt-2">Monitor system status and performance</p>
      </div>

      {/* Overall Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Overall Status</h2>
            <p className="text-sm text-gray-600 mt-1">Last updated: {new Date().toLocaleString()}</p>
          </div>
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${getStatusColor(systemHealth?.overallStatus)}`}>
            {getStatusIcon(systemHealth?.overallStatus)}
            <span className="font-semibold capitalize">{systemHealth?.overallStatus || 'Unknown'}</span>
          </div>
        </div>
      </div>

      {/* Database Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4">
          <div className="bg-blue-100 p-3 rounded-lg mr-4">
            <Database className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold">Database</h3>
            <p className="text-sm text-gray-600">MySQL Connection Status</p>
          </div>
          <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg ${getStatusColor(systemHealth?.database?.status)}`}>
            {getStatusIcon(systemHealth?.database?.status)}
            <span className="text-sm font-medium capitalize">{systemHealth?.database?.status}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Active Connections</p>
            <p className="text-2xl font-bold text-gray-900">{systemHealth?.database?.connections || 0}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Response Time</p>
            <p className="text-2xl font-bold text-gray-900">{systemHealth?.database?.responseTime || 0}ms</p>
          </div>
        </div>
      </div>

      {/* Redis Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4">
          <div className="bg-red-100 p-3 rounded-lg mr-4">
            <Server className="w-6 h-6 text-red-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold">Redis Cache</h3>
            <p className="text-sm text-gray-600">Cache Server Status</p>
          </div>
          <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg ${getStatusColor(systemHealth?.redis?.status)}`}>
            {getStatusIcon(systemHealth?.redis?.status)}
            <span className="text-sm font-medium capitalize">{systemHealth?.redis?.status}</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Connected Clients</p>
            <p className="text-2xl font-bold text-gray-900">{systemHealth?.redis?.clients || 0}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Memory Usage</p>
            <p className="text-2xl font-bold text-gray-900">{systemHealth?.redis?.memoryUsage || '0'}MB</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">Keys</p>
            <p className="text-2xl font-bold text-gray-900">{systemHealth?.redis?.keys || 0}</p>
          </div>
        </div>
      </div>

      {/* System Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">API Response Time</h3>
          <p className="text-3xl font-bold text-gray-900">{systemHealth?.metrics?.apiResponseTime || 0}ms</p>
          <p className="text-xs text-gray-500 mt-1">Average over last hour</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Active Sessions</h3>
          <p className="text-3xl font-bold text-gray-900">{systemHealth?.metrics?.activeSessions || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Currently logged in users</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Total Transactions</h3>
          <p className="text-3xl font-bold text-gray-900">{systemHealth?.metrics?.totalTransactions24h || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
        </div>
      </div>
    </div>
  );
}

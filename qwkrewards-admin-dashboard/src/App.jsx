import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/store';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/Overview';
import UserManagement from './pages/UserManagement';
import PaymentMonitoring from './pages/PaymentMonitoring';
import SystemHealth from './pages/SystemHealth';
import QRCodeManagement from './pages/QRCodeManagement';
import PrivateRoute from './components/PrivateRoute';
import './index.css';
import { Toaster } from "sonner";

function App() {
  return (
    <Provider store={store}>
      <Toaster richColors position="top-center" />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Overview />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="payments" element={<PaymentMonitoring />} />
            <Route path="qrcodes" element={<QRCodeManagement />} />
            <Route path="system" element={<SystemHealth />} />
          </Route>
        </Routes>
      </Router>
    </Provider>
  );
}

export default App;

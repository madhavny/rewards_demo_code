import { useState, useEffect } from 'react';

const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = JSON.parse(sessionStorage.getItem('userToken') || 'null');
    setUser(savedUser);
    setLoading(false);
  }, []);

  const login = (userData) => {
    sessionStorage.setItem('userToken', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    sessionStorage.clear();
    setUser(null);
  };

  return { user, login, logout, loading };
};

export default useAuth;
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { normalizeRole } from '../lib/rbac';

const AuthContext = createContext(null);

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // null = checking, false = not authenticated
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/auth/me`, {
        withCredentials: true
      });
      setUser({ ...response.data, role: normalizeRole(response.data?.role) });
    } catch (error) {
      setUser(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email, password, role) => {
    const response = await axios.post(
      `${API_URL}/api/auth/login`,
      { email, password, role },
      { withCredentials: true }
    );
    const normalizedUser = { ...response.data, role: normalizeRole(response.data?.role) };
    setUser(normalizedUser);
    return normalizedUser;
  };

  const register = async (name, email, password, role) => {
    const response = await axios.post(
      `${API_URL}/api/auth/register`,
      { name, email, password, role },
      { withCredentials: true }
    );
    const normalizedUser = { ...response.data, role: normalizeRole(response.data?.role) };
    setUser(normalizedUser);
    return normalizedUser;
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`, {}, { withCredentials: true });
    } catch (error) {
      console.error('Logout error:', error);
    }
    setUser(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

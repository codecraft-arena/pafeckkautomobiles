import React, { createContext, useState, useEffect } from "react";

export const AdminAuthContext = createContext();

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Charger l'admin et le token depuis localStorage au montage
  useEffect(() => {
    const savedToken = localStorage.getItem("adminToken");
    const savedAdmin = localStorage.getItem("admin");

    if (savedToken && savedAdmin) {
      setToken(savedToken);
      setAdmin(JSON.parse(savedAdmin));
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  // Fonction de login
  const login = (token, admin) => {
    setToken(token);
    setAdmin(admin);
    setIsAuthenticated(true);
    localStorage.setItem("adminToken", token);
    localStorage.setItem("admin", JSON.stringify(admin));
  };

  // Fonction de logout
  const logout = () => {
    setToken(null);
    setAdmin(null);
    setIsAuthenticated(false);
    localStorage.removeItem("adminToken");
    localStorage.removeItem("admin");
  };

  // Mettre à jour les informations admin
  const updateAdmin = (updatedAdmin) => {
    setAdmin(updatedAdmin);
    localStorage.setItem("admin", JSON.stringify(updatedAdmin));
  };

  const value = {
    admin,
    token,
    loading,
    isAuthenticated,
    login,
    logout,
    updateAdmin,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = React.useContext(AdminAuthContext);
  if (!context) {
    throw new Error(
      "useAdminAuth doit être utilisé à l'intérieur d'un AdminAuthProvider",
    );
  }
  return context;
};

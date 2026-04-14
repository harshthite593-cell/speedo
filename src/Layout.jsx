// src/Layout.jsx
import React from "react";
import { Outlet } from "react-router-dom";

const Layout = () => {
  return (
    <div style={{ padding: "16px" }}>
      {/* Any common layout for these routes (optional) */}
      <Outlet />
    </div>
  );
};

export default Layout;

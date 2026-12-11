import React from "react";
import { Spin } from "antd";

// Chargement -> antd Spin
export function Spinner({ size = 22 }) {
  return <Spin size={size > 30 ? "large" : size < 18 ? "small" : "default"} />;
}

export function LoadingState({ label = "Chargement…", light = false }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: "60px 20px" }}>
      <Spin size="large" />
      <div style={{ fontSize: 13, color: light ? "#B9BFCF" : undefined, opacity: light ? 1 : 0.7 }}>{label}</div>
    </div>
  );
}

import React from "react";
import { Card, Skeleton, Spin } from "antd";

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

// Squelette de page (en-tête, indicateurs, tableau) pendant le chargement des données.
export function PageSkeleton() {
  return (
    <div>
      <Skeleton active title={{ width: 220 }} paragraph={{ rows: 1, width: 340 }} style={{ marginBottom: 20 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} size="small"><Skeleton active avatar={{ shape: "square" }} title={false} paragraph={{ rows: 2 }} /></Card>
        ))}
      </div>
      <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>
    </div>
  );
}

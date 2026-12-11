import React from "react";
import { Empty } from "antd";

// État vide -> antd Empty
export function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <Empty
      style={{ padding: "36px 20px" }}
      image={Icon ? <Icon size={40} strokeWidth={1.4} style={{ opacity: 0.45 }} /> : Empty.PRESENTED_IMAGE_SIMPLE}
      styles={{ image: { height: 48, display: "flex", justifyContent: "center", alignItems: "center" } }}
      description={
        <div>
          <div style={{ fontWeight: 600 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12.5, opacity: 0.75 }}>{subtitle}</div>}
        </div>
      }
    >
      {action}
    </Empty>
  );
}

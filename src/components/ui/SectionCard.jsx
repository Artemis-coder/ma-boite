import React from "react";
import { Card } from "antd";

// Carte de section : titre + action à droite, corps aéré.
export function SectionCard({ title, extra, children, padding = 20, style, bodyStyle }) {
  return (
    <Card
      title={title ? <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}>{title}</span> : undefined}
      extra={extra}
      style={{ height: "100%", ...style }}
      styles={{ header: { minHeight: 52, paddingInline: padding }, body: { padding, ...bodyStyle } }}
    >
      {children}
    </Card>
  );
}

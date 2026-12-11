import React from "react";
import { Card as AntCard } from "antd";

// Conteneur -> antd Card (sans padding imposé : les écrans gèrent leur espacement).
export function Card({ children, style, className, onClick, title, extra }) {
  return (
    <AntCard
      className={className}
      onClick={onClick}
      hoverable={Boolean(onClick)}
      title={title}
      extra={extra}
      variant="outlined"
      styles={{ body: { padding: 0 } }}
      style={{ overflow: "hidden", ...style }}
    >
      {children}
    </AntCard>
  );
}

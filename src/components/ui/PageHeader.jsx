import React from "react";
import { Typography } from "antd";
import { useIsMobile } from "../../lib/useIsMobile";

// En-tête de page : titre, phrase d'aide et actions principales alignées à droite.
// Même structure sur toutes les pages -> l'utilisateur sait toujours où agir.
export function PageHeader({ title, subtitle, actions, extra }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 14, marginBottom: 20 }}>
      <div style={{ minWidth: 0, flex: "1 1 260px" }}>
        {!isMobile && (
          <Typography.Title level={3} style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "-0.01em" }}>
            {title}
          </Typography.Title>
        )}
        {subtitle && <Typography.Text type="secondary" style={{ fontSize: 13.5 }}>{subtitle}</Typography.Text>}
        {extra}
      </div>
      {actions && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: isMobile ? "100%" : undefined }}>{actions}</div>}
    </div>
  );
}

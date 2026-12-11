import React from "react";
import { Card, Col, Row } from "antd";
import { T, alpha } from "../../lib/theme";
import { useIsMobile } from "../../lib/useIsMobile";

// Indicateurs clés : tuile d'icône teintée, valeur en grand, contexte en dessous.
// Cliquable -> filtre la liste ; `active` met en évidence le filtre courant.
export function KpiBar({ items = [] }) {
  const isMobile = useIsMobile();
  if (!items || items.length === 0) return null;
  const n = items.length;
  const colProps = n === 5
    ? { xs: 12, md: 8, xl: { flex: "1 1 0" } }
    : n === 6
      ? { xs: 12, lg: 8, xxl: 4 }
      : { xs: 12, lg: n >= 4 ? 6 : Math.floor(24 / n) };
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
      {items.map((k, i) => {
        const Icon = k.icon;
        const tone = k.tone || T.ink;
        return (
          <Col key={i} {...colProps}>
            <Card
              hoverable={Boolean(k.onClick)}
              onClick={k.onClick}
              size="small"
              style={{ height: "100%", borderColor: k.active ? tone : undefined, boxShadow: k.active ? `0 0 0 1px ${tone}` : undefined }}
              styles={{ body: { padding: isMobile ? "10px 12px" : "14px 16px", display: "flex", gap: isMobile ? 10 : 12, alignItems: "flex-start" } }}
            >
              {Icon && (
                <span style={{ width: isMobile ? 30 : 38, height: isMobile ? 30 : 38, borderRadius: isMobile ? 8 : 10, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: alpha(tone, 14), color: tone }}>
                  <Icon size={isMobile ? 15 : 18} />
                </span>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, color: T.inkSoft, lineHeight: 1.3 }}>{k.label}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: isMobile ? 17 : 22, lineHeight: 1.25, color: T.ink, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k.value}</div>
                {k.sub && !isMobile && <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 2 }}>{k.sub}</div>}
              </div>
            </Card>
          </Col>
        );
      })}
    </Row>
  );
}

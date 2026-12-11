import React from "react";
import { Card, Col, Row, Statistic } from "antd";
import { T } from "../../lib/theme";

// Indicateurs clés -> antd Statistic dans des Card, grille responsive.
export function KpiBar({ items = [] }) {
  if (!items || items.length === 0) return null;
  const lg = items.length >= 4 ? 6 : Math.floor(24 / items.length);
  return (
    <Row gutter={[14, 14]} style={{ marginBottom: 20 }}>
      {items.map((k, i) => {
        const Icon = k.icon;
        const tone = k.tone || T.ink;
        return (
          <Col key={i} {...(items.length > 4 ? { flex: "1 1 170px" } : { xs: 24, sm: 12, lg })}>
            <Card
              hoverable={Boolean(k.onClick)}
              onClick={k.onClick}
              size="small"
              style={{ borderInlineStart: `4px solid ${tone}`, height: "100%" }}
              styles={{ body: { padding: "14px 16px" } }}
            >
              <Statistic
                title={
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span>{k.label}</span>
                    {Icon && <Icon size={16} color={tone} />}
                  </span>
                }
                value={k.value}
                styles={{ content: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 } }}
              />
              {k.sub && <div style={{ fontSize: 11.5, color: T.inkSoft, marginTop: 4 }}>{k.sub}</div>}
            </Card>
          </Col>
        );
      })}
    </Row>
  );
}

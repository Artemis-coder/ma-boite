import React from "react";
import { Avatar, Drawer, Space, Tabs, Typography } from "antd";
import { T } from "../../lib/theme";
import { useIsMobile } from "../../lib/useIsMobile";

// Fiche détaillée en panneau latéral : identité, chiffres clés, actions, onglets.
//   stats: [{ label, value, tone }]   tabs: [{ key, label, count, children }]
export function DetailDrawer({ open = true, onClose, title, subtitle, avatar, tags, stats = [], actions, tabs = [], children, width = 680 }) {
  const isMobile = useIsMobile();
  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement={isMobile ? "bottom" : "right"}
      size={isMobile ? "94dvh" : width}
      destroyOnHidden
      title={null}
      styles={{ body: { padding: 0 }, header: { display: "none" } }}
    >
      <div style={{ padding: isMobile ? "18px 16px 0" : "22px 24px 0", borderBottom: `1px solid ${T.line}` }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          {avatar !== false && (
            <Avatar shape="square" size={48} style={{ background: T.goldSoft, color: T.ink, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", flexShrink: 0 }}>
              {avatar ?? String(title || "?").trim()[0]?.toUpperCase()}
            </Avatar>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <Typography.Title level={4} style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif" }} ellipsis>{title}</Typography.Title>
            {subtitle && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{subtitle}</Typography.Text>}
            {tags && <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>{tags}</div>}
          </div>
          <Typography.Link onClick={onClose} style={{ color: T.inkSoft, fontSize: 20, lineHeight: 1 }} aria-label="Fermer">×</Typography.Link>
        </div>
        {actions && <Space wrap style={{ marginTop: 14 }}>{actions}</Space>}
        {stats.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(stats.length, isMobile ? 2 : 4)}, 1fr)`, gap: 10, marginTop: 16, marginBottom: 16 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ background: T.hover, border: `1px solid ${T.line}`, borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 11.5, color: T.inkSoft }}>{s.label}</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: s.tone || T.ink, marginTop: 2 }}>{s.value}</div>
              </div>
            ))}
          </div>
        )}
        {stats.length === 0 && <div style={{ height: 16 }} />}
      </div>
      {tabs.length > 0 ? (
        <Tabs
          defaultActiveKey={tabs[0].key}
          tabBarStyle={{ paddingInline: isMobile ? 16 : 24, marginBottom: 0 }}
          items={tabs.map((t) => ({
            key: t.key,
            label: t.count != null ? <span>{t.label} <span style={{ color: T.inkSoft, fontSize: 12 }}>{t.count}</span></span> : t.label,
            children: <div style={{ padding: isMobile ? 16 : "18px 24px 24px" }}>{t.children}</div>,
          }))}
        />
      ) : (
        <div style={{ padding: isMobile ? 16 : "18px 24px 24px" }}>{children}</div>
      )}
    </Drawer>
  );
}

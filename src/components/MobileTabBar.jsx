import React, { useState } from "react";
import { Plus, Menu as MenuIcon } from "lucide-react";
import { Avatar, Button, List, Menu } from "antd";
import { T } from "../lib/theme";
import { BottomSheet } from "./ui";

function TabItem({ tab, active, onSelect }) {
  const Icon = tab.icon;
  return (
    <button onClick={() => onSelect(tab.key)} style={{
      flex: 1, minWidth: 0, minHeight: 48, background: "none", border: "none", cursor: "pointer",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3,
      color: active ? T.accent : T.inkSoft, padding: "6px 2px 8px",
    }}>
      <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
      <span style={{ fontSize: 10, fontWeight: active ? 700 : 600, letterSpacing: 0.2 }}>{tab.label}</span>
    </button>
  );
}

export function MobileTabBar({ tabs = [], quickActions = [], menuItems = [], view, setView, onQuickCreate, onOpenMenu }) {
  const canCreate = quickActions.length > 0;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuActive = !tabs.some((t) => t.key === view);

  const firstTabs = canCreate ? tabs.slice(0, 2) : tabs;
  const lastTabs = canCreate ? tabs.slice(2) : [];

  const launch = (kind) => { setSheetOpen(false); onQuickCreate(kind); };
  const openMenu = () => { setMenuOpen(true); onOpenMenu?.(); };

  return (
    <>
      <nav className="mobile-tabbar" style={{
        position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 90,
        background: T.tabbar, backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        borderTop: `1px solid ${T.line}`,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}>
        <div style={{ display: "flex", alignItems: "stretch", height: 60 }}>
          {firstTabs.map((t) => <TabItem key={t.key} tab={t} active={t.key === view} onSelect={setView} />)}
          {canCreate && (
            <div style={{ width: 72, position: "relative", flexShrink: 0 }}>
              <Button type="primary" shape="circle" onClick={() => setSheetOpen(true)} title="Créer" aria-label="Créer"
                icon={<Plus size={24} strokeWidth={2.2} />}
                style={{ position: "absolute", left: "50%", bottom: 14, transform: "translateX(-50%)", width: 54, height: 54, border: `4px solid ${T.paper}`, boxShadow: "0 6px 16px rgba(205,242,43,.45)" }} />
            </div>
          )}
          {lastTabs.map((t) => <TabItem key={t.key} tab={t} active={t.key === view} onSelect={setView} />)}
          <TabItem tab={{ key: "__menu__", label: "Menu", icon: MenuIcon }} active={menuActive} onSelect={openMenu} />
        </div>
      </nav>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Créer">
        <List
          style={{ padding: "4px 12px 16px" }}
          dataSource={quickActions}
          renderItem={(a) => {
            const Icon = a.icon;
            return (
              <List.Item onClick={() => launch(a.kind)} style={{ cursor: "pointer", paddingInline: 8 }}>
                <List.Item.Meta
                  avatar={<Avatar shape="square" size={40} style={{ background: T.goldSoft, color: T.accent }} icon={<Icon size={19} />} />}
                  title={a.label}
                  description={a.sub}
                />
              </List.Item>
            );
          }}
        />
      </BottomSheet>

      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu">
        <Menu
          mode="inline"
          selectedKeys={[view]}
          style={{ borderInlineEnd: 0, padding: "4px 8px 16px" }}
          items={menuItems.map((item) => {
            const Icon = item.icon;
            return { key: item.key, icon: <Icon size={18} />, label: item.label, danger: item.key === "__logout__", style: { height: 48, lineHeight: "48px" } };
          })}
          onClick={({ key }) => { setView(key); setMenuOpen(false); }}
        />
      </BottomSheet>
    </>
  );
}

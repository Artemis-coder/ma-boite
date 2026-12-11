import React, { useState, useEffect } from "react";
import {
  LayoutDashboard, FileText, Receipt, Users, Package, BarChart3,
  Building2, Settings, X, LogOut, UserCog, Download, FolderKanban, Wallet, Eye, EyeOff, Wifi, WifiOff, FileSignature, Briefcase, ChevronDown, Handshake, PanelLeftClose, PanelLeftOpen, MessageSquare, Search,
} from "lucide-react";
import { Layout, Menu, Button, Badge as AntBadge, Breadcrumb, Dropdown, Tag, Avatar, Card, Typography, Tooltip, Space, App as AntApp } from "antd";
import { T } from "../lib/theme";
import { useInstallPrompt } from "../lib/useInstallPrompt";
import { useOnlineStatus } from "../lib/useOnlineStatus";
import { useIsMobile } from "../lib/useIsMobile";
import { Modal, Btn } from "./ui";
import { NotifsBell } from "./NotifsBell";
import { MobileTabBar } from "./MobileTabBar";
import { ThemeToggle } from "./ThemeToggle";
import { CommandSearch } from "./CommandSearch";
import { useUnreadMessages } from "../lib/unreadMessagesContext.jsx";

export const NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  {
    key: "finance-group", label: "Finance", icon: Wallet, children: [
      { key: "finance", label: "Finance", icon: Wallet, roles: ["administrateur", "comptable"] },
      { key: "rapports", label: "Rapports", icon: BarChart3, roles: ["administrateur", "comptable"] },
    ],
  },
  {
    key: "commercial", label: "Commercial", icon: Briefcase, children: [
      { key: "clients", label: "Clients", icon: Users, roles: ["administrateur", "comptable", "commercial"] },
      { key: "produits", label: "Catalogue", icon: Package, roles: ["administrateur", "comptable"] },
      { key: "devis", label: "Devis", icon: FileText, roles: ["administrateur", "comptable", "commercial", "employe"] },
      { key: "contrats", label: "Contrats", icon: FileSignature, roles: ["administrateur"] },
      { key: "factures", label: "Factures", icon: Receipt, roles: ["administrateur", "comptable", "employe"] },
    ],
  },
  { key: "projets", label: "Projets", icon: FolderKanban, roles: ["administrateur", "comptable", "commercial"] },
  { key: "prestataires", label: "Prestataires", icon: Handshake, roles: ["administrateur", "comptable", "commercial"] },
  { key: "messages", label: "Messages", icon: MessageSquare, roles: ["administrateur", "comptable", "commercial"], showUnreadCount: true },
  { key: "utilisateurs", label: "Utilisateurs", icon: UserCog, roles: ["administrateur"] },
  { key: "entreprise", label: "Entreprise", icon: Building2 },
  { key: "parametres", label: "Paramètres", icon: Settings },
];

const PRIORITY_KEYS_BY_ROLE = {
  administrateur: ["clients", "devis", "factures"],
  super_admin: ["clients", "devis", "factures"],
  comptable: ["clients", "factures", "finance"],
  commercial: ["clients", "devis", "projets"],
  employe: ["devis", "factures"],
};

const QUICK_ACTIONS_BY_ROLE = {
  administrateur: ["client", "devis", "facture"],
  super_admin: ["client", "devis", "facture"],
  comptable: ["client", "facture"],
  commercial: ["client", "devis"],
  employe: [],
};

const QUICK_ACTION_DEFS = {
  client: { kind: "client", targetView: "clients", label: "Nouveau client", sub: "Ajouter un contact au répertoire", icon: Users },
  devis: { kind: "devis", targetView: "devis", label: "Nouveau devis", sub: "Rédiger et chiffrer une proposition", icon: FileText },
  facture: { kind: "facture", targetView: "factures", label: "Nouvelle facture", sub: "Émettre une facture client", icon: Receipt },
};

function buildMobileTabs(navItems, role) {
  const leaves = navItems.flatMap((n) => (n.children ? n.children : [n]));
  const desired = ["dashboard", ...(PRIORITY_KEYS_BY_ROLE[role] || [])];
  const byKey = new Map(leaves.map((l) => [l.key, l]));
  const picked = [];
  for (const k of desired) {
    const leaf = byKey.get(k);
    if (leaf && !picked.some((p) => p.key === leaf.key)) picked.push(leaf);
  }
  if (!picked.some((p) => p.key === "dashboard")) {
    const dash = byKey.get("dashboard");
    if (dash) picked.unshift(dash);
  }
  return picked.slice(0, 4).map((l) => ({ key: l.key, label: l.key === "dashboard" ? "Accueil" : l.label, icon: l.icon }));
}

const isVisible = (n, role) => !n.roles || role === "super_admin" || n.roles.includes(role);

export function Shell({ view, setView, onLogout, children, entreprise, role, amountsHidden, onToggleAmounts, userId, profile, onQuickCreate, searchItems = [], onSearchSelect }) {
  const go = (key) => setView(key);
  const items = NAV
    .filter((n) => isVisible(n, role))
    .map((n) => (n.children ? { ...n, children: n.children.filter((c) => isVisible(c, role)) } : n))
    .filter((n) => !n.children || n.children.length > 0);
  const leaves = NAV.flatMap((n) => (n.children ? n.children : [n]));
  const current = leaves.find((n) => n.key === view);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("mabouate:sidebar:collapsed") === "1"; } catch { return false; }
  });
  const isMobile = useIsMobile();
  useEffect(() => {
    try { localStorage.setItem("mabouate:sidebar:collapsed", collapsed ? "1" : "0"); } catch {}
  }, [collapsed]);
  const rail = collapsed && !isMobile;
  const [showInstallModal, setShowInstallModal] = useState(false);
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const online = useOnlineStatus();
  const { modal } = AntApp.useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const group = items.find((n) => n.children?.some((c) => c.key === view));
  const pageItems = items.flatMap((n) => (n.children ? n.children : [n])).map((n) => ({ key: "page-" + n.key, type: "Page", label: n.label, sub: "Aller à la page", view: n.key }));

  const activeGroup = items.find((n) => n.children?.some((c) => c.key === view))?.key;
  const [openKeys, setOpenKeys] = useState(activeGroup ? [activeGroup] : []);
  useEffect(() => { if (activeGroup) setOpenKeys((k) => (k.includes(activeGroup) ? k : [...k, activeGroup])); }, [activeGroup]);

  const mobileTabs = isMobile ? buildMobileTabs(items, role) : [];
  const mobileLeaves = new Set(mobileTabs.map((t) => t.key));
  const mobileQuickActions = isMobile
    ? (QUICK_ACTIONS_BY_ROLE[role] || [])
        .map((kind) => QUICK_ACTION_DEFS[kind])
        .filter((a) => mobileLeaves.has(a.targetView))
        .slice(0, 3)
    : [];
  const mobileMenuItems = isMobile
    ? [
        ...items.flatMap((n) => (n.children ? n.children : [n])).filter((n) => !mobileLeaves.has(n.key)),
        { key: "__logout__", label: "Déconnexion", icon: LogOut },
      ]
    : [];

  const unreadMessages = useUnreadMessages();
  const unreadCount = unreadMessages.unreadCount;
  const initiales = (profile?.nom_complet || "").split(" ").filter(Boolean).map((p) => p[0].toUpperCase()).slice(0, 2).join("") || profile?.email?.[0]?.toUpperCase() || "U";

  const confirmLogout = () => modal.confirm({
    title: "Se déconnecter ?",
    content: "Vous allez être déconnecté de Ma Bouate. Vos données restent enregistrées et vous pourrez vous reconnecter à tout moment.",
    okText: "Oui, me déconnecter",
    okButtonProps: { danger: true },
    cancelText: "Annuler",
    onOk: () => onLogout(),
  });

  const menuItems = items.map((n) => {
    const Icon = n.icon;
    const label = n.showUnreadCount && unreadCount > 0
      ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{n.label}<AntBadge count={unreadCount} overflowCount={9} size="small" /></span>
      : n.label;
    return {
      key: n.key,
      icon: n.showUnreadCount && rail ? <AntBadge dot={unreadCount > 0} offset={[-2, 2]}><Icon size={16} /></AntBadge> : <Icon size={16} />,
      label,
      children: n.children?.map((c) => { const CIcon = c.icon; return { key: c.key, icon: <CIcon size={15} />, label: c.label }; }),
    };
  });

  const profileMenu = {
    items: [
      {
        key: "head", disabled: true, style: { cursor: "default" },
        label: (
          <div style={{ padding: "4px 0", minWidth: 220 }}>
            <Typography.Text strong style={{ display: "block" }}>{profile?.nom_complet || "Utilisateur"}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{profile?.email}</Typography.Text>
            <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
              {role && <Tag color="lime" style={{ textTransform: "capitalize" }}>{role.replace("_", " ")}</Tag>}
              {entreprise?.nom && <Tag>{entreprise.nom}</Tag>}
            </div>
          </div>
        ),
      },
      { type: "divider" },
      { key: "logout", danger: true, icon: <LogOut size={14} />, label: "Se déconnecter" },
    ],
    onClick: ({ key }) => { if (key === "logout") confirmLogout(); },
  };

  return (
    <Layout className="app-shell" style={{ minHeight: "100vh", background: T.bg, fontFamily: "'IBM Plex Sans', sans-serif" }}>
      {!isMobile && (
        <Layout.Sider
          className="app-sidebar"
          width={240}
          collapsedWidth={72}
          collapsed={rail}
          trigger={null}
          style={{ position: "sticky", top: 0, height: "100vh", overflow: "auto", display: "flex", flexDirection: "column" }}
        >
          <div style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
            <div style={{ padding: "20px 18px", display: "flex", alignItems: "center", justifyContent: rail ? "center" : "space-between", color: "#fff" }}>
              {!rail && (
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 600 }}>Ma Bouate</span>
                  <span style={{ width: 5, height: 5, background: T.gold, display: "inline-block" }} />
                </span>
              )}
              <Tooltip title={rail ? "Ouvrir le menu" : "Réduire le menu"} placement="right">
                <Button type="text" className="nav-collapse-btn" onClick={() => setCollapsed(!rail)}
                  icon={rail ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />} style={{ color: "#B9BFCF" }} />
              </Tooltip>
            </div>
            <Menu
              theme="dark"
              mode="inline"
              inlineCollapsed={rail}
              selectedKeys={[view]}
              openKeys={rail ? undefined : openKeys}
              onOpenChange={setOpenKeys}
              items={menuItems}
              onClick={({ key }) => go(key)}
              style={{ flex: 1, borderInlineEnd: 0, padding: "0 8px" }}
            />
            {!installed && !rail && (
              <div style={{ padding: "0 14px 14px" }}>
                <Card size="small" style={{ background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.08)" }}>
                  <Space align="center" size={8} style={{ marginBottom: 6 }}>
                    <Avatar size={26} style={{ background: T.gold }} icon={<Download size={13} />} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>Installer l'application</span>
                  </Space>
                  <p style={{ fontSize: 11.5, color: "#B9BFCF", lineHeight: 1.4, margin: "0 0 10px" }}>
                    Accédez à Ma Bouate en un clic depuis votre écran d'accueil, même hors ligne.
                  </p>
                  <Button type="primary" block size="small" icon={<Download size={13} />}
                    onClick={() => { if (canInstall) promptInstall(); setShowInstallModal(true); }}>
                    Installer maintenant
                  </Button>
                </Card>
              </div>
            )}
            <div style={{ padding: rail ? "14px 0" : "14px 18px", borderTop: "1px solid #ffffff1f", display: "flex", alignItems: "center", gap: 10, justifyContent: rail ? "center" : "flex-start" }}>
              <Avatar shape="square" size={32} src={entreprise?.logoUrl || undefined} style={{ background: T.gold, color: T.goldFg, fontWeight: 700, flexShrink: 0 }}>
                {entreprise?.nom?.[0]?.toUpperCase() || "M"}
              </Avatar>
              {!rail && (
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, color: "#fff", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entreprise?.nom}</div>
                  {role && <div style={{ fontSize: 10.5, color: "#8891A3", textTransform: "capitalize" }}>{role.replace("_", " ")}</div>}
                </div>
              )}
              {!rail && (
                <Tooltip title="Déconnexion">
                  <Button type="text" onClick={confirmLogout} icon={<LogOut size={15} />} style={{ color: "#B9BFCF" }} />
                </Tooltip>
              )}
            </div>
          </div>
        </Layout.Sider>
      )}
      <Layout style={{ minWidth: 0, background: T.bg }}>
        <Layout.Header className="app-header" style={{ background: T.paper, borderBottom: `1px solid ${T.line}`, padding: isMobile ? "0 14px" : "0 28px", height: isMobile ? 60 : 68, lineHeight: "normal", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 50 }}>
          <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 16 }}>
            {isMobile ? (
              <Typography.Title level={4} className="app-header-title" style={{ margin: 0, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Space Grotesk', sans-serif" }}>
                {current?.label}
              </Typography.Title>
            ) : (
              <Breadcrumb items={[{ title: entreprise?.nom || "Ma Bouate" }, ...(group ? [{ title: group.label }] : []), { title: <span style={{ color: T.ink, fontWeight: 600 }}>{current?.label}</span> }]} />
            )}
            {!isMobile && (
              <Button onClick={() => setSearchOpen(true)} icon={<Search size={15} />}
                style={{ marginInlineStart: "auto", width: 300, justifyContent: "flex-start", color: T.inkSoft, fontWeight: 400 }}>
                <span style={{ flex: 1, textAlign: "left" }}>Rechercher…</span>
                <Tag style={{ marginInlineEnd: 0, fontSize: 11 }}>Ctrl K</Tag>
              </Button>
            )}
          </div>
          <Space size={isMobile ? 6 : 10} align="center">
            <Tooltip title={online ? "En ligne — données synchronisées" : "Hors ligne — mode déconnecté actif"}>
              <Tag className="connection-pill" color={online ? "success" : "error"} icon={online ? <Wifi size={12} style={{ marginInlineEnd: isMobile ? 0 : 5, verticalAlign: -2 }} /> : <WifiOff size={12} style={{ marginInlineEnd: isMobile ? 0 : 5, verticalAlign: -2 }} />} style={{ marginInlineEnd: 0, borderRadius: 20, padding: isMobile ? "3px 7px" : "3px 10px" }}>
                {!isMobile && (online ? "En ligne" : "Hors ligne")}
              </Tag>
            </Tooltip>
            {isMobile && <Button icon={<Search size={16} />} onClick={() => setSearchOpen(true)} aria-label="Rechercher" />}
            <NotifsBell userId={userId} entrepriseId={entreprise?.id} />
            <ThemeToggle />
            <Tooltip title={amountsHidden ? "Afficher les montants" : "Masquer les montants"}>
              <Button onClick={onToggleAmounts} icon={amountsHidden ? <EyeOff size={16} /> : <Eye size={16} />} style={{ color: amountsHidden ? T.gold : undefined }} />
            </Tooltip>
            <Dropdown menu={profileMenu} trigger={["click"]} placement="bottomRight">
              <Button type="text" style={{ display: "flex", alignItems: "center", gap: 8, paddingInline: 6, height: 40 }}>
                <Avatar shape="square" size={30} style={{ background: T.gold, color: T.goldFg, fontWeight: 700, fontSize: 12 }}>{initiales}</Avatar>
                {!isMobile && <span style={{ fontSize: 12.5, fontWeight: 600, maxWidth: 140, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{profile?.nom_complet}</span>}
                {!isMobile && <ChevronDown size={14} style={{ opacity: 0.6 }} />}
              </Button>
            </Dropdown>
          </Space>
        </Layout.Header>
        <Layout.Content className="app-content" style={{ padding: 28, ...(view === "messages" ? { display: "flex", flexDirection: "column" } : {}) }}>{children}</Layout.Content>
      </Layout>

      {isMobile && (
        <MobileTabBar
          tabs={mobileTabs}
          quickActions={mobileQuickActions}
          menuItems={mobileMenuItems}
          view={view}
          setView={(k) => (k === "__logout__" ? confirmLogout() : go(k))}
          onOpenMenu={() => {}}
          onQuickCreate={onQuickCreate}
        />
      )}

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} items={[...pageItems, ...searchItems]}
        onSelect={(it) => (it.type === "Page" ? go(it.view) : onSearchSelect?.(it))} />

      {showInstallModal && (
        <Modal title="Installer Ma Bouate" onClose={() => setShowInstallModal(false)}
          footer={
            <Space style={{ display: "flex", justifyContent: "flex-end" }}>
              <Btn variant="ghost" onClick={() => setShowInstallModal(false)}>Fermer</Btn>
              <Btn variant="gold" icon={Download} onClick={async () => { if (canInstall) await promptInstall(); setShowInstallModal(false); }}>Installer maintenant</Btn>
            </Space>
          }>
          <Typography.Paragraph type="secondary">
            Installez l'application Ma Bouate sur votre ordinateur ou votre smartphone pour un accès direct en un clic, même hors ligne.
          </Typography.Paragraph>
          <Card size="small" title={<span><Download size={14} style={{ color: T.accent, verticalAlign: -2 }} /> Selon votre navigateur et votre appareil</span>}>
            <div style={{ fontSize: 13, lineHeight: 1.7, display: "flex", flexDirection: "column", gap: 10 }}>
              <div><b>Chrome, Edge, Brave & Android :</b><br />Cliquez sur <b>« Installer maintenant »</b> pour lancer l'installation.</div>
              <div><b>Mac (Safari) :</b><br />Menu <b>Fichier</b> puis <b>« Ajouter au Dock »</b>.</div>
              <div><b>iPhone & iPad (Safari) :</b><br />Bouton <b>Partager</b>, puis <b>« Sur l'écran d'accueil »</b>.</div>
            </div>
          </Card>
        </Modal>
      )}
    </Layout>
  );
}

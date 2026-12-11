import React, { useMemo } from "react";
import { Button, Card, Col, Row, Tag, Typography } from "antd";
import { AlertTriangle, Clock, FileText, Plus, Receipt, Send, Users, CheckCircle2, ArrowRight } from "lucide-react";
import { T, fmt, alpha } from "../lib/theme";
import { totals, todayISO } from "../lib/helpers";
import { useIsMobile } from "../lib/useIsMobile";
import { DashboardAdmin } from "./DashboardAdmin";
import { DashboardComptable } from "./DashboardComptable";
import { DashboardCommercial } from "./DashboardCommercial";
import { DashboardEmploye } from "./DashboardEmploye";

// Accueil : bandeau de bienvenue (résumé + actions rapides) et liste « À faire »
// calculée à partir des données, puis le tableau de bord propre à chaque rôle :
// - Administrateur / Super Admin : vue complète (finance, devis, factures, projets)
// - Comptable : suivi financier + devis à vérifier (lecture seule)
// - Commercial : prospects, clients validés, projets en cours — jamais la finance
// - Employé : uniquement ses propres devis/factures (déjà filtré par les RLS)

const DAY = 86400000;
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY);

function buildTodo({ role, factures, devis, clients }) {
  const today = todayISO();
  const cli = (id) => { const c = clients.find((x) => x.id === id); return c ? (c.societe || c.nom) : "Client"; };
  const items = [];
  const seesInvoices = role !== "commercial";
  if (seesInvoices) {
    factures.forEach((f) => {
      if (["Payée", "Annulée", "Brouillon"].includes(f.statut)) return;
      const reste = totals(f.lignes).ttc - Number(f.regle || 0);
      if (!f.echeance || reste <= 0) return;
      const d = daysBetween(today, f.echeance);
      if (d < 0) items.push({ key: "fr-" + f.uuid, prio: 0, tone: T.brick, icon: AlertTriangle, title: `Relancer ${f.id}`, sub: `${cli(f.clientId)} · en retard de ${-d} j · ${fmt(reste)} à encaisser`, view: "factures", id: f.uuid });
      else if (d <= 3) items.push({ key: "fe-" + f.uuid, prio: 1, tone: "#D97706", icon: Clock, title: `${f.id} arrive à échéance`, sub: `${cli(f.clientId)} · ${d === 0 ? "aujourd'hui" : `dans ${d} j`} · ${fmt(reste)}`, view: "factures", id: f.uuid });
    });
  }
  devis.forEach((d) => {
    if (d.statut === "Envoyé" && d.date && daysBetween(d.date, today) >= 7) {
      items.push({ key: "dr-" + d.uuid, prio: 2, tone: T.accent, icon: Send, title: `Relancer le devis ${d.id}`, sub: `${cli(d.clientId)} · envoyé il y a ${daysBetween(d.date, today)} j · ${fmt(totals(d.lignes).ttc)}`, view: "devis", id: d.uuid });
    } else if (d.statut === "Brouillon") {
      items.push({ key: "db-" + d.uuid, prio: 3, tone: T.slate, icon: FileText, title: `Finaliser le devis ${d.id}`, sub: `${cli(d.clientId)} · brouillon`, view: "devis", id: d.uuid });
    }
  });
  return items.sort((a, b) => a.prio - b.prio);
}

const QUICK = {
  administrateur: ["devis", "facture", "client"],
  super_admin: ["devis", "facture", "client"],
  comptable: ["facture", "client"],
  commercial: ["devis", "client"],
  employe: [],
};
const QUICK_DEF = {
  devis: { label: "Nouveau devis", icon: FileText },
  facture: { label: "Nouvelle facture", icon: Receipt },
  client: { label: "Nouveau client", icon: Users },
};

function WelcomeHero({ profile, role, todo, onQuickCreate, onOpen }) {
  const isMobile = useIsMobile();
  const prenom = (profile?.nom_complet || "").split(" ")[0];
  const heure = new Date().getHours();
  const salut = heure < 18 ? "Bonjour" : "Bonsoir";
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const retards = todo.filter((t) => t.prio === 0).length;
  const resume = todo.length === 0
    ? "Tout est à jour. Rien d'urgent aujourd'hui."
    : `${todo.length} action${todo.length > 1 ? "s" : ""} à traiter${retards ? `, dont ${retards} facture${retards > 1 ? "s" : ""} en retard` : ""}.`;
  const quick = (QUICK[role] || []).map((k) => ({ kind: k, ...QUICK_DEF[k] }));

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
      <Col xs={24} lg={10}>
        <Card style={{ height: "100%", background: T.sidebar, borderColor: T.sidebar, overflow: "hidden", position: "relative" }} styles={{ body: { padding: isMobile ? 20 : 26, position: "relative", zIndex: 1, height: "100%", display: "flex", flexDirection: "column" } }}>
          <div style={{ position: "absolute", right: -60, top: -60, width: 220, height: 220, borderRadius: "50%", background: `radial-gradient(circle, ${alpha(T.gold, 30)} 0%, transparent 70%)`, pointerEvents: "none" }} />
          <div style={{ fontSize: 12.5, color: "#A9B2C6", textTransform: "capitalize" }}>{date}</div>
          <Typography.Title level={3} style={{ margin: "4px 0 6px", color: "#FFFFFF", fontFamily: "'Space Grotesk', sans-serif" }}>
            {salut}{prenom ? `, ${prenom}` : ""}
          </Typography.Title>
          <div style={{ color: "#C9D0DE", fontSize: 13.5, lineHeight: 1.6 }}>{resume}</div>
          {quick.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto", paddingTop: 20 }}>
              {quick.map((q, i) => {
                const Icon = q.icon;
                return (
                  <Button key={q.kind} type={i === 0 ? "primary" : "default"} icon={<Icon size={15} />} onClick={() => onQuickCreate(q.kind)}
                    style={i === 0 ? undefined : { background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}>
                    {q.label}
                  </Button>
                );
              })}
            </div>
          )}
        </Card>
      </Col>
      <Col xs={24} lg={14}>
        <Card
          title={<span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}>À faire</span>}
          extra={todo.length > 0 && <Tag color={retards ? "error" : "processing"} style={{ marginInlineEnd: 0 }}>{todo.length}</Tag>}
          style={{ height: "100%" }}
          styles={{ body: { padding: "6px 10px 10px" } }}
        >
          {todo.length === 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "22px 12px", color: T.inkSoft }}>
              <span style={{ width: 38, height: 38, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: alpha(T.teal, 14), color: T.teal }}><CheckCircle2 size={18} /></span>
              <div><div style={{ color: T.ink, fontWeight: 600 }}>Rien en attente</div><div style={{ fontSize: 12.5 }}>Les relances et échéances apparaîtront ici automatiquement.</div></div>
            </div>
          ) : (
            <div style={{ maxHeight: 236, overflowY: "auto" }}>
              {todo.slice(0, 12).map((t) => {
                const Icon = t.icon;
                return (
                  <div key={t.key} className="todo-row" onClick={() => onOpen(t)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 8px", borderRadius: 10, cursor: "pointer" }}>
                    <span style={{ width: 32, height: 32, borderRadius: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: alpha(t.tone, 14), color: t.tone }}><Icon size={15} /></span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{t.title}</div>
                      <div style={{ fontSize: 12, color: T.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.sub}</div>
                    </div>
                    <ArrowRight size={14} style={{ color: T.inkSoft, flexShrink: 0 }} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </Col>
    </Row>
  );
}

export function Dashboard({ role, profile, factures, devis, clients, projets, setView, onQuickCreate, onOpen }) {
  const todo = useMemo(() => buildTodo({ role, factures, devis, clients }), [role, factures, devis, clients]);
  const open = (t) => (onOpen ? onOpen(t) : setView(t.view));
  const hero = <WelcomeHero profile={profile} role={role} todo={todo} onQuickCreate={onQuickCreate} onOpen={open} />;

  let body;
  if (role === "comptable") body = <DashboardComptable devis={devis} factures={factures} clients={clients} setView={setView} />;
  else if (role === "commercial") body = <DashboardCommercial devis={devis} clients={clients} projets={projets} setView={setView} />;
  else if (role === "employe") body = <DashboardEmploye devis={devis} factures={factures} clients={clients} setView={setView} />;
  else body = <DashboardAdmin factures={factures} devis={devis} clients={clients} setView={setView} />;

  return <div>{hero}{body}</div>;
}

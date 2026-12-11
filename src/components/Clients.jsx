import React, { useState, useEffect } from "react";
import { Avatar, Descriptions, Input, Segmented } from "antd";
import { Plus, Pencil, Users as UsersIcon, UserCheck, UserPlus, FolderKanban, Mail, Phone } from "lucide-react";
import { T, fmt } from "../lib/theme";
import { td } from "../lib/tableStyles";
import { totals } from "../lib/helpers";
import { TableShell, Btn, Modal, Field, Badge, Select, EmptyState, KpiBar, PageHeader, DetailDrawer, MiniList } from "./ui";

export function Clients({ focus, clients, onSaveClient, devis, factures, projets, notify, canEdit = true, createRequest, onCreateHandled }) {
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState("Tous");
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [openedFromCreate, setOpenedFromCreate] = useState(0);
  const projetEnCoursDe = (clientId) => projets?.find((p) => p.clientId === clientId && p.statut === "En cours");
  const list = clients
    .filter((c) => (c.nom + c.societe).toLowerCase().includes(q.toLowerCase()))
    .filter((c) => filtre === "Tous" || c.statut === filtre);

  const totalClientsCount = clients.length;
  const clientsValidesCount = clients.filter((c) => c.statut === "Client").length;
  const prospectsCount = clients.filter((c) => c.statut === "Prospect" || !c.statut).length;
  const avecProjetsCount = clients.filter((c) => Boolean(projetEnCoursDe(c.id))).length;

  const kpiItems = [
    { label: "Répertoire Total", value: `${totalClientsCount}`, sub: "Contacts enregistrés", tone: T.ink, icon: UsersIcon, onClick: () => setFiltre("Tous") },
    { label: "Clients Validés", value: `${clientsValidesCount}`, sub: "Comptes actifs avec factures", tone: T.teal, icon: UserCheck, onClick: () => setFiltre("Client") },
    { label: "Prospects", value: `${prospectsCount}`, sub: "En cours de prospection", tone: T.accent, icon: UserPlus, onClick: () => setFiltre("Prospect") },
    { label: "Avec Projets En Cours", value: `${avecProjetsCount}`, sub: "Dossiers de réalisation actifs", tone: T.slate, icon: FolderKanban },
  ];

  useEffect(() => {
    if (createRequest?.kind === "client" && canEdit && createRequest.ts > openedFromCreate) {
      setOpenedFromCreate(createRequest.ts);
      setEditing({ nom: "", societe: "", email: "", tel: "", ville: "", notes: "", statut: "Prospect" });
      onCreateHandled?.();
    }
  }, [createRequest, canEdit]);
  useEffect(() => {
    if (focus?.view === "clients") { const c = clients.find((x) => x.id === focus.id); if (c) setDetail(c); }
  }, [focus]);
  const save = async (form) => {
    const { error } = await onSaveClient(form);
    notify(error ? "Échec : " + error.message : (form.id ? "Client mis à jour" : "Client ajouté"));
    if (!error) setEditing(null);
  };

  const renderCard = (c) => {
    const projet = projetEnCoursDe(c.id);
    return (
      <div onClick={() => setDetail(c)} style={{
        padding: "14px 14px 12px", cursor: "pointer", background: T.paper,
        borderBottom: `1px solid ${T.line}`, display: "flex", flexDirection: "column", gap: 8,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink, fontFamily: "'Space Grotesk', sans-serif" }}>{c.nom || "—"}</div>
            <div style={{ fontSize: 12, color: T.inkSoft, marginTop: 2 }}>{c.societe || "—"}</div>
          </div>
          <Badge statut={c.statut || "Prospect"} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.inkSoft }}>
          {(c.email || c.tel) && (
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              {c.email && <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Mail size={12} />{c.email}</span>}
              {c.tel && <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "'IBM Plex Mono', monospace" }}><Phone size={12} />{c.tel}</span>}
            </div>
          )}
          {c.ville && <div>{c.ville}</div>}
          {projet && <div style={{ fontSize: 11, color: T.accent, marginTop: 2 }}>Projet en cours : {projet.nom}</div>}
        </div>
        {canEdit && (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Btn variant="ghost" small icon={Pencil} onClick={(e) => { e?.stopPropagation?.(); setEditing(c); }}>Modifier</Btn>
          </div>
        )}
      </div>
    );
  };

  const newClient = () => setEditing({ nom: "", societe: "", email: "", tel: "", ville: "", notes: "", statut: "Prospect" });
  const kpis = kpiItems.map((k, i) => ({ ...k, active: (i === 0 && filtre === "Tous") || (i === 1 && filtre === "Client") || (i === 2 && filtre === "Prospect") }));

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Votre répertoire de prospects et de clients, avec leurs devis, factures et projets."
        actions={canEdit && <Btn icon={Plus} onClick={newClient}>Nouveau client</Btn>}
      />
      <KpiBar items={kpis} />
      <TableShell headers={["Client", "Statut", "Contact", "Ville", "Activité", ""]} onSearch={setQ}
        searchPlaceholder="Rechercher un client…"
        count={list.length}
        filters={<Segmented value={filtre} onChange={setFiltre} options={[{ value: "Tous", label: "Tous" }, { value: "Prospect", label: "Prospects" }, { value: "Client", label: "Clients validés" }]} />}
        items={list} renderCard={renderCard}
        mobileEmpty={<EmptyState icon={UsersIcon} title="Aucun client" subtitle="Ajoutez votre premier client pour commencer à créer des devis." action={canEdit && <Btn icon={Plus} onClick={newClient}>Ajouter un client</Btn>} />}>
        {list.length === 0 && (
          <tr><td colSpan={6}><EmptyState icon={UsersIcon} title={q || filtre !== "Tous" ? "Aucun résultat" : "Aucun client"} subtitle={q || filtre !== "Tous" ? "Modifiez la recherche ou le filtre." : "Ajoutez votre premier client pour commencer à créer des devis."} action={canEdit && !q && filtre === "Tous" && <Btn icon={Plus} onClick={newClient}>Ajouter un client</Btn>} /></td></tr>
        )}
        {list.map((c) => {
          const nbDevis = devis.filter((d) => d.clientId === c.id).length;
          const nbFactures = factures.filter((f) => f.clientId === c.id).length;
          const projet = projetEnCoursDe(c.id);
          return (
            <tr key={c.id} onClick={() => setDetail(c)}>
              <td style={td}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Avatar shape="square" size={34} style={{ background: T.goldSoft, color: T.ink, fontWeight: 700, flexShrink: 0 }}>{(c.societe || c.nom || "?")[0].toUpperCase()}</Avatar>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: T.ink }}>{c.nom || "—"}</div>
                    <div style={{ fontSize: 12, color: T.inkSoft }}>{c.societe || "Particulier"}</div>
                  </div>
                </div>
              </td>
              <td style={td}><Badge statut={c.statut || "Prospect"} /></td>
              <td style={td}>
                <div style={{ fontSize: 12.5 }}>{c.email || <span style={{ color: T.inkSoft }}>—</span>}</div>
                {c.tel && <div style={{ fontSize: 12, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{c.tel}</div>}
              </td>
              <td style={td}>{c.ville || <span style={{ color: T.inkSoft }}>—</span>}</td>
              <td style={td}>
                <div style={{ fontSize: 12.5 }}>{nbDevis} devis · {nbFactures} facture{nbFactures > 1 ? "s" : ""}</div>
                {projet && <div style={{ fontSize: 11.5, color: T.accent }}>Projet : {projet.nom}</div>}
              </td>
              <td style={{ ...td, textAlign: "right" }}>
                {canEdit && <Btn variant="ghost" small icon={Pencil} onClick={(e) => { e?.stopPropagation?.(); setEditing(c); }}>Modifier</Btn>}
              </td>
            </tr>
          );
        })}
      </TableShell>

      {editing && (
        <Modal title={editing.id ? "Modifier le client" : "Nouveau client"} onClose={() => setEditing(null)}>
          <ClientForm data={editing} onSave={save} />
        </Modal>
      )}

      {detail && (() => {
        const dv = devis.filter((d) => d.clientId === detail.id);
        const fc = factures.filter((f) => f.clientId === detail.id);
        const pj = (projets || []).filter((p) => p.clientId === detail.id);
        const facture = fc.reduce((s, f) => s + totals(f.lignes).ttc, 0);
        const encaisse = fc.reduce((s, f) => s + Number(f.regle || 0), 0);
        const docRow = (d) => ({ key: d.uuid || d.id, title: d.id, mono: true, sub: d.date ? new Date(d.date).toLocaleDateString("fr-FR") : undefined, right: <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}><span style={{ fontSize: 12.5 }}>{fmt(totals(d.lignes).ttc)}</span><Badge statut={d.statut} /></span> });
        return (
          <DetailDrawer
            onClose={() => setDetail(null)}
            title={detail.nom || detail.societe}
            subtitle={[detail.societe, detail.ville].filter(Boolean).join(" · ") || "Particulier"}
            avatar={(detail.societe || detail.nom || "?")[0].toUpperCase()}
            tags={<Badge statut={detail.statut || "Prospect"} />}
            actions={<>
              {canEdit && <Btn small icon={Pencil} variant="ghost" onClick={() => { setEditing(detail); setDetail(null); }}>Modifier</Btn>}
              {detail.email && <Btn small icon={Mail} variant="ghost" onClick={() => { window.location.href = `mailto:${detail.email}`; }}>E-mail</Btn>}
              {detail.tel && <Btn small icon={Phone} variant="ghost" onClick={() => { window.location.href = `tel:${detail.tel}`; }}>Appeler</Btn>}
            </>}
            stats={[
              { label: "Facturé", value: fmt(facture) },
              { label: "Encaissé", value: fmt(encaisse), tone: T.teal },
              { label: "Reste dû", value: fmt(Math.max(facture - encaisse, 0)), tone: facture - encaisse > 0 ? T.brick : undefined },
              { label: "Projets", value: String(pj.length) },
            ]}
            tabs={[
              { key: "infos", label: "Aperçu", children: (
                <Descriptions column={1} size="small" bordered items={[
                  { key: "e", label: "E-mail", children: detail.email || "—" },
                  { key: "t", label: "Téléphone", children: detail.tel || "—" },
                  { key: "v", label: "Ville", children: detail.ville || "—" },
                  { key: "n", label: "Notes", children: detail.notes || "—" },
                ]} />
              ) },
              { key: "devis", label: "Devis", count: dv.length, children: <MiniList items={dv.map(docRow)} empty="Aucun devis pour ce client." /> },
              { key: "factures", label: "Factures", count: fc.length, children: <MiniList items={fc.map(docRow)} empty="Aucune facture pour ce client." /> },
              { key: "projets", label: "Projets", count: pj.length, children: <MiniList items={pj.map((p) => ({ key: p.id, title: p.nom, right: <Badge statut={p.statut} /> }))} empty="Aucun projet pour ce client." /> },
            ]}
          />
        );
      })()}
    </div>
  );
}

function ClientForm({ data, onSave }) {
  const [form, setForm] = useState(data);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div>
      <Field label="Statut">
        <Select value={form.statut || "Prospect"} onChange={set("statut")}>
          <option value="Prospect">Prospect</option>
          <option value="Client">Client validé</option>
        </Select>
      </Field>
      <div className="grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Nom du contact"><Input value={form.nom} onChange={set("nom")} /></Field>
        <Field label="Société"><Input value={form.societe} onChange={set("societe")} /></Field>
        <Field label="Email"><Input value={form.email} onChange={set("email")} /></Field>
        <Field label="Téléphone"><Input value={form.tel} onChange={set("tel")} /></Field>
        <Field label="Ville"><Input value={form.ville} onChange={set("ville")} /></Field>
      </div>
      <Field label="Notes"><Input.TextArea style={{ height: "auto", minHeight: 70, padding: "10px 12px" }} value={form.notes} onChange={set("notes")} /></Field>
      <Btn variant="gold" onClick={() => onSave(form)}>Enregistrer</Btn>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { Segmented, Dropdown, Button } from "antd";
import { Plus, ArrowRight, Download, FileText, Edit3, Clock, CheckCircle2, DollarSign, MessageCircle, MoreHorizontal, Eye } from "lucide-react";
import { T, fmt } from "../lib/theme";
import { td } from "../lib/tableStyles";
import { totals, LOCKED_STATUTS } from "../lib/helpers";
import { TableShell, Btn, Modal, Badge, EmptyState, KpiBar, PageHeader } from "./ui";
import { DocBuilder } from "./DocBuilder";
import { DocPreview } from "./DocPreview";
import { ReminderComposer } from "./ReminderComposer";

export function Devis({ focus, devis, clients, produits, projets, entreprise, createDevis, updateDevis, marquerTransforme, creerDepuisDevis, lierProjet, notify, onPrint, canCreate = true, createRequest, onCreateHandled }) {
  const [builder, setBuilder] = useState(null); // null closed, {} new, {...doc} editing
  const [previewing, setPreviewing] = useState(null);
  const [filter, setFilter] = useState("Tous");
  const [q, setQ] = useState("");
  const [reminding, setReminding] = useState(null);
  const [openedFromCreate, setOpenedFromCreate] = useState(0);
  useEffect(() => {
    if (createRequest?.kind === "devis" && canCreate && createRequest.ts > openedFromCreate) {
      setOpenedFromCreate(createRequest.ts);
      setBuilder({});
      onCreateHandled?.();
    }
  }, [createRequest, canCreate]);
  useEffect(() => {
    if (focus?.view === "devis") { const d = devis.find((x) => x.uuid === focus.id || x.id === focus.id); if (d) setPreviewing(d); }
  }, [focus]);
  const cli = (id) => clients.find((c) => c.id === id);
  const proj = (id) => projets?.find((p) => p.id === id);
  const statuts = ["Tous", "Brouillon", "Envoyé", "Accepté", "Refusé", "Expiré"];
  const needle = q.trim().toLowerCase();
  const list = devis
    .filter((d) => filter === "Tous" || d.statut === filter)
    .filter((d) => !needle || [d.id, cli(d.clientId)?.societe, cli(d.clientId)?.nom, proj(d.projetId)?.nom].filter(Boolean).join(" ").toLowerCase().includes(needle));
  const canEditDoc = (d) => !LOCKED_STATUTS.includes(d.statut);

  const totalDevisCount = devis.length;
  const brouillonsCount = devis.filter((d) => d.statut === "Brouillon").length;
  const enAttenteCount = devis.filter((d) => d.statut === "Envoyé").length;
  const acceptesCount = devis.filter((d) => d.statut === "Accepté").length;
  const totalEstimeTTC = devis.reduce((s, d) => s + totals(d.lignes, d.remiseGlobale).ttc, 0);

  const kpiItems = [
    { label: "Total Devis", value: `${totalDevisCount}`, sub: "Tous statuts confondus", tone: T.ink, icon: FileText, onClick: () => setFilter("Tous") },
    { label: "Brouillons", value: `${brouillonsCount}`, sub: "En cours de préparation", tone: T.slate, icon: Edit3, onClick: () => setFilter("Brouillon") },
    { label: "Devis Envoyés", value: `${enAttenteCount}`, sub: "En attente de signature", tone: T.accent, icon: Clock, onClick: () => setFilter("Envoyé") },
    { label: "Devis Acceptés", value: `${acceptesCount}`, sub: "Validés par les clients", tone: T.teal, icon: CheckCircle2, onClick: () => setFilter("Accepté") },
    { label: "Volume Déclaré TTC", value: fmt(totalEstimeTTC), sub: "Total devisé cumulé", tone: T.slate, icon: DollarSign },
  ];

  const kpis = kpiItems.map((k, i) => ({ ...k, active: ["Tous", "Brouillon", "Envoyé", "Accepté"][i] === filter }));
  const newDevis = () => setBuilder({});
  const rowMenu = (d) => ({
    items: [
      { key: "voir", label: "Aperçu", icon: <Eye size={14} />, onClick: () => setPreviewing(d) },
      canCreate && canEditDoc(d) && { key: "edit", label: "Modifier", icon: <Edit3 size={14} />, onClick: () => setBuilder(d) },
      canCreate && d.statut === "Envoyé" && { key: "relance", label: "Relancer", icon: <MessageCircle size={14} />, onClick: () => setReminding(d) },
      canCreate && d.statut !== "Brouillon" && { key: "facturer", label: "Transformer en facture", icon: <ArrowRight size={14} />, onClick: () => transformer(d) },
      { type: "divider" },
      { key: "pdf", label: "Télécharger le PDF", icon: <Download size={14} />, onClick: () => onPrint(d, "devis", cli(d.clientId)) },
    ].filter(Boolean),
  });

  const renderCard = (d) => (
    <div onClick={() => setPreviewing(d)} style={{ padding: "14px 14px 12px", cursor: "pointer", background: T.paper, borderBottom: `1px solid ${T.line}`, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13.5, fontWeight: 600 }}>{d.id}</div>
          <div style={{ fontSize: 12, color: T.inkSoft, marginTop: 2 }}>{cli(d.clientId)?.societe || cli(d.clientId)?.nom || "—"}{proj(d.projetId) ? ` · ${proj(d.projetId).nom}` : ""}</div>
        </div>
        <Badge statut={d.statut} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }} onClick={(e) => e.stopPropagation()}>
        <div>
          <div style={{ fontSize: 11.5, color: T.inkSoft }}>{d.date ? new Date(d.date).toLocaleDateString("fr-FR") : ""}</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, fontWeight: 600 }}>{fmt(totals(d.lignes, d.remiseGlobale).ttc)}</div>
        </div>
        <span style={{ display: "inline-flex", gap: 6 }}>
          {canCreate && d.statut === "Envoyé" && <Btn variant="ghost" small icon={MessageCircle} onClick={() => setReminding(d)}>Relancer</Btn>}
          {canCreate && d.statut === "Accepté" && <Btn variant="ghost" small icon={ArrowRight} onClick={() => transformer(d)}>Facturer</Btn>}
          <Dropdown menu={rowMenu(d)} trigger={["click"]} placement="bottomRight">
            <Button size="small" icon={<MoreHorizontal size={16} />} aria-label="Plus d'actions" />
          </Dropdown>
        </span>
      </div>
    </div>
  );

  const save = async (data) => {
    if (builder?.uuid) {
      await updateDevis(builder, data);
      notify("Devis mis à jour");
    } else {
      await createDevis(data);
      notify("Devis créé");
    }
    setBuilder(null);
    setPreviewing(null);
  };

  const transformer = async (d) => {
    const numero = await creerDepuisDevis(d);
    await marquerTransforme(d, numero);
    notify("Devis transformé en facture");
    setPreviewing(null);
  };

  return (
    <div>
      <PageHeader
        title="Devis"
        subtitle="Préparez, envoyez et suivez vos propositions commerciales jusqu'à la facture."
        actions={canCreate && <Btn icon={Plus} onClick={newDevis}>Nouveau devis</Btn>}
      />
      <KpiBar items={kpis} />
      <TableShell headers={["N°", "Client", "Projet", "Date", "Montant TTC", "Statut", ""]} onSearch={setQ} searchPlaceholder="N°, client, projet…"
        count={list.length}
        filters={<Segmented value={filter} onChange={setFilter} options={statuts.map((s) => ({ value: s, label: s }))} />}
        items={list.map((d) => ({ ...d, key: d.uuid }))} renderCard={renderCard}
        mobileEmpty={<EmptyState icon={FileText} title="Aucun devis" subtitle="Créez votre premier devis pour démarrer." />}>
        {list.length === 0 && (
          <tr><td colSpan={7}><EmptyState icon={FileText} title={needle || filter !== "Tous" ? "Aucun résultat" : "Aucun devis"} subtitle={needle || filter !== "Tous" ? "Modifiez la recherche ou le filtre." : "Créez votre premier devis pour démarrer."} action={canCreate && !needle && filter === "Tous" && <Btn icon={Plus} onClick={newDevis}>Créer un devis</Btn>} /></td></tr>
        )}
        {list.map((d) => (
          <tr key={d.uuid} onClick={() => setPreviewing(d)}>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>{d.id}</td>
            <td style={td}>
              <div style={{ fontWeight: 600 }}>{cli(d.clientId)?.societe || cli(d.clientId)?.nom || "—"}</div>
              {cli(d.clientId)?.societe && <div style={{ fontSize: 12, color: T.inkSoft }}>{cli(d.clientId)?.nom}</div>}
            </td>
            <td style={{ ...td, color: proj(d.projetId) ? T.ink : T.inkSoft }}>{proj(d.projetId)?.nom || "—"}</td>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace" }}>{d.date ? new Date(d.date).toLocaleDateString("fr-FR") : "—"}</td>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, textAlign: "right" }}>{fmt(totals(d.lignes, d.remiseGlobale).ttc)}</td>
            <td style={td}><Badge statut={d.statut} /></td>
            <td style={{ ...td, textAlign: "right" }}>
              <span onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                {canCreate && d.statut === "Envoyé" && <Btn variant="ghost" small icon={MessageCircle} onClick={() => setReminding(d)}>Relancer</Btn>}
                {canCreate && d.statut === "Accepté" && <Btn variant="ghost" small icon={ArrowRight} onClick={() => transformer(d)}>Facturer</Btn>}
                <Dropdown menu={rowMenu(d)} trigger={["click"]} placement="bottomRight">
                  <Button type="text" size="small" icon={<MoreHorizontal size={16} />} aria-label="Plus d'actions" />
                </Dropdown>
              </span>
            </td>
          </tr>
        ))}
      </TableShell>

      {previewing && (
        <Modal title={`Aperçu — ${previewing.id}`} onClose={() => setPreviewing(null)} wide>
          <DocPreview doc={previewing} client={cli(previewing.clientId)}
            onDownload={() => onPrint(previewing, "devis", cli(previewing.clientId))}
            onEdit={canCreate && canEditDoc(previewing) ? () => { setBuilder(previewing); setPreviewing(null); } : null}
            lockedNote={!canEditDoc(previewing) ? "Ce devis est verrouillé : son statut ne permet plus de modification." : null}
            editNote={previewing.statut === "Envoyé" ? "Une modification à ce stade sera enregistrée dans l'historique de traçabilité." : null}
            projets={canCreate ? projets : null}
            onLinkProjet={canCreate ? async (projetId) => {
              const { error } = await lierProjet(previewing, projetId);
              notify(error ? "Échec : " + error.message : "Projet mis à jour");
              setPreviewing((p) => (p ? { ...p, projetId } : p));
            } : null}
          />
          {canCreate && previewing.statut === "Envoyé" && (
            <div style={{ marginTop: 16 }}>
              <Btn variant="ghost" icon={MessageCircle} onClick={() => { setReminding(previewing); setPreviewing(null); }}>Préparer une relance</Btn>
            </div>
          )}
        </Modal>
      )}

      {reminding && (
        <Modal title={`Relancer — ${reminding.id}`} onClose={() => setReminding(null)}>
          <ReminderComposer doc={reminding} client={cli(reminding.clientId)} entreprise={entreprise} type="devis" notify={notify} />
        </Modal>
      )}

      {builder && (
        <Modal title={builder.uuid ? `Modifier — ${builder.id}` : "Nouveau devis"} onClose={() => setBuilder(null)} extraWide>
          <DocBuilder clients={clients} produits={produits} projets={projets} entreprise={entreprise} onSave={save} docType="devis" initial={builder.uuid ? builder : null} onClose={() => setBuilder(null)} />
        </Modal>
      )}
    </div>
  );
}

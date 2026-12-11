import React, { useState, useEffect } from "react";
import { Input, Segmented, Tag, Dropdown, Button, Progress } from "antd";
import { Plus, Printer, Trash2, CheckCircle2, Receipt, Clock, AlertTriangle, DollarSign, MessageCircle, Eye, MoreHorizontal, Wallet } from "lucide-react";
import { T, fmt } from "../lib/theme";
import { td } from "../lib/tableStyles";
import { totals, montantEncaisseTotal } from "../lib/helpers";
import { TableShell, Btn, Modal, Badge, Field, Select, EmptyState, Timeline, KpiBar, DateInput, PageHeader } from "./ui";
import { DocBuilder } from "./DocBuilder";
import { DocPreview } from "./DocPreview";
import { ReminderComposer } from "./ReminderComposer";

export function Factures({ focus, factures, clients, produits, projets, paiements = [], entreprise, createFacture, enregistrerPaiement, marquerProjetTermine, lierProjet, deleteFacture, notify, onPrint, canManage = true, canDelete = false, createRequest, onCreateHandled }) {
  const [creating, setCreating] = useState(false);
  const [previewing, setPreviewing] = useState(null);
  const [filter, setFilter] = useState("Tous");
  const [q, setQ] = useState("");
  const [projetsTerminesUniquement, setProjetsTerminesUniquement] = useState(false);
  const [paying, setPaying] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [reminding, setReminding] = useState(null);
  const [openedFromCreate, setOpenedFromCreate] = useState(0);
  useEffect(() => {
    if (createRequest?.kind === "facture" && canManage && createRequest.ts > openedFromCreate) {
      setOpenedFromCreate(createRequest.ts);
      setCreating(true);
      onCreateHandled?.();
    }
  }, [createRequest, canManage]);
  useEffect(() => {
    if (focus?.view === "factures") { const f = factures.find((x) => x.uuid === focus.id || x.id === focus.id); if (f) setPreviewing(f); }
  }, [focus]);
  const cli = (id) => clients.find((c) => c.id === id);
  const proj = (id) => projets?.find((p) => p.id === id);
  const statuts = ["Tous", "Brouillon", "Envoyée", "Payée", "Partiellement payée", "En retard", "Annulée"];
  const list = factures
    .filter((f) => filter === "Tous" || f.statut === filter)
    .filter((f) => !projetsTerminesUniquement || f.projetTermine)
    .filter((f) => { const n = q.trim().toLowerCase(); return !n || [f.id, cli(f.clientId)?.societe, cli(f.clientId)?.nom, proj(f.projetId)?.nom].filter(Boolean).join(" ").toLowerCase().includes(n); });

  const totalFacturesCount = factures.length;
  const payeesCount = factures.filter((f) => f.statut === "Payée").length;
  const impayeesCount = factures.filter((f) => ["Envoyée", "Partiellement payée"].includes(f.statut)).length;
  const enRetardCount = factures.filter((f) => f.statut === "En retard").length;
  const canRemind = (facture) => ["Envoyée", "Partiellement payée", "En retard"].includes(facture.statut);
  const totalEncaisse = montantEncaisseTotal(factures);

  const kpiItems = [
    { label: "Total Factures", value: `${totalFacturesCount}`, sub: "Toutes factures émises", tone: T.ink, icon: Receipt, onClick: () => setFilter("Tous") },
    { label: "Factures Payées", value: `${payeesCount}`, sub: "Règlements intégralement perçus", tone: T.teal, icon: CheckCircle2, onClick: () => setFilter("Payée") },
    { label: "En Attente / Partiel", value: `${impayeesCount}`, sub: "Règlements en cours", tone: T.accent, icon: Clock, onClick: () => setFilter("Envoyée") },
    { label: "Factures en Retard", value: `${enRetardCount}`, sub: "Échéances dépassées", tone: T.brick, icon: AlertTriangle, onClick: () => setFilter("En retard") },
    { label: "Total Encaissé", value: fmt(totalEncaisse), sub: "Règlements cumulés perçus", tone: T.teal, icon: DollarSign },
  ];

  const kpis = kpiItems.map((k, i) => ({ ...k, active: ["Tous", "Payée", "Envoyée", "En retard"][i] === filter }));
  const isOverdue = (f) => f.statut === "En retard" || (f.echeance && !["Payée", "Annulée", "Brouillon"].includes(f.statut) && new Date(f.echeance) < new Date(new Date().toDateString()));
  const rowMenu = (f) => ({
    items: [
      { key: "voir", label: "Aperçu", icon: <Eye size={14} />, onClick: () => setPreviewing(f) },
      canManage && canRemind(f) && { key: "relance", label: "Relancer", icon: <MessageCircle size={14} />, onClick: () => setReminding(f) },
      canManage && f.statut === "Payée" && !f.projetTermine && { key: "term", label: "Marquer terminé", icon: <CheckCircle2 size={14} />, onClick: () => marquerTermine(f) },
      { key: "pdf", label: "Télécharger le PDF", icon: <Printer size={14} />, onClick: () => onPrint(f, "facture", cli(f.clientId)) },
      canDelete && { type: "divider" },
      canDelete && { key: "del", label: "Supprimer", danger: true, icon: <Trash2 size={14} />, onClick: () => setDeleting(f) },
    ].filter(Boolean),
  });

  const save = async (data) => {
    await createFacture(data);
    notify("Facture créée");
    setCreating(false);
  };

  const payer = async (montant, mode, date) => {
    await enregistrerPaiement(paying, montant, mode, date);
    notify("Paiement enregistré");
    setPaying(null);
  };

  const marquerTermine = async (facture) => {
    const { error } = await marquerProjetTermine(facture);
    notify(error ? "Échec : " + error.message : "Projet marqué comme terminé");
    setPreviewing(null);
  };

  const confirmerSuppression = async () => {
    const { error } = await deleteFacture(deleting);
    notify(error ? "Suppression refusée : " + error.message : "Facture supprimée");
    setDeleting(null);
  };

  const renderCard = (f) => (
    <div onClick={() => setPreviewing(f)} style={{
      padding: "14px 14px 12px", cursor: "pointer", background: T.paper,
      borderBottom: `1px solid ${T.line}`, display: "flex", flexDirection: "column", gap: 8,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13.5, fontWeight: 600, color: T.ink }}>{f.id}</div>
          <div style={{ fontSize: 12, color: T.inkSoft, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {cli(f.clientId)?.societe || cli(f.clientId)?.nom || "—"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
          <Badge statut={f.statut} />
          {f.projetTermine && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, color: T.teal }}>
              <CheckCircle2 size={11} /> Terminé
            </span>
          )}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ fontSize: 11.5, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace" }}>Éch. {f.echeance}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, fontWeight: 600, color: T.ink }}>{fmt(totals(f.lignes, f.remiseGlobale).ttc)}</div>
      </div>
      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }} onClick={(e) => e.stopPropagation()}>
        {canManage && f.statut !== "Payée" && f.statut !== "Annulée" && (
          <Btn variant="ghost" small icon={Wallet} onClick={() => setPaying(f)}>Encaisser</Btn>
        )}
        <Dropdown menu={rowMenu(f)} trigger={["click"]} placement="bottomRight">
          <Button size="small" icon={<MoreHorizontal size={16} />} aria-label="Plus d'actions" />
        </Dropdown>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Factures"
        subtitle="Suivez vos encaissements, relancez les retards et enregistrez les paiements."
        actions={canManage && <Btn icon={Plus} onClick={() => setCreating(true)}>Nouvelle facture</Btn>}
      />
      <KpiBar items={kpis} />
      <TableShell headers={["N°", "Client", "Projet", "Échéance", "Montant TTC", "Réglé", "Statut", ""]} onSearch={setQ} searchPlaceholder="N°, client, projet…"
        count={list.length}
        filters={<>
          <Segmented value={filter} onChange={setFilter} options={statuts.map((s) => ({ value: s, label: s }))} />
          <Tag.CheckableTag checked={projetsTerminesUniquement} onChange={setProjetsTerminesUniquement}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 20, border: `1px solid ${T.line}` }}>
            <CheckCircle2 size={13} /> Projets terminés
          </Tag.CheckableTag>
        </>}
        items={list} renderCard={renderCard}
        mobileEmpty={<EmptyState icon={Receipt} title="Aucune facture" subtitle="Vos factures apparaîtront ici." />}>
        {list.length === 0 && (
          <tr><td colSpan={8}><EmptyState icon={Receipt} title={q || filter !== "Tous" || projetsTerminesUniquement ? "Aucun résultat" : "Aucune facture"} subtitle={q || filter !== "Tous" || projetsTerminesUniquement ? "Modifiez la recherche ou les filtres." : "Vos factures apparaîtront ici."} action={canManage && !q && filter === "Tous" && <Btn icon={Plus} onClick={() => setCreating(true)}>Créer une facture</Btn>} /></td></tr>
        )}
        {list.map((f) => {
          const ttc = totals(f.lignes, f.remiseGlobale).ttc;
          const pct = ttc > 0 ? Math.min(100, Math.round((Number(f.regle || 0) / ttc) * 100)) : 0;
          const late = isOverdue(f);
          return (
            <tr key={f.uuid} onClick={() => setPreviewing(f)}>
              <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>{f.id}</td>
              <td style={td}>
                <div style={{ fontWeight: 600 }}>{cli(f.clientId)?.societe || cli(f.clientId)?.nom || "—"}</div>
                {cli(f.clientId)?.societe && <div style={{ fontSize: 12, color: T.inkSoft }}>{cli(f.clientId)?.nom}</div>}
              </td>
              <td style={{ ...td, color: proj(f.projetId) ? T.ink : T.inkSoft }}>{proj(f.projetId)?.nom || "—"}</td>
              <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", color: late ? T.brick : undefined, fontWeight: late ? 600 : undefined }}>
                {f.echeance ? new Date(f.echeance).toLocaleDateString("fr-FR") : "—"}
              </td>
              <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, textAlign: "right" }}>{fmt(ttc)}</td>
              <td style={{ ...td, minWidth: 110 }}>
                <Progress percent={pct} size="small" strokeColor={pct >= 100 ? T.teal : T.secondary} showInfo={false} style={{ margin: 0 }} />
                <div style={{ fontSize: 11.5, color: T.inkSoft }}>{pct} %</div>
              </td>
              <td style={td}>
                <Badge statut={f.statut} />
                {f.projetTermine && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginLeft: 6, fontSize: 11, color: T.teal }}>
                    <CheckCircle2 size={12} /> Terminé
                  </span>
                )}
              </td>
              <td style={{ ...td, textAlign: "right" }}>
                <span onClick={(e) => e.stopPropagation()} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                  {canManage && f.statut !== "Payée" && f.statut !== "Annulée" && (
                    <Btn variant="ghost" small icon={Wallet} onClick={() => setPaying(f)}>Encaisser</Btn>
                  )}
                  <Dropdown menu={rowMenu(f)} trigger={["click"]} placement="bottomRight">
                    <Button type="text" size="small" icon={<MoreHorizontal size={16} />} aria-label="Plus d'actions" />
                  </Dropdown>
                </span>
              </td>
            </tr>
          );
        })}
      </TableShell>

      {previewing && (
        <Modal title={`Facture — ${previewing.id}`} onClose={() => setPreviewing(null)} wide>
          <DocPreview doc={previewing} client={cli(previewing.clientId)}
            onDownload={() => onPrint(previewing, "facture", cli(previewing.clientId))}
            extraInfo={
              <div>
                <div style={{ display: "flex", gap: 20, fontSize: 12.5, color: T.inkSoft, marginBottom: previewing.projetTermine ? 10 : 16, flexWrap: "wrap" }}>
                  <div>Échéance : <b style={{ color: T.ink, fontFamily: "'IBM Plex Mono', monospace" }}>{previewing.echeance}</b></div>
                  <div>Réglé : <b style={{ color: T.teal, fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(previewing.regle || 0)}</b></div>
                  <div>Reste à payer : <b style={{ color: T.brick, fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(totals(previewing.lignes).ttc - (previewing.regle || 0))}</b></div>
                </div>
                {previewing.projetTermine && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, background: T.tealSoft, color: T.teal, borderRadius: 8, padding: "9px 12px", fontSize: 12.5, marginBottom: 16 }}>
                    <CheckCircle2 size={14} /> Facture marquée comme terminée le {previewing.termineLe}
                  </div>
                )}
                {paiements.filter((p) => p.factureId === previewing.uuid).length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5, marginBottom: 10 }}>Historique des paiements</div>
                    <Timeline items={paiements.filter((p) => p.factureId === previewing.uuid)
                      .slice().sort((a, b) => (a.date < b.date ? 1 : -1))
                      .map((p) => ({ title: fmt(p.montant), date: p.date, detail: p.mode }))} />
                  </div>
                )}
              </div>
            }
            projets={canManage ? projets : null}
            onLinkProjet={canManage ? async (projetId) => {
              const { error } = await lierProjet(previewing, projetId);
              notify(error ? "Échec : " + error.message : "Projet mis à jour");
              setPreviewing((p) => (p ? { ...p, projetId } : p));
            } : null}
          />
          {canManage && previewing.statut !== "Payée" && previewing.statut !== "Annulée" && (
            <div style={{ marginTop: -8, marginBottom: 4, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Btn variant="primary" onClick={() => { setPaying(previewing); setPreviewing(null); }}>Enregistrer un paiement</Btn>
              {canRemind(previewing) && <Btn variant="ghost" icon={MessageCircle} onClick={() => { setReminding(previewing); setPreviewing(null); }}>Préparer une relance</Btn>}
            </div>
          )}
          {canManage && previewing.statut === "Payée" && !previewing.projetTermine && (
            <div style={{ marginTop: -8, marginBottom: 4 }}>
              <Btn variant="primary" icon={CheckCircle2} onClick={() => marquerTermine(previewing)}>Marquer cette facture comme terminée</Btn>
            </div>
          )}
        </Modal>
      )}

      {creating && (
        <Modal title="Nouvelle facture" onClose={() => setCreating(false)} extraWide>
          <DocBuilder clients={clients} produits={produits} projets={projets} entreprise={entreprise} onSave={save} docType="facture" onClose={() => setCreating(false)} />
        </Modal>
      )}
      {paying && (
        <Modal title={`Paiement — ${paying.id}`} onClose={() => setPaying(null)}>
          <PaiementForm facture={paying} onSave={payer} />
        </Modal>
      )}
      {reminding && (
        <Modal title={`Relancer — ${reminding.id}`} onClose={() => setReminding(null)}>
          <ReminderComposer doc={reminding} client={cli(reminding.clientId)} entreprise={entreprise} type="facture" notify={notify} />
        </Modal>
      )}
      {deleting && (
        <Modal title={`Supprimer ${deleting.id} ?`} onClose={() => setDeleting(null)}>
          <p style={{ fontSize: 13, color: T.inkSoft, lineHeight: 1.7, marginBottom: 20 }}>
            Cette action est <b>définitive</b> et supprimera aussi ses lignes, ses détails de
            prestation et son historique de paiement. Le client <b>{cli(deleting.clientId)?.societe}</b> ne
            verra plus cette facture.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="danger" onClick={confirmerSuppression}>Oui, supprimer définitivement</Btn>
            <Btn variant="ghost" onClick={() => setDeleting(null)}>Annuler</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PaiementForm({ facture, onSave }) {
  const t = totals(facture.lignes).ttc;
  const resteA = t - (facture.regle || 0);
  const [montant, setMontant] = useState(resteA);
  const [mode, setMode] = useState("Virement");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  return (
    <div>
      <div style={{ fontSize: 13, color: T.inkSoft, marginBottom: 14 }}>Reste à payer : <b style={{ fontFamily: "'IBM Plex Mono', monospace", color: T.ink }}>{fmt(resteA)}</b></div>
      <Field label="Montant reçu (FCFA)"><Input type="number" value={montant} onChange={(e) => setMontant(e.target.value)} /></Field>
      <Field label="Date d'encaissement"><DateInput value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label="Mode de paiement">
        <Select value={mode} onChange={(e) => setMode(e.target.value)}>
          {["Espèces", "Virement", "Mobile Money", "Chèque", "Carte bancaire"].map((m) => <option key={m}>{m}</option>)}
        </Select>
      </Field>
      <Btn variant="gold" onClick={() => onSave(montant, mode, date)}>Confirmer le paiement</Btn>
    </div>
  );
}

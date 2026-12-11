import React, { useEffect, useRef, useState } from "react";
import { Button, Input, Progress, Segmented } from "antd";
import { Plus, Pencil, FolderKanban, Link2, X, Trash2, Clock, CheckCircle2, AlertCircle, DollarSign, CalendarClock, ListTodo, Paperclip, Download, Upload } from "lucide-react";
import { T, fmt } from "../lib/theme";
import { td } from "../lib/tableStyles";
import { totals, montantEncaisseTotal, alerteTache, SEUIL_ALERTE_JOURS } from "../lib/helpers";
import { formatTaille, telechargerFichier } from "../lib/fichierUtils";
import { FICHIER_CATEGORIES } from "../lib/useFichiersProjets";
import { IconeFichier, CategorieBadge, FichierApercu } from "./FichierApercu";
import { TableShell, Btn, Modal, Field, Select, Badge, Card, EmptyState, KpiBar, DateInput, PageHeader, DetailDrawer } from "./ui";

const formatHorodatage = (iso) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

const STATUTS = ["En cours", "Terminé", "Annulé"];
const STATUT_TONE = { "En cours": T.slate, "Terminé": T.teal, "Annulé": T.brick };
const STATUTS_TACHE = ["À faire", "En cours", "Terminée", "Bloquée"];

function formatDate(iso) { return iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR") : "—"; }

function TacheAlerteBadge({ tache }) {
  const alr = alerteTache(tache);
  if (!alr) return null;
  if (alr.level === "retard") return <Badge statut="En retard" />;
  return (
    <span style={{ background: T.goldSoft, color: T.accent, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, letterSpacing: 0.4, textTransform: "uppercase", padding: "3px 8px", borderRadius: 20, border: `1px solid ${T.gold}33`, whiteSpace: "nowrap", fontWeight: 600 }}>
      {alr.jours === 0 ? "Aujourd'hui" : `J-${alr.jours}`}
    </span>
  );
}

export function Projets({ focus, projets, clients, devis, factures, prestataires = [], liensPrestataires = [], taches = [], fichiersProjets = [], affecterPrestataire, detacherPrestataire, saveTache, deleteTache, saveProjet, changerStatut, deleteProjet, lierDevis, lierFacture, uploadFichier, supprimerFichier, notify, canManage = true, canDelete = false }) {
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState("Tous");
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [editingTache, setEditingTache] = useState(null);
  const [fichierEnPreview, setFichierEnPreview] = useState(null);

  const cli = (id) => clients.find((c) => c.id === id);
  const devisDe = (projetId) => devis.filter((d) => d.projetId === projetId);
  const facturesDe = (projetId) => factures.filter((f) => f.projetId === projetId);
  const montantEncaisseDe = (projetId) => montantEncaisseTotal(facturesDe(projetId));
  const prestatairesDe = (projetId) => liensPrestataires.filter((l) => l.projetId === projetId);
  const prestataireDe = (id) => prestataires.find((p) => p.id === id);
  const tachesDuProjet = (projetId) => taches.filter((t) => t.projetId === projetId);
  const fichiersDe = (projetId) => fichiersProjets.filter((f) => f.projetId === projetId);

  const list = projets
    .filter((p) => (p.nom + (cli(p.clientId)?.societe || "")).toLowerCase().includes(q.toLowerCase()))
    .filter((p) => filtre === "Tous" || p.statut === filtre);
  const avancementDe = (projetId) => { const t = tachesDuProjet(projetId); return t.length ? Math.round((t.filter((x) => x.statut === "Terminée").length / t.length) * 100) : null; };
  useEffect(() => {
    if (focus?.view === "projets") { const p = projets.find((x) => x.id === focus.id); if (p) setDetail(p); }
  }, [focus]);
  // garde la fiche ouverte synchronisée avec les données rechargées
  const detailCourant = detail ? (projets.find((p) => p.id === detail.id) ? { ...projets.find((p) => p.id === detail.id), statut: detail.statut } : detail) : null;

  const totalProjets = projets.length;
  const enCoursCount = projets.filter((p) => p.statut === "En cours").length;
  const terminesCount = projets.filter((p) => p.statut === "Terminé").length;
  const enAttenteCount = projets.filter((p) => p.statut === "En attente" || p.statut === "Annulé").length;
  const totalEncaisseProjets = projets.reduce((sum, p) => sum + montantEncaisseDe(p.id), 0);

  const kpis = [
    { label: "Total Projets", value: `${totalProjets}`, sub: "Dossiers enregistrés", tone: T.ink, icon: FolderKanban, onClick: () => setFiltre("Tous"), active: filtre === "Tous" },
    { label: "Projets En Cours", value: `${enCoursCount}`, sub: "Production / exécution", tone: T.accent, icon: Clock, onClick: () => setFiltre("En cours"), active: filtre === "En cours" },
    { label: "Projets Terminés", value: `${terminesCount}`, sub: "Livrés & clôturés", tone: T.teal, icon: CheckCircle2, onClick: () => setFiltre("Terminé"), active: filtre === "Terminé" },
    { label: "En Attente / Annulés", value: `${enAttenteCount}`, sub: "Stand-by ou annulés", tone: T.brick, icon: AlertCircle, onClick: () => setFiltre("Annulé"), active: filtre === "Annulé" },
    { label: "Encaissements Projets", value: fmt(totalEncaisseProjets), sub: "Total réglé sur factures liées", tone: T.slate, icon: DollarSign },
  ];

  const renderCard = (p) => {
    const av = avancementDe(p.id);
    return (
      <div onClick={() => setDetail(p)} style={{ padding: "14px 14px 12px", cursor: "pointer", background: T.paper, borderBottom: `1px solid ${T.line}`, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.nom}</div>
            <div style={{ fontSize: 12, color: T.inkSoft, marginTop: 2 }}>{cli(p.clientId)?.societe || "Sans client"}</div>
          </div>
          <Badge statut={p.statut} />
        </div>
        {av != null && <Progress percent={av} size="small" strokeColor={av === 100 ? T.teal : T.secondary} style={{ margin: 0 }} />}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.inkSoft }}>
          <span>{devisDe(p.id).length} devis · {facturesDe(p.id).length} fact. · {prestatairesDe(p.id).length} prest.</span>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: T.ink, fontWeight: 600 }}>{fmt(montantEncaisseDe(p.id))}</span>
        </div>
      </div>
    );
  };

  const save = async (form) => {
    const { error } = await saveProjet(form);
    notify(error ? "Échec : " + error.message : (form.id ? "Projet mis à jour" : "Projet créé"));
    if (!error) setEditing(null);
  };

  const changer = async (projetId, statut) => {
    const { error } = await changerStatut(projetId, statut);
    notify(error ? "Échec : " + error.message : "Statut du projet mis à jour");
    setDetail((d) => (d ? { ...d, statut } : d));
  };

  const confirmerSuppression = async () => {
    const { error } = await deleteProjet(deleting.id);
    notify(error ? "Suppression refusée : " + error.message : "Projet supprimé (les devis/factures liés sont conservés, simplement détachés)");
    setDeleting(null);
    setDetail(null);
  };

  const telechargerFichierHandler = async (fichier) => {
    const { error } = await telechargerFichier(fichier);
    notify(error ? "Échec du téléchargement : " + error.message : "Téléchargement démarré");
  };

  const supprimerFichierHandler = async (fichier) => {
    const { error } = await supprimerFichier(fichier);
    notify(error ? "Suppression refusée : " + error.message : "Fichier supprimé");
  };

  return (
    <div>
      <PageHeader
        title="Projets"
        subtitle="Regroupez devis, factures, prestataires et fichiers autour de chaque réalisation."
        actions={canManage && <Btn icon={Plus} onClick={() => setEditing({ nom: "", description: "", clientId: "" })}>Nouveau projet</Btn>}
      />
      <KpiBar items={kpis} />
      <TableShell headers={["Projet", "Statut", "Avancement", "Documents", "Équipe", "Encaissé", ""]} onSearch={setQ}
        searchPlaceholder="Rechercher un projet…"
        count={list.length}
        filters={<Segmented value={filtre} onChange={setFiltre} options={["Tous", ...STATUTS].map((s) => ({ value: s, label: s }))} />}
        items={list} renderCard={renderCard}
        mobileEmpty={<EmptyState icon={FolderKanban} title="Aucun projet" subtitle="Regroupez vos devis et factures par projet pour un meilleur suivi." />}>
        {list.length === 0 && (
          <tr><td colSpan={7}><EmptyState icon={FolderKanban} title={q || filtre !== "Tous" ? "Aucun résultat" : "Aucun projet"} subtitle={q || filtre !== "Tous" ? "Modifiez la recherche ou le filtre." : "Regroupez vos devis et factures par projet pour un meilleur suivi."} action={canManage && !q && filtre === "Tous" && <Btn icon={Plus} onClick={() => setEditing({ nom: "", description: "", clientId: "" })}>Créer un projet</Btn>} /></td></tr>
        )}
        {list.map((p) => {
          const av = avancementDe(p.id);
          return (
            <tr key={p.id} onClick={() => setDetail(p)}>
              <td style={td}>
                <div style={{ fontWeight: 600, color: T.ink }}>{p.nom}</div>
                <div style={{ fontSize: 12, color: T.inkSoft }}>{cli(p.clientId)?.societe || "Sans client"}</div>
              </td>
              <td style={td}><Badge statut={p.statut} /></td>
              <td style={{ ...td, minWidth: 130 }}>
                {av == null ? <span style={{ fontSize: 12, color: T.inkSoft }}>Aucune tâche</span> : (
                  <>
                    <Progress percent={av} size="small" showInfo={false} strokeColor={av === 100 ? T.teal : T.secondary} style={{ margin: 0 }} />
                    <div style={{ fontSize: 11.5, color: T.inkSoft }}>{av} % des tâches</div>
                  </>
                )}
              </td>
              <td style={{ ...td, fontSize: 12.5 }}>{devisDe(p.id).length} devis · {facturesDe(p.id).length} fact.{fichiersDe(p.id).length > 0 && <div style={{ fontSize: 11.5, color: T.inkSoft }}>{fichiersDe(p.id).length} fichier{fichiersDe(p.id).length > 1 ? "s" : ""}</div>}</td>
              <td style={{ ...td, fontSize: 12.5 }}>{prestatairesDe(p.id).length ? `${prestatairesDe(p.id).length} prestataire${prestatairesDe(p.id).length > 1 ? "s" : ""}` : <span style={{ color: T.inkSoft }}>—</span>}</td>
              <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, textAlign: "right" }}>{fmt(montantEncaisseDe(p.id))}</td>
              <td style={{ ...td, textAlign: "right" }}>
                {canManage && <Btn variant="ghost" small icon={Pencil} onClick={(e) => { e?.stopPropagation?.(); setEditing(p); }}>Modifier</Btn>}
              </td>
            </tr>
          );
        })}
      </TableShell>

      {editing && (
        <Modal title={editing.id ? "Modifier le projet" : "Nouveau projet"} onClose={() => setEditing(null)}>
          <ProjetForm data={editing} clients={clients} onSave={save} />
        </Modal>
      )}

      {detailCourant && (() => {
        const pr = detailCourant;
        const fl = facturesDe(pr.id);
        const factureTotal = fl.reduce((s, f) => s + totals(f.lignes).ttc, 0);
        const av = avancementDe(pr.id);
        const section = (key) => <ProjetDetail section={key}
            projet={detailCourant} client={cli(detailCourant.clientId)}
            devisLies={devisDe(detailCourant.id)} facturesLiees={facturesDe(detailCourant.id)}
            montantEncaisse={montantEncaisseDe(detailCourant.id)}
            devisDisponibles={devis.filter((d) => d.projetId !== detailCourant.id)}
            facturesDisponibles={factures.filter((f) => f.projetId !== detailCourant.id)}
            clients={clients}
            prestatairesLies={prestatairesDe(detailCourant.id)}
            prestatairesDisponibles={prestataires.filter((pr) => !prestatairesDe(detailCourant.id).some((l) => l.prestataireId === pr.id))}
            prestataireDe={(id) => prestataires.find((p) => p.id === id)}
            taches={tachesDuProjet(detailCourant.id)}
            fichiers={fichiersDe(detailCourant.id)}
            canManage={canManage} canDelete={canDelete}
            onFichierApercu={setFichierEnPreview}
            onTelechargerFichier={telechargerFichierHandler}
            onSupprimerFichier={supprimerFichierHandler}
            onUploaderFichier={async (file, categorie) => {
              const { error, fichier } = await uploadFichier({ projetId: detailCourant.id, file, categorie });
              notify(error ? "Échec de l'envoi : " + error.message : `« ${fichier.nom} » mis à disposition des prestataires`);
              return { error };
            }}
            onChangerStatut={(s) => changer(detailCourant.id, s)}
            onModifier={() => { setEditing(detail); setDetail(null); }}
            onSupprimer={() => setDeleting(detail)}
            onLierDevis={async (d) => { await lierDevis(d, detailCourant.id); notify("Devis rattaché au projet"); }}
            onDetacherDevis={async (d) => { await lierDevis(d, null); notify("Devis détaché du projet"); }}
            onLierFacture={async (f) => { await lierFacture(f, detailCourant.id); notify("Facture rattachée au projet"); }}
            onDetacherFacture={async (f) => { await lierFacture(f, null); notify("Facture détachée du projet"); }}
            onAffecterPrestataire={async (prestataireId, mission) => { const res = await affecterPrestataire({ projetId: detailCourant.id, prestataireId, mission }); notify(res.error ? "Échec : " + res.error.message : "Prestataire affecté au projet"); return res; }}
            onDetacherPrestataire={async (linkId) => { const { error } = await detacherPrestataire(linkId); notify(error ? "Échec : " + error.message : "Prestataire détaché du projet"); }}
            onAjouterTache={() => setEditingTache({ projetId: detailCourant.id, prestataireId: prestatairesDe(detailCourant.id)[0]?.prestataireId || "", titre: "", description: "", statut: "À faire", echeance: "" })}
            onModifierTache={(t) => setEditingTache({ ...t })}
            onSupprimerTache={async (t) => { const { error } = await deleteTache(t.id); notify(error ? "Suppression refusée : " + error.message : "Tâche supprimée"); }}
            onChangerStatutTache={async (t, statut) => { const { error } = await saveTache({ ...t, statut }); notify(error ? "Échec : " + error.message : "Statut de la tâche mis à jour"); }}
          />;
        return (
          <DetailDrawer
            onClose={() => setDetail(null)}
            width={760}
            title={pr.nom}
            subtitle={cli(pr.clientId) ? `${cli(pr.clientId).societe || ""}${cli(pr.clientId).nom ? " · " + cli(pr.clientId).nom : ""}` : "Sans client"}
            avatar={<FolderKanban size={22} />}
            tags={<Badge statut={pr.statut} />}
            actions={<>
              {canManage && <Btn small variant="ghost" icon={Pencil} onClick={() => { setEditing(pr); setDetail(null); }}>Modifier</Btn>}
              {canDelete && <Btn small variant="danger" icon={Trash2} onClick={() => setDeleting(pr)}>Supprimer</Btn>}
            </>}
            stats={[
              { label: "Facturé", value: fmt(factureTotal) },
              { label: "Encaissé", value: fmt(montantEncaisseDe(pr.id)), tone: T.teal },
              { label: "Avancement", value: av == null ? "—" : `${av} %` },
              { label: "Prestataires", value: String(prestatairesDe(pr.id).length) },
            ]}
            tabs={[
              { key: "apercu", label: "Aperçu", children: section("apercu") },
              { key: "equipe", label: "Équipe & tâches", count: tachesDuProjet(pr.id).length, children: section("equipe") },
              { key: "fichiers", label: "Fichiers", count: fichiersDe(pr.id).length, children: section("fichiers") },
              { key: "docs", label: "Devis & factures", count: devisDe(pr.id).length + fl.length, children: section("documents") },
            ]}
          />
        );
      })()}

      {fichierEnPreview && (
        <FichierApercu fichier={fichierEnPreview} onClose={() => setFichierEnPreview(null)} notify={notify} />
      )}

      {deleting && (
        <Modal title={`Supprimer "${deleting.nom}" ?`} onClose={() => setDeleting(null)}>
          <p style={{ fontSize: 13, color: T.inkSoft, lineHeight: 1.7, marginBottom: 20 }}>
            Le projet sera supprimé. Les devis et factures déjà liés <b>ne sont pas supprimés</b> —
            ils redeviennent simplement non rattachés à un projet.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="danger" onClick={confirmerSuppression}>Oui, supprimer le projet</Btn>
            <Btn variant="ghost" onClick={() => setDeleting(null)}>Annuler</Btn>
          </div>
        </Modal>
      )}

      {editingTache && (
        <Modal title={editingTache.id ? "Modifier la tâche" : "Nouvelle tâche"} onClose={() => setEditingTache(null)}>
          <TacheProjetForm data={editingTache} prestatairesLies={prestatairesDe(detail?.id || editingTache.projetId)} prestataireDe={prestataireDe} onSave={async (form) => {
            if (!form.prestataireId) { notify("Choisissez un prestataire pour cette tâche."); return { error: new Error("prestataire") }; }
            if (!form.titre.trim()) { notify("Le titre de la tâche est requis."); return { error: new Error("titre") }; }
            const { error } = await saveTache(form);
            notify(error ? "Échec : " + error.message : (form.id ? "Tâche mise à jour" : "Tâche ajoutée"));
            if (!error) setEditingTache(null);
            return { error };
          }} />
        </Modal>
      )}
    </div>
  );
}

function ProjetForm({ data, clients, onSave }) {
  const [form, setForm] = useState(data);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div>
      <Field label="Nom du projet"><Input value={form.nom} onChange={set("nom")} placeholder="Ex. Refonte identité visuelle" /></Field>
      <Field label="Client (optionnel)">
        <Select value={form.clientId || ""} onChange={set("clientId")}>
          <option value="">— Aucun client —</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.societe} — {c.nom}</option>)}
        </Select>
      </Field>
      <Field label="Description"><Input.TextArea style={{ height: "auto", minHeight: 80, padding: "10px 12px" }} value={form.description} onChange={set("description")} /></Field>
      <Btn variant="gold" onClick={() => onSave(form)}>Enregistrer</Btn>
    </div>
  );
}

function ProjetDetail({
  section = "all",
  projet, client, devisLies, facturesLiees, montantEncaisse,
  devisDisponibles, facturesDisponibles, clients,
  prestatairesLies, prestatairesDisponibles, prestataireDe,
  taches, fichiers = [],
  canManage, canDelete, onChangerStatut, onModifier, onSupprimer,
  onLierDevis, onDetacherDevis, onLierFacture, onDetacherFacture,
  onAffecterPrestataire, onDetacherPrestataire,
  onAjouterTache, onModifierTache, onSupprimerTache, onChangerStatutTache,
  onUploaderFichier, onSupprimerFichier, onTelechargerFichier, onFichierApercu,
}) {
  const [linkingDevis, setLinkingDevis] = useState(false);
  const [linkingFacture, setLinkingFacture] = useState(false);
  const [selectingPrestataire, setSelectingPrestataire] = useState(false);
  const [prestataireId, setPrestataireId] = useState("");
  const [mission, setMission] = useState("");
  const [ajoutFichierOuvert, setAjoutFichierOuvert] = useState(false);
  const cli = (id) => clients.find((c) => c.id === id);
  const toutesFacturesPayees = facturesLiees.length > 0 && facturesLiees.every((f) => f.statut === "Payée");
  const nbTerminees = taches.filter((t) => t.statut === "Terminée").length;
  const avancement = taches.length > 0 ? Math.round((nbTerminees / taches.length) * 100) : 0;
  const show = (k) => section === "all" || section === k;

  return (
    <div>
      {show("apercu") && <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
        <div>
          {client && section === "all" && <div style={{ fontSize: 12.5, color: T.inkSoft }}>{client.societe} · {client.nom}</div>}
          {projet.description && <p style={{ fontSize: 13, color: T.inkSoft, marginTop: 6 }}>{projet.description}</p>}
        </div>
        {canManage && section === "all" && <Btn variant="ghost" small icon={Pencil} onClick={onModifier}>Modifier</Btn>}
      </div>
      {!projet.description && section !== "all" && <p style={{ fontSize: 13, color: T.inkSoft, marginTop: -10 }}>Aucune description.</p>}

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 18, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: T.inkSoft, fontWeight: 600 }}>Statut</div>
        {canManage ? (
          <Select wrapperStyle={{ width: 180 }} value={projet.statut} onChange={(e) => onChangerStatut(e.target.value)}>
            {STATUTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        ) : (
          <span style={{ fontSize: 13, color: STATUT_TONE[projet.statut] }}>{projet.statut}</span>
        )}
        {toutesFacturesPayees && projet.statut !== "Terminé" && (
          <span style={{ fontSize: 11.5, color: T.teal }}>✓ Toutes les factures liées sont payées</span>
        )}
      </div>

      {section === "all" && <Card style={{ padding: "14px 16px", marginBottom: 20 }}>
        <div style={{ fontSize: 11.5, color: T.inkSoft, fontWeight: 600, marginBottom: 6 }}>Montant encaissé sur ce projet</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, color: T.teal, fontWeight: 600 }}>{fmt(montantEncaisse)}</div>
      </Card>}

      {taches.length > 0 && (
        <Card style={{ padding: "12px 16px", marginTop: 0, marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 11.5, color: T.inkSoft, fontWeight: 600 }}>Avancement des tâches</div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 600, color: avancement === 100 ? T.teal : T.ink }}>{nbTerminees}/{taches.length} ({avancement}%)</div>
          </div>
          <Progress percent={avancement} showInfo={false} strokeColor={avancement === 100 ? T.teal : T.secondary} style={{ margin: "6px 0 0" }} />
        </Card>
      )}
      </>}

      {show("equipe") && <>
      {/* Prestataires */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5 }}>Prestataires ({prestatairesLies.length})</div>
        <div style={{ display: "flex", gap: 8 }}>
          {canManage && prestatairesLies.length > 0 && <Btn variant="ghost" small icon={ListTodo} onClick={onAjouterTache}>Ajouter une tâche</Btn>}
          {canManage && prestatairesDisponibles.length > 0 && <Btn variant="ghost" small icon={Link2} onClick={() => setSelectingPrestataire(!selectingPrestataire)}>Affecter un prestataire</Btn>}
        </div>
      </div>
      {selectingPrestataire && (
        <div style={{ border: `1px solid ${T.line}`, borderRadius: 8, padding: 12, marginBottom: 16, background: T.bg }}>
          <Select value={prestataireId} onChange={(e) => setPrestataireId(e.target.value)}>
            <option value="">— Choisir un prestataire —</option>
            {prestatairesDisponibles.map((p) => <option key={p.id} value={p.id}>{p.nom}{p.societe ? ` — ${p.societe}` : ""}</option>)}
          </Select>
          <Input style={{ marginTop: 8 }} placeholder="Mission confiée (ex. Développement du site web)" value={mission} onChange={(e) => setMission(e.target.value)} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
            <Btn variant="ghost" small onClick={() => { setSelectingPrestataire(false); setPrestataireId(""); setMission(""); }}>Annuler</Btn>
            <Btn small disabled={!prestataireId} onClick={async () => { const res = await onAffecterPrestataire(prestataireId, mission); if (res?.error) return; setSelectingPrestataire(false); setPrestataireId(""); setMission(""); }}>Affecter</Btn>
          </div>
        </div>
      )}
      {prestatairesLies.length === 0 && <div style={{ fontSize: 12.5, color: T.inkSoft, marginBottom: 16 }}>Aucun prestataire affecté à ce projet.</div>}
      {prestatairesLies.map((l) => {
        const p = prestataireDe(l.prestataireId);
        const tachesDuPrestataire = taches.filter((t) => t.prestataireId === l.prestataireId);
        const nbFaites = tachesDuPrestataire.filter((t) => t.statut === "Terminée").length;
        return (
          <div key={l.id} style={{ borderBottom: `1px solid ${T.line}`, padding: "8px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12.5, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 600 }}>{p?.nom || "Prestataire supprimé"}</span>
                {p && (
                  <span style={{ fontSize: 11, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace", textTransform: "uppercase", letterSpacing: 0.4 }}>{p.typeProjet}</span>
                )}
                {l.mission && <span style={{ color: T.inkSoft }}>{l.mission}</span>}
                {tachesDuPrestataire.length > 0 && (
                  <span style={{ fontSize: 11, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{nbFaites}/{tachesDuPrestataire.length} tâches</span>
                )}
              </div>
              {canManage && <Button type="text" size="small" danger onClick={() => onDetacherPrestataire(l.id)} icon={<X size={15} />} />}
            </div>
            {tachesDuPrestataire.length > 0 && (
              <div style={{ marginTop: 6, marginLeft: 6 }}>
                {tachesDuPrestataire.map((t) => (
                  <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: `1px dashed ${T.line}`, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 12.5, flexWrap: "wrap", cursor: "pointer" }} onClick={() => onModifierTache(t)}>
                      <span style={{ fontWeight: 500 }}>{t.titre}</span>
                      {canManage ? (
                        <Select wrapperStyle={{ width: 130 }} value={t.statut} onChange={(e) => onChangerStatutTache(t, e.target.value)}>
                          {STATUTS_TACHE.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Select>
                      ) : (
                        <Badge statut={t.statut} />
                      )}
                      {t.echeance && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: T.inkSoft, fontSize: 11.5 }}>
                          <CalendarClock size={12} />{formatDate(t.echeance)}
                        </span>
                      )}
                      <TacheAlerteBadge tache={t} />
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      {canManage && <Button type="text" size="small" onClick={() => onModifierTache(t)} title="Modifier la tâche" icon={<Pencil size={13} />} />}
                      {canDelete && <Button type="text" size="small" danger onClick={() => onSupprimerTache(t)} title="Supprimer la tâche" icon={<Trash2 size={13} />} />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      </>}

      {show("fichiers") && <>
      {/* Fichiers mis à disposition des prestataires */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: section === "all" ? "20px 0 8px" : "0 0 8px" }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5 }}><Paperclip size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />Fichiers du projet ({fichiers.length})</div>
        {canManage && <Btn variant="ghost" small icon={Upload} onClick={() => setAjoutFichierOuvert(!ajoutFichierOuvert)}>Joindre un fichier</Btn>}
      </div>
      {ajoutFichierOuvert && (
        <div style={{ border: `1px solid ${T.line}`, borderRadius: 8, padding: 12, marginBottom: 16, background: T.bg }}>
          <FichierUploadForm projet={projet} onUpload={onUploaderFichier} onDone={() => setAjoutFichierOuvert(false)} />
        </div>
      )}
      {fichiers.length === 0 && <div style={{ fontSize: 12.5, color: T.inkSoft, marginBottom: 16 }}>Aucun fichier joint — les prestataires affectés ne reçoivent rien pour le moment.</div>}
      {fichiers.map((f) => (
        <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${T.line}`, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 12.5, minWidth: 0, flexWrap: "wrap" }}>
            <IconeFichier mimeType={f.mimeType} />
            <a onClick={() => onFichierApercu(f)} title="Prévisualiser" style={{ color: T.ink, cursor: "pointer", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 260 }}>{f.nom}</a>
            <CategorieBadge categorie={f.categorie} />
            <span style={{ fontSize: 11, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{formatTaille(f.tailleOctets)}</span>
            <span style={{ fontSize: 11, color: T.inkSoft }}>{formatHorodatage(f.createdAt)}</span>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <Btn variant="ghost" small icon={Download} onClick={() => onTelechargerFichier(f)}>Télécharger</Btn>
            {canDelete && <Button type="text" size="small" danger onClick={() => onSupprimerFichier(f)} title="Supprimer le fichier" icon={<Trash2 size={14} />} />}
          </div>
        </div>
      ))}

      </>}

      {show("documents") && <>
      {/* Devis liés */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5 }}>Devis liés</div>
        {canManage && <Btn variant="ghost" small icon={Link2} onClick={() => setLinkingDevis(!linkingDevis)}>Lier un devis existant</Btn>}
      </div>
      {linkingDevis && (
        <DocumentPicker items={devisDisponibles} cli={cli}
          onPick={async (d) => { await onLierDevis(d); setLinkingDevis(false); }}
          onClose={() => setLinkingDevis(false)} />
      )}
      {devisLies.length === 0 && <div style={{ fontSize: 12.5, color: T.inkSoft, marginBottom: 16 }}>Aucun devis lié</div>}
      {devisLies.map((d) => (
        <div key={d.uuid} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${T.line}` }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12.5 }}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{d.id}</span>
            <span style={{ color: T.inkSoft }}>{cli(d.clientId)?.societe}</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(totals(d.lignes).ttc)}</span>
            <Badge statut={d.statut} />
          </div>
          {canManage && <Button type="text" size="small" danger onClick={() => onDetacherDevis(d)} icon={<X size={15} />} />}
        </div>
      ))}

      {/* Factures liées */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 8px" }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5 }}>Factures liées</div>
        {canManage && <Btn variant="ghost" small icon={Link2} onClick={() => setLinkingFacture(!linkingFacture)}>Lier une facture existante</Btn>}
      </div>
      {linkingFacture && (
        <DocumentPicker items={facturesDisponibles} cli={cli}
          onPick={async (f) => { await onLierFacture(f); setLinkingFacture(false); }}
          onClose={() => setLinkingFacture(false)} />
      )}
      {facturesLiees.length === 0 && <div style={{ fontSize: 12.5, color: T.inkSoft, marginBottom: 16 }}>Aucune facture liée</div>}
      {facturesLiees.map((f) => (
        <div key={f.uuid} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${T.line}` }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12.5 }}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{f.id}</span>
            <span style={{ color: T.inkSoft }}>{cli(f.clientId)?.societe}</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(totals(f.lignes).ttc)}</span>
            <Badge statut={f.statut} />
          </div>
          {canManage && <Button type="text" size="small" danger onClick={() => onDetacherFacture(f)} icon={<X size={15} />} />}
        </div>
      ))}

      </>}

      {canDelete && section === "all" && (
        <div style={{ marginTop: 28, paddingTop: 20, borderTop: `1px solid ${T.line}` }}>
          <Btn variant="danger" small icon={Trash2} onClick={onSupprimer}>Supprimer ce projet</Btn>
        </div>
      )}
    </div>
  );
}

function DocumentPicker({ items, cli, onPick, onClose }) {
  const [q, setQ] = useState("");
  const filtered = items.filter((it) => (it.id + (cli(it.clientId)?.societe || "")).toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ border: `1px solid ${T.line}`, borderRadius: 8, padding: 12, marginBottom: 16, background: T.bg }}>
      <Input style={{ marginBottom: 8 }} placeholder="Rechercher par numéro ou client…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div style={{ maxHeight: 200, overflowY: "auto" }}>
        {filtered.length === 0 && <div style={{ fontSize: 12, color: T.inkSoft, padding: "8px 4px" }}>Aucun résultat, ou déjà tous rattachés à un autre projet.</div>}
        {filtered.map((it) => (
          <div key={it.uuid} onClick={() => onPick(it)} style={{ display: "flex", justifyContent: "space-between", padding: "8px 6px", cursor: "pointer", borderRadius: 6, fontSize: 12.5 }}
            onMouseOver={(e) => (e.currentTarget.style.background = "#fff")}
            onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{it.id}</span>
            <span style={{ color: T.inkSoft }}>{cli(it.clientId)?.societe}</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(totals(it.lignes).ttc)}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 8, textAlign: "right" }}>
        <Btn variant="ghost" small onClick={onClose}>Fermer</Btn>
      </div>
    </div>
  );
}

function FichierUploadForm({ projet, onUpload, onDone }) {
  const [categorie, setCategorie] = useState("Autre");
  const [choisis, setChoisis] = useState([]);
  const [busy, setBusy] = useState(false);
  const ref = useRef();

  const envoyer = async () => {
    setBusy(true);
    for (const file of choisis) {
      const { error } = await onUpload(file, categorie);
      if (error) break;
    }
    setBusy(false);
    onDone();
  };

  return (
    <div>
      <input ref={ref} type="file" multiple hidden onChange={(e) => setChoisis(Array.from(e.target.files || []))} />
      <button type="button" onClick={() => ref.current?.click()} style={{ width: "100%", border: `1px dashed ${T.line}`, borderRadius: 8, background: T.paper, padding: "18px 12px", cursor: "pointer", fontSize: 12.5, color: T.inkSoft, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <Upload size={17} style={{ color: T.accent }} />
        <span>Cliquez pour choisir un ou plusieurs fichiers (50 Mo max. chacun)</span>
      </button>
      {choisis.length > 0 && (
        <div style={{ fontSize: 12.5, marginBottom: 10, display: "flex", flexDirection: "column", gap: 3 }}>
          {choisis.map((file, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <IconeFichier mimeType={file.type} size={13} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320 }}>{file.name}</span>
              <span style={{ fontSize: 11, color: T.inkSoft, fontFamily: "'IBM Plex Mono', monospace" }}>{formatTaille(file.size)}</span>
            </div>
          ))}
        </div>
      )}
      <Field label="Catégorie (type de projet associé)">
        <Select value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {FICHIER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Field>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <Btn variant="ghost" small onClick={onDone}>Annuler</Btn>
        <Btn small disabled={!choisis.length || busy} onClick={envoyer}>{busy ? "Envoi en cours…" : "Mettre à disposition"}</Btn>
      </div>
    </div>
  );
}

function TacheProjetForm({ data, prestatairesLies, prestataireDe, onSave }) {
  const [form, setForm] = useState(data);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div>
      <Field label="Titre de la tâche *"><Input value={form.titre} onChange={set("titre")} placeholder="Ex. Conception des maquettes" /></Field>
      <Field label="Prestataire">
        <Select value={form.prestataireId || ""} onChange={set("prestataireId")}>
          <option value="">— Choisir un prestataire —</option>
          {prestatairesLies.map((l) => <option key={l.prestataireId} value={l.prestataireId}>{prestataireDe(l.prestataireId)?.nom || "Prestataire supprimé"}</option>)}
        </Select>
      </Field>
      <Field label="Statut">
        <Select value={form.statut} onChange={set("statut")}>
          {STATUTS_TACHE.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Field>
      <Field label={`Date d'échéance (alerte à J-${SEUIL_ALERTE_JOURS} et en retard)`}>
        <DateInput value={form.echeance || ""} onChange={set("echeance")} />
      </Field>
      <Field label="Description"><Input.TextArea style={{ height: "auto", minHeight: 80, padding: "10px 12px" }} value={form.description} onChange={set("description")} /></Field>
      <Btn variant="gold" onClick={() => onSave(form)}>Enregistrer</Btn>
    </div>
  );
}

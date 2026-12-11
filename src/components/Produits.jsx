import React, { useState } from "react";
import { Input, Segmented, Tag } from "antd";
import { Plus, Pencil, Package, Layers, Zap, DollarSign } from "lucide-react";
import { T, fmt } from "../lib/theme";
import { td } from "../lib/tableStyles";
import { TableShell, Btn, Modal, Field, Select, Card, EmptyState, KpiBar, PageHeader } from "./ui";

export function Produits({ produits, onSaveProduit, notify, canEdit = true }) {
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [cat, setCat] = useState("Tous");
  const list = produits
    .filter((p) => p.nom.toLowerCase().includes(q.toLowerCase()))
    .filter((p) => cat === "Tous" || (cat === "Services" ? p.categorie !== "Produit" : p.categorie === "Produit"));
  const CAT_COLOR = { Service: "blue", Produit: "green", Formation: "purple", Abonnement: "gold" };
  const nouveau = () => setEditing({ nom: "", categorie: "Service", prixHT: 0, tva: 18 });

  const totalProduits = produits.length;
  const servicesCount = produits.filter((p) => ["Service", "Formation", "Abonnement"].includes(p.categorie)).length;
  const produitsPhysiquesCount = produits.filter((p) => p.categorie === "Produit").length;
  const prixMoyenHT = totalProduits > 0 ? (produits.reduce((acc, p) => acc + Number(p.prixHT || 0), 0) / totalProduits) : 0;

  const kpis = [
    { label: "Catalogue Total", value: `${totalProduits}`, sub: "Articles & Prestations", tone: T.ink, icon: Layers, onClick: () => setCat("Tous"), active: cat === "Tous" },
    { label: "Services & Formations", value: `${servicesCount}`, sub: "Prestations immatérielles", tone: T.accent, icon: Zap, onClick: () => setCat("Services"), active: cat === "Services" },
    { label: "Produits Physiques", value: `${produitsPhysiquesCount}`, sub: "Articles en stock / vente", tone: T.teal, icon: Package, onClick: () => setCat("Produits"), active: cat === "Produits" },
    { label: "Prix Unitaire Moyen HT", value: fmt(prixMoyenHT), sub: "Moyenne du catalogue", tone: T.slate, icon: DollarSign },
  ];

  const save = async (form) => {
    await onSaveProduit(form);
    notify(form.id ? "Produit mis à jour" : "Produit ajouté");
    setEditing(null);
  };

  return (
    <div>
      <PageHeader
        title="Catalogue"
        subtitle="Vos produits et prestations, prêts à être ajoutés en un clic dans vos devis et factures."
        actions={canEdit && <Btn icon={Plus} onClick={nouveau}>Nouvel article</Btn>}
      />
      <KpiBar items={kpis} />

      <TableShell headers={["Article", "Catégorie", "Prix HT", "TVA", "Prix TTC", ""]} onSearch={setQ}
        searchPlaceholder="Rechercher un article…"
        count={list.length}
        filters={<Segmented value={cat} onChange={setCat} options={["Tous", "Services", "Produits"]} />}
        items={list} renderCard={(p) => (
          <div onClick={canEdit ? () => setEditing(p) : undefined} style={{ padding: "12px 14px", background: T.paper, borderBottom: `1px solid ${T.line}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, cursor: canEdit ? "pointer" : undefined }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.nom}</div>
              <Tag color={CAT_COLOR[p.categorie] || "default"} variant="filled" style={{ marginTop: 4 }}>{p.categorie}</Tag>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, fontSize: 13 }}>{fmt(p.prixHT * (1 + p.tva / 100))}</div>
              <div style={{ fontSize: 11.5, color: T.inkSoft }}>TTC · HT {fmt(p.prixHT)}</div>
            </div>
          </div>
        )}
        mobileEmpty={<EmptyState icon={Package} title="Catalogue vide" subtitle="Ajoutez votre catalogue pour accélérer la création de devis." />}>
        {list.length === 0 && (
          <tr><td colSpan={6}><EmptyState icon={Package} title={q || cat !== "Tous" ? "Aucun résultat" : "Catalogue vide"} subtitle={q || cat !== "Tous" ? "Modifiez la recherche ou le filtre." : "Ajoutez votre catalogue pour accélérer la création de devis."} action={canEdit && !q && cat === "Tous" && <Btn icon={Plus} onClick={nouveau}>Ajouter un article</Btn>} /></td></tr>
        )}
        {list.map((p) => (
          <tr key={p.id} onClick={canEdit ? () => setEditing(p) : undefined}>
            <td style={{ ...td, fontWeight: 600 }}>{p.nom}</td>
            <td style={td}><Tag color={CAT_COLOR[p.categorie] || "default"} variant="filled">{p.categorie}</Tag></td>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", textAlign: "right" }}>{fmt(p.prixHT)}</td>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", textAlign: "right" }}>{p.tva} %</td>
            <td style={{ ...td, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, textAlign: "right" }}>{fmt(p.prixHT * (1 + p.tva / 100))}</td>
            <td style={{ ...td, textAlign: "right" }}>{canEdit && <Btn variant="ghost" small icon={Pencil} onClick={(e) => { e?.stopPropagation?.(); setEditing(p); }}>Modifier</Btn>}</td>
          </tr>
        ))}
      </TableShell>
      {editing && (
        <Modal title={editing.id ? "Modifier le produit" : "Nouveau produit"} onClose={() => setEditing(null)}>
          <ProduitForm data={editing} onSave={save} />
        </Modal>
      )}
    </div>
  );
}

function ProduitForm({ data, onSave }) {
  const [form, setForm] = useState(data);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div>
      <Field label="Nom"><Input value={form.nom} onChange={set("nom")} /></Field>
      <div className="grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
        <Field label="Catégorie">
          <Select value={form.categorie} onChange={set("categorie")}>
            {["Service", "Produit", "Formation", "Abonnement"].map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Prix HT (FCFA)"><Input type="number" value={form.prixHT} onChange={set("prixHT")} /></Field>
        <Field label="TVA (%)"><Input type="number" value={form.tva} onChange={set("tva")} /></Field>
      </div>
      <Btn variant="gold" onClick={() => onSave(form)}>Enregistrer</Btn>
    </div>
  );
}

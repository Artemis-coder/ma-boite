import React, { useState, useEffect } from "react";
import { Input, Switch } from "antd";
import { T } from "../lib/theme";
import { Card, Field, Btn, PageHeader } from "./ui";

export function Parametres({ entreprise, onSaveParametres, notify, canEdit = true }) {
  const [form, setForm] = useState(entreprise);
  const [error, setError] = useState("");
  useEffect(() => { setForm(entreprise); }, [entreprise]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggle = (k) => canEdit && setForm({ ...form, [k]: !form[k] });

  if (!form) return null;

  const save = async () => {
    setError("");
    const { error } = await onSaveParametres(form);
    if (error) setError("Échec de l'enregistrement : " + error.message);
    else notify("Paramètres enregistrés");
  };

  return (
    <div>
    <PageHeader title="Paramètres" subtitle="Numérotation des documents, TVA par défaut et préférences de facturation." />
    <Card style={{ padding: 24, maxWidth: 560 }}>
      <fieldset disabled={!canEdit} style={{ border: "none", padding: 0, margin: 0 }}>
        <div className="grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="TVA par défaut (%)"><Input type="number" value={form.tvaDefaut} onChange={set("tvaDefaut")} /></Field>
          <Field label="Préfixe devis"><Input value={form.prefixeDevis} onChange={set("prefixeDevis")} /></Field>
          <Field label="Prochain numéro de devis"><Input type="number" value={form.prochainNumeroDevis} onChange={set("prochainNumeroDevis")} /></Field>
          <Field label="Préfixe factures"><Input value={form.prefixeFacture} onChange={set("prefixeFacture")} /></Field>
          <Field label="Prochain numéro de facture"><Input type="number" value={form.prochainNumeroFacture} onChange={set("prochainNumeroFacture")} /></Field>
        </div>
      </fieldset>
      {[
        ["notifPaiement", "Notification à la réception d'un paiement"],
        ["notifEcheance", "Rappel avant échéance de facture"],
        ["relanceAuto", "Relances automatiques par e-mail"],
      ].map(([k, label]) => (
        <label key={k} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: `1px solid ${T.line}`, cursor: canEdit ? "pointer" : "default" }}>
          <Switch size="small" checked={!!form[k]} disabled={!canEdit} onChange={() => toggle(k)} />
          <span style={{ fontSize: 13, opacity: canEdit ? 1 : 0.6 }}>{label}</span>
        </label>
      ))}

      {error && (
        <div style={{ background: T.brickSoft, color: T.brick, fontSize: 12.5, borderRadius: 8, padding: "9px 12px", marginTop: 14 }}>{error}</div>
      )}

      <div style={{ marginTop: 18 }}>
        {canEdit ? (
          <Btn variant="gold" onClick={save}>Enregistrer</Btn>
        ) : (
          <p style={{ fontSize: 12, color: T.inkSoft }}>Seul un Administrateur peut modifier ces paramètres.</p>
        )}
      </div>

      <div style={{ marginTop: 28, paddingTop: 20, borderTop: `1px solid ${T.line}` }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5, marginBottom: 6 }}>Données & sécurité</div>
        <p style={{ fontSize: 12, color: T.inkSoft, lineHeight: 1.6 }}>
          Toutes les données (clients, produits, devis, factures) sont stockées dans votre base Neon (PostgreSQL) dédiée,
          chiffrées au repos et en transit. L'accès est cloisonné par entreprise et par rôle via des règles de
          sécurité appliquées directement en base de données.
        </p>
      </div>
    </Card>
    </div>
  );
}

import { useState, useEffect, useCallback } from "react";
import { db } from "./db";

function mapRow(e) {
  return {
    id: e.id,
    nom: e.nom || "",
    email: e.email || e.preferences?.email || "",
    logoUrl: e.logo_url || "",
    tel: e.telephone || "",
    rccm: e.rccm || "",
    nif: e.nif || "",
    adresse: e.adresse || "",
    devise: e.devise || "FCFA (XOF)",
    langue: e.langue || "Français",
    conditions: e.conditions_generales || "",
    tvaDefaut: e.tva_defaut ?? 18,
    prefixeFacture: e.prefixe_facture || "F-",
    prefixeDevis: e.prefixe_devis || "D-",
    prochainNumeroDevis: e.prochain_numero_devis ?? 1,
    prochainNumeroFacture: e.prochain_numero_facture ?? 1,
    notifPaiement: e.preferences?.notifPaiement ?? true,
    notifEcheance: e.preferences?.notifEcheance ?? true,
    relanceAuto: e.preferences?.relanceAuto ?? false,
  };
}

export function useEntreprise(entrepriseId) {
  const [entreprise, setEntreprise] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(async (attempt = 0) => {
    if (!entrepriseId) return;
    const { data, error } = await db.from("entreprises").select("*").eq("id", entrepriseId).maybeSingle();
    // Juste après l'inscription, la session peut ne pas être encore propagée :
    // on réessaie quelques fois avant d'abandonner.
    if (!error && !data && attempt < 6) {
      setTimeout(() => load(attempt + 1), 500 * (attempt + 1));
      return;
    }
    if (error || !data) {
      // eslint-disable-next-line no-console
      console.error("Ma Bouate : échec du chargement de l'entreprise —", error?.message || "introuvable");
      setLoadError(error?.message || "Entreprise introuvable");
    } else {
      setEntreprise(mapRow(data));
      setLoadError(null);
    }
    setLoading(false);
  }, [entrepriseId]);

  useEffect(() => { load(); }, [load]);

  const saveProfil = async (form) => {
    const { data: curr } = await db.from("entreprises").select("preferences").eq("id", entrepriseId).single();
    const updatedPreferences = {
      ...(curr?.preferences || {}),
      email: form.email || "",
    };

    const { error } = await db.from("entreprises").update({
      nom: form.nom,
      telephone: form.tel,
      rccm: form.rccm,
      nif: form.nif,
      adresse: form.adresse,
      devise: form.devise,
      langue: form.langue,
      conditions_generales: form.conditions,
      preferences: updatedPreferences,
    }).eq("id", entrepriseId);

    if (error) { console.error("Facturo: échec saveProfil —", error.message); return { error }; }
    await load();
    return { error: null };
  };

  const saveParametres = async (form) => {
    const { data: curr } = await db.from("entreprises").select("preferences").eq("id", entrepriseId).single();
    const { error } = await db.from("entreprises").update({
      tva_defaut: Number(form.tvaDefaut),
      prefixe_facture: form.prefixeFacture,
      prefixe_devis: form.prefixeDevis,
      prochain_numero_devis: Number(form.prochainNumeroDevis),
      prochain_numero_facture: Number(form.prochainNumeroFacture),
      preferences: {
        ...(curr?.preferences || {}),
        notifPaiement: form.notifPaiement,
        notifEcheance: form.notifEcheance,
        relanceAuto: form.relanceAuto,
      },
    }).eq("id", entrepriseId);
    if (error) { console.error("Facturo: échec saveParametres —", error.message); return { error }; }
    await load();
    return { error: null };
  };

  // Upload dans Neon Object Storage (via /api/storage) (bucket "logos", dossier = entreprise_id)
  // puis mise à jour de entreprises.logo_url — le logo est ensuite visible
  // partout où `entreprise.logoUrl` est utilisé, sans rechargement manuel.
  const uploadLogo = async (file) => {
    const ext = file.name.split(".").pop();
    const path = `${entrepriseId}/logo.${ext}`;
    const { error: upError } = await db.storage.from("logos").upload(path, file, { upsert: true, cacheControl: "3600" });
    if (upError) return { error: upError };
    const { data } = db.storage.from("logos").getPublicUrl(path);
    // Cache-buster pour forcer le rafraîchissement immédiat de l'image affichée.
    const url = `${data.publicUrl}?t=${Date.now()}`;
    const { error } = await db.from("entreprises").update({ logo_url: url }).eq("id", entrepriseId);
    if (!error) await load();
    return { error };
  };

  return { entreprise, saveProfil, saveParametres, uploadLogo, loading, loadError, reload: load };
}

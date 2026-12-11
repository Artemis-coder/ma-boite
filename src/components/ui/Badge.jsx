import React from "react";
import { Tag } from "antd";

// Statut -> antd Tag coloré.
const COLORS = {
  "Brouillon": "default", "Envoyé": "processing", "Envoyée": "processing",
  "Accepté": "success", "Payée": "success", "Signé": "success", "Terminée": "success", "Terminé": "success", "Client": "success",
  "Partiellement payée": "warning", "En cours": "warning", "Prospect": "lime",
  "Refusé": "error", "En retard": "error", "Expiré": "error", "Annulée": "error", "Annulé": "error", "Résilié": "error", "Bloquée": "error",
  "À faire": "default",
};

export function Badge({ statut }) {
  return (
    <Tag color={COLORS[statut] || "default"} variant="filled" style={{ marginInlineEnd: 0, fontWeight: 600, whiteSpace: "nowrap" }}>
      {statut}
    </Tag>
  );
}

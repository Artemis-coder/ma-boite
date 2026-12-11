import React, { useEffect, useMemo, useRef, useState } from "react";
import { Input, Modal, Empty, Tag } from "antd";
import { Search, CornerDownLeft } from "lucide-react";
import { T } from "../lib/theme";

// Recherche globale (Ctrl/⌘ K) : clients, devis, factures, projets, produits.
// items: [{ key, type, label, sub, view, id }]
const TYPE_COLORS = { Client: "lime", Devis: "blue", Facture: "geekblue", Projet: "cyan", Produit: "default", Page: "default" };

export function CommandSearch({ open, onClose, items = [], onSelect }) {
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => { if (open) { setQ(""); setCursor(0); setTimeout(() => inputRef.current?.focus(), 50); } }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const base = s
      ? items.filter((it) => `${it.label} ${it.sub || ""} ${it.type}`.toLowerCase().includes(s))
      : items.filter((it) => it.type === "Page");
    return base.slice(0, 30);
  }, [q, items]);

  const pick = (it) => { if (it) { onSelect(it); onClose(); } };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(results[cursor]); }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} closable={false} width={600} styles={{ body: { padding: 0 } }} style={{ top: 90 }} destroyOnHidden>
      <div style={{ padding: 12, borderBottom: `1px solid ${T.line}` }}>
        <Input
          ref={inputRef}
          size="large"
          variant="borderless"
          prefix={<Search size={18} style={{ opacity: 0.55, marginInlineEnd: 6 }} />}
          placeholder="Rechercher un client, un devis, une facture, un projet…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setCursor(0); }}
          onKeyDown={onKeyDown}
        />
      </div>
      <div style={{ maxHeight: 400, overflowY: "auto", padding: 6 }}>
        {results.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucun résultat" style={{ padding: 24 }} />}
        {results.map((it, i) => (
          <div
            key={it.key}
            onMouseEnter={() => setCursor(i)}
            onClick={() => pick(it)}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, cursor: "pointer",
              background: i === cursor ? T.hover : "transparent",
            }}
          >
            <Tag color={TYPE_COLORS[it.type]} style={{ marginInlineEnd: 0, minWidth: 64, textAlign: "center" }}>{it.type}</Tag>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.label}</div>
              {it.sub && <div style={{ fontSize: 12, color: T.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</div>}
            </div>
            {i === cursor && <CornerDownLeft size={14} style={{ color: T.inkSoft }} />}
          </div>
        ))}
      </div>
      <div style={{ padding: "8px 14px", borderTop: `1px solid ${T.line}`, fontSize: 11.5, color: T.inkSoft, display: "flex", gap: 14 }}>
        <span>↑↓ naviguer</span><span>↵ ouvrir</span><span>Échap fermer</span>
      </div>
    </Modal>
  );
}

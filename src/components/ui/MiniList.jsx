import React from "react";
import { List } from "antd";
import { T } from "../../lib/theme";

// Liste compacte de lignes « titre / sous-titre / valeur à droite » (onglets de fiches, tableau de bord).
export function MiniList({ items = [], empty = "Rien pour le moment.", onItemClick }) {
  return (
    <List
      size="small"
      dataSource={items}
      locale={{ emptyText: <span style={{ color: T.inkSoft, fontSize: 12.5 }}>{empty}</span> }}
      renderItem={(it) => (
        <List.Item
          onClick={onItemClick ? () => onItemClick(it) : it.onClick}
          style={{ cursor: onItemClick || it.onClick ? "pointer" : "default", paddingInline: 4 }}
          extra={it.right}
        >
          <List.Item.Meta
            avatar={it.icon}
            title={<span style={{ fontSize: 13, fontWeight: 600, fontFamily: it.mono ? "'IBM Plex Mono', monospace" : undefined }}>{it.title}</span>}
            description={it.sub ? <span style={{ fontSize: 12 }}>{it.sub}</span> : undefined}
          />
        </List.Item>
      )}
    />
  );
}

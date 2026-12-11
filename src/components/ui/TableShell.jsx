import React, { Children, isValidElement } from "react";
import { Card, Input, Table } from "antd";
import { Search } from "lucide-react";
import { useIsMobile } from "../../lib/useIsMobile";

// Tableau de liste -> antd Card + Input.Search + Table.
// Les écrans passent toujours leurs lignes en <tr><td>… : elles sont converties
// ici en colonnes / dataSource antd (une ligne avec colSpan = état vide).
const flatten = (nodes) => {
  const out = [];
  Children.forEach(nodes, (n) => {
    if (!isValidElement(n)) return;
    if (n.type === React.Fragment) out.push(...flatten(n.props.children));
    else out.push(n);
  });
  return out;
};

function parseRows(children) {
  let empty = null;
  const rows = [];
  flatten(children).forEach((tr, i) => {
    const cells = flatten(tr.props.children);
    if (cells.length === 1 && cells[0].props.colSpan > 1) { empty = cells[0].props.children; return; }
    rows.push({ key: tr.key ?? i, cells, trProps: tr.props });
  });
  return { rows, empty };
}

export function TableShell({ headers, children, onSearch, searchPlaceholder, action, filters, count, items, renderCard, mobileEmpty }) {
  const isMobile = useIsMobile();
  const showCards = isMobile && Boolean(renderCard);
  const { rows, empty } = showCards ? { rows: [], empty: null } : parseRows(children);

  const columns = headers.map((h, idx) => {
    const sample = rows.find((r) => r.cells[idx])?.cells[idx];
    const align = sample?.props?.style?.textAlign === "right" ? "right" : undefined;
    const isLast = idx === headers.length - 1 && !h;
    return {
      key: String(idx),
      title: h,
      align,
      ellipsis: false,
      fixed: isLast && !isMobile ? "right" : undefined,
      render: (_, r) => {
        const td = r.cells[idx];
        if (!td) return null;
        const { padding, borderBottom, ...rest } = td.props.style || {}; // le padding/bordure viennent d'antd
        const style = Object.keys(rest).length ? rest : undefined;
        return style ? <div style={style}>{td.props.children}</div> : td.props.children;
      },
    };
  });

  return (
    <Card styles={{ body: { padding: 0 } }} style={{ overflow: "hidden" }}>
      <div className="table-toolbar" style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center", padding: "14px 16px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", flex: "1 1 auto", minWidth: 0 }}>
          {onSearch && (
            <Input
              allowClear
              prefix={<Search size={14} style={{ opacity: 0.55 }} />}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={searchPlaceholder}
              style={{ flex: "1 1 220px", minWidth: 160, maxWidth: 300 }}
            />
          )}
          {filters}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {count != null && <span style={{ fontSize: 12.5, opacity: 0.65, whiteSpace: "nowrap" }}>{count} résultat{count > 1 ? "s" : ""}</span>}
          {action}
        </div>
      </div>
      {showCards ? (
        <div className="table-cards">
          {items?.length > 0 ? items.map((item) => <div key={item.key != null ? item.key : item.id}>{renderCard(item)}</div>) : null}
          {(!items || items.length === 0) && (mobileEmpty || null)}
        </div>
      ) : (
        <Table
          size="middle"
          columns={columns}
          dataSource={rows}
          pagination={rows.length > 25 ? { pageSize: 25, showSizeChanger: false, hideOnSinglePage: true } : false}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: empty || " " }}
          onRow={(r) => ({ onClick: r.trProps.onClick, style: r.trProps.onClick ? { cursor: "pointer" } : undefined })}
        />
      )}
    </Card>
  );
}

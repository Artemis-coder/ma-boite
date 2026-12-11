import React, { useState } from "react";
import { Badge, Button, Empty, List, Popover, Typography, Tooltip } from "antd";
import { Bell, Check } from "lucide-react";
import { T, alpha } from "../lib/theme";
import { useNotifications } from "../lib/useNotifications";
import { useIsMobile } from "../lib/useIsMobile";
import { BottomSheet } from "./ui";

const formatDateNotif = (iso) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

// Cloche de notifications -> antd Badge + Popover (BottomSheet sur mobile) + List
export function NotifsBell({ userId, entrepriseId }) {
  const { notifications, nonLues, toutMarquerLues, marquerLues } = useNotifications(userId, entrepriseId);
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  const header = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <Typography.Text strong style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Notifications</Typography.Text>
      {nonLues > 0 && <Button size="small" icon={<Check size={12} />} onClick={toutMarquerLues}>Tout lire</Button>}
    </div>
  );

  const list = (
    <List
      className="notifs-list"
      style={{ maxHeight: isMobile ? "none" : 380, overflowY: "auto", width: isMobile ? "100%" : 340 }}
      dataSource={notifications}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucune notification pour le moment." /> }}
      renderItem={(n) => (
        <List.Item
          onClick={() => { if (!n.lu) marquerLues([n.id]); }}
          style={{ cursor: n.lu ? "default" : "pointer", background: n.lu ? undefined : alpha(T.gold, 10), paddingInline: 12, borderRadius: 8 }}
        >
          <List.Item.Meta
            avatar={!n.lu ? <Badge status="warning" /> : <Badge status="default" />}
            title={<span style={{ fontSize: 13 }}>{n.titre}</span>}
            description={
              <>
                <div style={{ fontSize: 12, lineHeight: 1.5 }}>{n.message}</div>
                <div style={{ fontSize: 10.5, marginTop: 3, fontFamily: "'IBM Plex Mono', monospace" }}>{formatDateNotif(n.created_at)}</div>
              </>
            }
          />
        </List.Item>
      )}
    />
  );

  const trigger = (
    <Tooltip title="Notifications">
      <Badge count={nonLues} overflowCount={9} size="small" offset={[-4, 4]}>
        <Button icon={<Bell size={16} />} onClick={isMobile ? () => setOpen(true) : undefined} style={{ color: nonLues > 0 ? T.gold : undefined }} />
      </Badge>
    </Tooltip>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <BottomSheet open={open} onClose={() => setOpen(false)} title={header} maxHeight="70dvh">
          <div style={{ padding: "4px 12px 12px" }}>{list}</div>
        </BottomSheet>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen} trigger="click" placement="bottomRight" title={header} content={list} arrow={false}>
      {trigger}
    </Popover>
  );
}

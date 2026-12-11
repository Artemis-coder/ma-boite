import React from "react";
import { Timeline as AntTimeline, Typography } from "antd";

// items: [{ title, date, detail }], plus récent en premier -> antd Timeline
export function Timeline({ items }) {
  return (
    <AntTimeline
      items={items.map((it, i) => ({
        color: i === 0 ? "gold" : "gray",
        content: (
          <div>
            <Typography.Text strong style={{ fontSize: 13 }}>{it.title}</Typography.Text>{" "}
            <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>· {it.date}</Typography.Text>
            {it.detail && <div><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{it.detail}</Typography.Text></div>}
          </div>
        ),
      }))}
    />
  );
}

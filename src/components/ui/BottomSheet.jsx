import React from "react";
import { Drawer } from "antd";

// Feuille mobile -> antd Drawer ancré en bas.
export function BottomSheet({ open, onClose, title, children, maxHeight = "92dvh", zIndex = 1000 }) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      placement="bottom"
      size="auto"
      zIndex={zIndex}
      styles={{ wrapper: { maxHeight, height: "auto" }, body: { padding: 0, paddingBottom: "env(safe-area-inset-bottom)" } }}
    >
      {children}
    </Drawer>
  );
}

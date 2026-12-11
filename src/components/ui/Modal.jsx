import React from "react";
import { Drawer } from "antd";
import { useIsMobile } from "../../lib/useIsMobile";

// Panneau d'édition -> antd Drawer (à droite sur ordinateur, en bas sur mobile).
export function Modal({ title, onClose, children, wide, extraWide, footer }) {
  const isMobile = useIsMobile();
  const width = extraWide ? 1160 : wide ? 600 : 440;
  return (
    <Drawer
      open
      title={title}
      onClose={onClose}
      placement={isMobile ? "bottom" : "right"}
      size={isMobile ? "92dvh" : width}
      footer={footer}
      destroyOnHidden
      styles={{
        body: { padding: isMobile ? 16 : 22 },
        wrapper: isMobile ? { maxWidth: "100vw" } : { maxWidth: "96vw" },
      }}
    >
      {children}
    </Drawer>
  );
}

import React from "react";
import { Button } from "antd";

// Bouton de l'application -> antd Button.
//   primary : action principale (or)     gold    : idem (alias historique)
//   ghost   : action secondaire          danger  : action destructive
export function Btn({ children, variant = "primary", onClick, icon: Icon, type = "button", small, fullWidth, disabled, style, loading, title }) {
  const props = {
    primary: { type: "primary" },
    gold: { type: "primary" },
    ghost: { type: "default" },
    danger: { type: "default", danger: true },
  }[variant] || { type: "default" };
  return (
    <Button
      {...props}
      htmlType={type}
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      title={title}
      size={small ? "small" : "middle"}
      block={fullWidth}
      icon={Icon ? <Icon size={small ? 13 : 15} /> : undefined}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", ...(small ? { height: 30, paddingInline: 10 } : null), ...style }}
    >
      {children}
    </Button>
  );
}

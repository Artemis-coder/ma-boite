import React from "react";
import { Form } from "antd";

// Libellé + champ -> antd Form.Item (mise en page verticale).
export function Field({ label, children, help, required }) {
  return (
    <Form.Item label={label} help={help} required={required} layout="vertical" style={{ marginBottom: 14 }} colon={false}>
      {children}
    </Form.Item>
  );
}

import { useEffect } from "react";
import { App } from "antd";

// Message éphémère -> antd message (affiché à chaque nouveau texte).
export function Toast({ message }) {
  const { message: api } = App.useApp();
  useEffect(() => {
    if (message) api.success({ content: message, key: "app-toast", duration: 2.2 });
  }, [message, api]);
  return null;
}

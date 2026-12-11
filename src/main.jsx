import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/theme.css";
import App from "./App";
import { AntdProvider } from "./lib/AntdProvider";
import { ErrorBoundary } from "./ErrorBoundary";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AntdProvider>
        <App />
      </AntdProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

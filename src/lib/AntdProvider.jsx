import React from "react";
import { ConfigProvider, App as AntApp, theme as antdTheme } from "antd";
import frFR from "antd/locale/fr_FR";
import { useTheme } from "./useTheme";
import { PALETTES } from "./theme";

// Thème Ant Design de Ma Bouate : primaire #CDF22B (citron vert), secondaire
// #1E45FB (bleu), sur fond bleu nuit. Synchronisé
// avec le mode clair / sombre de l'application.
export function buildAntdTheme(isDark) {
  const p = isDark ? PALETTES.dark : PALETTES.light;
  return {
    algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    cssVar: true,
    token: {
      colorPrimary: p.gold,
      colorInfo: p.secondary,
      colorSuccess: p.teal,
      colorWarning: "#E8A317",
      colorError: p.brick,
      colorLink: p.accent,
      colorLinkHover: p.accent,
      colorTextBase: p.ink,
      colorBgBase: p.paper,
      colorBgLayout: p.bg,
      colorBgContainer: p.paper,
      colorBgElevated: isDark ? p.hover : p.paper,
      colorBorder: p.line,
      colorBorderSecondary: p.line,
      borderRadius: 10,
      borderRadiusLG: 14,
      controlHeight: 38,
      fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontSize: 14,
    },
    components: {
      Layout: { siderBg: p.sidebar, headerBg: p.paper, bodyBg: p.bg, triggerBg: p.sidebar },
      Menu: {
        darkItemBg: p.sidebar,
        darkSubMenuItemBg: p.sidebar,
        darkPopupBg: p.sidebar,
        darkItemSelectedBg: p.gold,
        darkItemSelectedColor: p.goldFg,
        itemBorderRadius: 10,
        itemSelectedBg: p.goldSoft,
        itemSelectedColor: p.ink,
      },
      // Texte foncé sur le citron vert (le blanc serait illisible)
      Button: { primaryColor: p.goldFg, primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", fontWeight: 600, defaultHoverColor: p.accent, defaultHoverBorderColor: p.accent, defaultActiveColor: p.accent, defaultActiveBorderColor: p.accent },
      Checkbox: { colorWhite: p.goldFg },
      Radio: { colorWhite: p.goldFg },
      Segmented: { itemSelectedBg: p.gold, itemSelectedColor: p.goldFg },
      Pagination: { itemActiveColor: p.accent, itemActiveColorHover: p.accent },
      DatePicker: { cellActiveWithRangeBg: p.goldSoft },
      Card: { headerFontSize: 15 },
      Table: { headerBg: isDark ? p.slateSoft : p.hover, headerColor: p.inkSoft, rowHoverBg: p.hover },
      Statistic: { contentFontSize: 24, titleFontSize: 12.5 },
      Tag: { defaultBg: p.slateSoft, defaultColor: p.slate },
      Drawer: { footerPaddingBlock: 12 },
    },
  };
}

export function AntdProvider({ children }) {
  const { isDark } = useTheme();
  return (
    <ConfigProvider locale={frFR} theme={buildAntdTheme(isDark)} componentSize="middle">
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  );
}

import React from "react";
import { ConfigProvider, App as AntApp, theme as antdTheme } from "antd";
import frFR from "antd/locale/fr_FR";
import { useTheme } from "./useTheme";
import { PALETTES } from "./theme";

// Thème Ant Design de Ma Bouate : primaire #CDF22B (citron vert, réservé aux
// actions), secondaire #1E45FB (bleu : liens, information). Synchronisé avec
// le mode clair / sombre de l'application.
//
// Règles du mode sombre :
//  - élévation par la luminosité : fond < cartes < menus/tiroirs ;
//  - champs de saisie « creusés » (plus sombres que la carte) pour rester repérables ;
//  - le citron vert n'est jamais un aplat sur grande surface : états actifs en
//    teinte douce + texte citron, liens en bleu clair.
export function buildAntdTheme(isDark) {
  const p = isDark ? PALETTES.dark : PALETTES.light;
  const elevated = isDark ? "#1A2234" : p.paper;
  const field = isDark ? "#0E131F" : p.paper;
  const activeSoft = isDark ? "rgba(205, 242, 43, 0.12)" : p.goldSoft;

  return {
    algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    cssVar: true,
    token: {
      colorPrimary: p.gold,
      colorInfo: p.secondary,
      colorSuccess: p.teal,
      colorWarning: isDark ? "#FBBF24" : "#D97706",
      colorError: p.brick,
      colorLink: p.accent,
      colorLinkHover: p.accent,
      colorTextBase: p.ink,
      colorText: p.ink,
      colorTextSecondary: p.inkSoft,
      colorTextTertiary: p.inkSoft,
      colorTextDescription: p.inkSoft,
      colorBgBase: p.paper,
      colorBgLayout: p.bg,
      colorBgContainer: p.paper,
      colorBgElevated: elevated,
      colorBgSpotlight: isDark ? "#2A3348" : "#16213A",
      colorBorder: isDark ? "#2E384D" : p.line,
      colorBorderSecondary: p.line,
      colorSplit: p.line,
      colorFillAlter: p.hover,
      controlItemBgHover: p.hover,
      controlItemBgActive: activeSoft,
      controlItemBgActiveHover: activeSoft,
      controlOutline: isDark ? "rgba(205, 242, 43, 0.18)" : "rgba(30, 69, 251, 0.12)",
      ...(isDark ? { boxShadow: "0 8px 24px rgba(0, 0, 0, 0.45)", boxShadowSecondary: "0 12px 32px rgba(0, 0, 0, 0.55)" } : {}),
      borderRadius: 10,
      borderRadiusLG: 14,
      controlHeight: 38,
      fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontSize: 14,
    },
    components: {
      Layout: { siderBg: p.sidebar, headerBg: p.paper, bodyBg: p.bg, triggerBg: p.sidebar },
      Menu: {
        // Barre latérale (menu sombre) : en mode sombre, état actif en teinte douce
        darkItemBg: p.sidebar,
        darkSubMenuItemBg: p.sidebar,
        darkPopupBg: elevated,
        darkItemColor: "#A9B2C6",
        darkItemHoverColor: "#FFFFFF",
        darkItemHoverBg: "rgba(255, 255, 255, 0.06)",
        darkItemSelectedBg: isDark ? "rgba(205, 242, 43, 0.12)" : p.gold,
        darkItemSelectedColor: isDark ? p.gold : p.goldFg,
        // Menus clairs (feuille mobile, menus déroulants)
        itemSelectedBg: activeSoft,
        itemSelectedColor: isDark ? p.gold : p.ink,
        itemBg: "transparent",
        itemBorderRadius: 10,
      },
      // Texte foncé sur le citron vert (le blanc serait illisible)
      Button: {
        primaryColor: p.goldFg,
        primaryShadow: "none",
        defaultShadow: "none",
        dangerShadow: "none",
        fontWeight: 600,
        defaultBg: isDark ? "#182032" : p.paper,
        defaultBorderColor: isDark ? "#2E384D" : p.line,
        defaultHoverBg: isDark ? "#1F2940" : p.paper,
        defaultHoverColor: p.accent,
        defaultHoverBorderColor: p.accent,
        defaultActiveColor: p.accent,
        defaultActiveBorderColor: p.accent,
        textHoverBg: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
      },
      Input: { colorBgContainer: field, activeBg: field, hoverBg: field, activeBorderColor: p.gold, hoverBorderColor: isDark ? "#3A4560" : p.inkSoft },
      InputNumber: { colorBgContainer: field, activeBg: field, hoverBg: field, activeBorderColor: p.gold },
      Select: {
        colorBgContainer: field,
        optionSelectedBg: activeSoft,
        optionSelectedColor: isDark ? p.gold : p.ink,
        optionActiveBg: p.hover,
      },
      DatePicker: { colorBgContainer: field, activeBg: field, cellActiveWithRangeBg: activeSoft, activeBorderColor: p.gold },
      Checkbox: { colorWhite: p.goldFg },
      Radio: { colorWhite: p.goldFg },
      Segmented: {
        trackBg: isDark ? "#0E131F" : "#E6E8E1",
        itemSelectedBg: isDark ? "#232C42" : p.gold,
        itemSelectedColor: isDark ? p.gold : p.goldFg,
        itemColor: p.inkSoft,
        itemHoverColor: p.ink,
        itemHoverBg: isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.04)",
      },
      Card: { headerFontSize: 15 },
      Table: {
        headerBg: isDark ? "#161D2C" : p.hover,
        headerColor: p.inkSoft,
        headerSplitColor: "transparent",
        rowHoverBg: p.hover,
        borderColor: p.line,
      },
      Statistic: { contentFontSize: 24, titleFontSize: 12.5 },
      Tag: { defaultBg: p.slateSoft, defaultColor: p.slate },
      Drawer: { footerPaddingBlock: 12, colorBgElevated: isDark ? "#141B2A" : p.paper },
      Modal: { contentBg: elevated, headerBg: elevated, footerBg: elevated },
      Tooltip: { colorBgSpotlight: isDark ? "#2A3348" : "#16213A" },
      Pagination: { itemActiveColor: p.accent, itemActiveColorHover: p.accent, itemActiveBg: "transparent" },
      Alert: isDark
        ? { colorErrorBg: p.brickSoft, colorErrorBorder: "#5A2A30", colorSuccessBg: p.tealSoft, colorSuccessBorder: "#1C4A3B", colorInfoBg: p.secondarySoft, colorInfoBorder: "#28397A" }
        : {},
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

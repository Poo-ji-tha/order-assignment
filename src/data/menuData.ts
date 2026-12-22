/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  menuData.ts file - structure of the left navigation menu
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * menuData — Sidebar navigation menu structure.
 *
 * Static data describing the grouped left-nav sections (Overview, Master Data,
 * Algorithm Config, etc.) and their items (name, route path, icon) consumed by
 * the sidebar layout component.
 */
/** One clickable link in the sidebar. */
type MenuItem = {
  name: string; // text shown to the user
  path: string; // route it opens, must match a Route in AppRoutes
  icon: string; // emoji shown to the left of the text
};

/** One headed group of links in the sidebar. */
type MenuSection = {
  title: string; // the small grey heading above the group
  items: MenuItem[];
};

/**
 * The whole sidebar, top to bottom. The Sidebar component walks this list to
 * draw itself, and hides any entry the signed-in user is not allowed to open
 * (see ADMIN_ONLY_PATHS in utils/permissions).
 */
export const menuData: MenuSection[] = [
  {
    title: "OVERVIEW",
    items: [{ name: "Dashboard", path: "/dashboard", icon: "📊" }],
  },
  {
    title: "GEOGRAPHY",
    items: [
      {
        name: "Country",
        path: "/country",
        icon: "🏠",
      },
      { name: "State", path: "/state", icon: "📍" },
      { name: "City", path: "/city", icon: "🛐" },
      {
        name: "Postal Code",
        path: "/postal-code",
        icon: "🧑‍💻",
      },
     
    ],
  },

  {
    title: "MASTER DATA",
    items: [
      {
        name: "3PL Partners",
        path: "/3pl-partners",
        icon: "🏭",
      },
      { name: "3PL Order Mapping", path: "/3pl-order-mapping", icon: "🚚" },
      {name:"Category Type", path:"/category-type", icon:"📦"},
      { name: "Service Category", path: "/service-category", icon: "🔗" },
      { name: "Service Classification", path: "/service-classification", icon: "🏷️" },
      { name: "Classification Mapping", path: "/service-classification-mapping", icon: "🔀" },
      {
        name: "Warranty Entitlement",
        path: "/warranty-entitlement",
        icon: "🛡️",
      },
      { name: "Service Type", path: "/service-type", icon: "🗺️" },
      { name: "Hub", path: "/hub", icon: "🏠" },
      {name: "Hub Order Type Mapping", path: "/hub-order-type-mapping", icon: "🗺️"},
      { name: " Coverage", path: "/coverage", icon: "📍" },
    ],
  },

  {
    title: "ALGORITHM CONFIG",
    items: [
      { name: "Order Types", path: "/order-types", icon: "📋" },
      { name: "Algorithm Profiles", path: "/algorithm-profiles", icon: "⚙️" },
      {
        name: "Parameter Definitions",
        path: "/parameter-definitions",
        icon: "📐",
      },
    ],
  },

  {
    title: "EXT MODULES",
    items: [{ name: "Module Registry", path: "/model-registry", icon: "🔌" }],
  },

  {
    title: "ASSIGNMENT EXECUTION",
    items: [
      { name: "Assignment Log", path: "/assignment-log", icon: "📜" },
      { name: "Manual Trigger", path: "/manual-trigger", icon: "▶️" },
    ],
  },

  {
    title: "AUDIT & VERSIONING",
    items: [
      { name: "Version History", path: "/version-history", icon: "🕐" },
      { name: "Profile Diff Viewer", path: "/profile-diff", icon: "🔍" },
      { name: "System Change Log", path: "/system-log", icon: "📑" },
    ],
  },

  {
    title: "SETTINGS",
    items: [{ name: "User Management", path: "/users", icon: "👥" }],
  },
];

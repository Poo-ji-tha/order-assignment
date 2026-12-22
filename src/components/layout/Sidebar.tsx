/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Sidebar.tsx file - left navigation menu of the app
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Sidebar.tsx — App navigation sidebar.
 *
 * Renders the menuData sections as react-router NavLinks (active-state aware),
 * with a logo header and footer user pill. Static on desktop; an off-canvas
 * drawer on mobile driven by the isOpen/onClose props (overlay closes it).
 */
import { menuData } from "../../data/menuData";
import { NavLink } from "react-router-dom";
import { usePermissions } from "../../utils/permissions";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

/* Sidebar — styled 1:1 with the reference HTML mock (#sidebar). Layout
 * positioning (static on desktop, off-canvas drawer on mobile) is handled by
 * the wrapper; the inner markup uses the ported .sidebar-logo / .nav-section /
 * .nav-item / .user-pill classes for an exact visual match. */
const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { canAccessPath } = usePermissions();

  // Hide the admin-only items (Algorithm Config, Version History, Profile Diff
  // Viewer, User Management) from everyone else; drop sections left empty so we
  // don't render a bare "ALGORITHM CONFIG" heading with nothing under it.
  const sections = menuData
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canAccessPath(item.path)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <nav
        className={`
          fixed lg:static top-0 left-0 h-screen z-50
          w-[240px] min-w-[240px]
          bg-surface border-r border-border flex flex-col overflow-y-auto
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon">⚡</div>
          <div className="logo-text">
            OAS <span>Order Assignment System</span>
          </div>
        </div>

        {/* Menu */}
        <div className="flex-1">
          {sections.map((section, index) => (
            <div key={index} className="nav-section">
              <div className="nav-label">{section.title}</div>
              {section.items.map((item, i) => (
                <NavLink key={i} to={item.path} onClick={onClose}>
                  {({ isActive }) => (
                    <div className={`nav-item ${isActive ? "active" : ""}`}>
                      <span className="nav-icon">{item.icon}</span>
                      {item.name}
                    </div>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </div>

      </nav>
    </>
  );
};

export default Sidebar;

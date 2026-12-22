/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Layout.tsx file - page frame that holds the sidebar, header and content
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Layout.tsx — App shell wrapping authenticated pages.
 *
 * Pins Sidebar + Header to the viewport and scrolls only the content area.
 * Owns the mobile sidebar open/close state and renders children in the main
 * pane. Composes the Sidebar and Header layout components.
 */
import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./header";

/**
 * Layout
 * ------
 * The frame every signed-in screen sits inside: sidebar on the left, header
 * across the top, and the page itself in the scrolling area below.
 *
 * @param children the page component to show in the content area.
 * @returns the complete app frame with that page inside it.
 */
const Layout = ({ children }: { children: React.ReactNode }) => {
  // On a phone the sidebar slides in and out, so its open state lives here.
  // On a desktop the sidebar is always visible and this flag is ignored.
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    // Pin the shell to the viewport so the sidebar always spans full height;
    // only the content area scrolls (the header stays put on top).
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col bg-gray-100 h-screen overflow-hidden">
        <Header onMenuClick={() => setIsSidebarOpen(true)} />

        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};

export default Layout;

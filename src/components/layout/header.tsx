/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  header.tsx file - top bar with the breadcrumb, user name and sign-out button
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * header.tsx — Top app bar for the authenticated shell.
 *
 * Shows a breadcrumb derived from menuData + the current route, a user pill
 * (Redux auth username/initials), and a logout flow gated by LogoutConfirmModal.
 * Logout posts to the auth endpoint, clears Redux/localStorage/token, and
 * redirects to /login. Uses react-router-dom, react-redux, and antd message.
 */
import { useLocation, useNavigate } from "react-router-dom";
import { menuData } from "../../data/menuData";
import { useSelector, useDispatch } from "react-redux";
import { ArrowLeftStartOnRectangleIcon } from "@heroicons/react/24/outline";
import { logout } from "../../app/auth/authSlice";
import { useState } from "react";
import LogoutConfirmModal from "./LogoutConfirmModal";
import { clearAuthToken } from "../../utils/auth";
import { message } from "antd";
import { logoutApi } from "../../services/authApi";

type HeaderProps = {
  onMenuClick: () => void;
};

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const username = useSelector((state: any) => state.auth.username);
  const roles = useSelector((state: any) => state.auth.roles as string[]);

  // Only surface the order-assignment roles: anything starting with "OA"
  // (e.g. OA_ADMIN, OA_VIEWER) plus SUPER_ADMIN. Other roles a user may carry
  // (PHOTOCOMP_*, MES_*, …) are not relevant to this app and are hidden.
  const getRoleLabel = (roles: string[] = []) => {
    const normalized = roles.map((r) => String(r).toUpperCase());

    if (normalized.includes("SUPER_ADMIN")) {
      return "Super Admin";
    }

    if (normalized.includes("OA_ADMIN")) {
      return "Admin";
    }

    if (normalized.includes("OA_EDITOR")) {
      return "Editor";
    }

    if (normalized.includes("OA_VIEWER")) {
      return "Viewer";
    }

    return "—";
  };

  const roleLabel = getRoleLabel(Array.isArray(roles) ? roles : []);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const clearSessionAndRedirect = () => {
    dispatch(logout());
    localStorage.removeItem("auth");
    clearAuthToken();
    setConfirmOpen(false);
    navigate("/login");
  };

  const handleLogout = async () => {
  setLoading(true);

  try {
    const res = await logoutApi();

    if (res?.status === 200 || res?.status === "OK") {
      message.success(res?.message || "Logged out successfully");
      clearSessionAndRedirect();
      return;
    }

    message.error(res?.message || "Logout failed. Please try again.");
  } catch (error: any) {
    const data = error?.response?.data;

    clearSessionAndRedirect();

    message.error(
      data?.message || "Logout failed, but session was cleared"
    );
  } finally {
    setLoading(false);
  }
};

  const getBreadcrumb = () => {
    for (const section of menuData) {
      for (const item of section.items) {
        if (item.path === location.pathname) {
          return { section: section.title, page: item.name };
        }
      }
    }
    return { section: "OVERVIEW", page: "Dashboard" };
  };

  const { section, page } = getBreadcrumb();
  const initials =
    (username || "U")
      .split(/[\s@.]+/)
      .map((p: string) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";

  return (
    <>
      {/* Topbar — matches the reference HTML #topbar */}
      <header
        className="bg-surface border-b border-border flex items-center px-6 gap-4"
        style={{ height: 54, flexShrink: 0 }}
      >
        {/* Hamburger (mobile only) */}
        <button
          type="button"
          className="lg:hidden text-xl text-text leading-none"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          ☰
        </button>

        {/* Breadcrumb */}
        <div className="topbar-breadcrumb">
          <span>{section}</span>
          <span>›</span>
          <span className="crumb-current">{page}</span>
        </div>

        {/* Right actions */}
        <div className="ml-auto flex items-center gap-3">
          {/* User pill */}
          <div className="user-pill" style={{ cursor: "default" }}>
            <div className="user-avatar">{initials}</div>
            <div className="hidden sm:block">
              <div className="user-name max-w-[180px] truncate">
                {username || "User"}
              </div>
              <div className="user-role">{roleLabel}</div>
            </div>
          </div>

          {/* Logout */}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setConfirmOpen(true)}
            aria-label="Sign out"
          >
            <ArrowLeftStartOnRectangleIcon className="w-[18px] h-[18px]" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <LogoutConfirmModal
        open={confirmOpen}
        username={username}
        loading={loading}
        onCancel={() => !loading && setConfirmOpen(false)}
        onConfirm={handleLogout}
      />
    </>
  );
};

export default Header;
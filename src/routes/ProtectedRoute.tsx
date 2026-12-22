/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ProtectedRoute.tsx file - guard that hides a screen when the user is not signed in
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ProtectedRoute — Auth gate for protected pages.
 *
 * Renders its children only when the Redux auth state is authenticated,
 * otherwise silently redirects to /login (preserving the attempted path).
 * Server-side session expiry is handled separately by the axios 401
 * interceptor; see the note below.
 */
import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";

/**
 * Gates protected pages.
 *
 * Auth source of truth = Redux state (set on successful login, persisted via
 * redux-persist). The backend stores the real auth token as an HttpOnly cookie
 * which JS can't read, so we rely on Redux for the synchronous gate.
 *
 * Server-side expiry is caught by the axios 401 interceptor in services/api.ts,
 * which clears Redux and force-redirects to /login?reason=unauthorized — this
 * gate then renders that redirect cleanly on the next render.
 *
 * @param children the screen to show when the user is signed in.
 * @returns the screen, or a redirect to /login when they are not.
 */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  // Remember where the user was heading so we could send them back later.
  const location = useLocation();

  // Read the sign-in flag straight from the persisted Redux auth slice.
  const isAuthenticated = useSelector(
    (state: any) => state.auth.isAuthenticated,
  );

  if (!isAuthenticated) {
    // Silent redirect — no "Unauthorized" banner. The banner is reserved for
    // real session-expiry (caught by the 401 interceptor), not the natural
    // case of an anonymous user landing on a protected page.
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;

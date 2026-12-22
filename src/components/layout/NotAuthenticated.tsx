/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  NotAuthenticated.tsx file - 401 screen shown when the session is missing or expired
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * NotAuthenticated.tsx — 401 "Not authenticated" screen.
 *
 * Full-screen branded page shown when the session is missing or expired:
 * large background "401", lock icon, and a "Go to Login" button that navigates
 * (replace) to /login via react-router-dom's useNavigate. Presentational, no props.
 */
import { useNavigate } from "react-router-dom";

/**
 * NotAuthenticated
 * ----------------
 * The screen shown when the session has expired or the user never signed in.
 *
 * @returns the full-screen 401 message with a button back to the login page.
 */
const NotAuthenticated = () => {
  // Lets the button below move the user without a full page reload.
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center px-4 relative overflow-hidden">
      {/* Big background text */}
      <h1 className="absolute text-[120px] md:text-[180px] font-bold text-gray-200 opacity-40 top-4 select-none tracking-tighter">
        401
      </h1>

      {/* Lock icon */}
      <div className="relative z-10">
        <div className="relative">
          <div className="absolute inset-0 bg-blue-200 rounded-full opacity-40 blur-xl" />
          <div className="relative w-28 h-28 bg-white rounded-full shadow-lg flex items-center justify-center border border-gray-100">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-14 h-14 text-blue-600"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
              />
            </svg>
          </div>
        </div>
      </div>

      <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mt-8 relative z-10">
        You are not authenticated
      </h2>

      <p className="text-gray-500 mt-3 max-w-md text-sm relative z-10">
        Your session has expired or you haven&apos;t signed in yet. Please log
        in to continue.
      </p>

      <div className="flex gap-3 mt-8 relative z-10">
        <button
          onClick={() => navigate("/login", { replace: true })}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 shadow-sm"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
};

export default NotAuthenticated;

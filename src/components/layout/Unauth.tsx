/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Unauth.tsx file - 403 screen shown when the user is not allowed on a page
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Unauth.tsx — "Unauthorized" full-screen screen.
 *
 * Shown when the server accepts who the user is but refuses what they are
 * trying to reach. The 401 handler in services/api.ts sends the browser here.
 * Purely presentational apart from its two navigation buttons.
 */
import { useNavigate } from "react-router-dom";

/**
 * Unauthorized
 * ------------
 * Tells the user they do not have permission, and offers a way back to the
 * login page or the dashboard.
 *
 * @returns the full-screen "Unauthorized" message.
 */
const Unauthorized = () => {
  // Lets the buttons below move the user without a full page reload.
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center flex-col bg-gray-50 text-center px-4 relative overflow-hidden">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-red-600 mb-4">
          Unauthorized
        </h1>

        <p className="text-gray-600 mb-6">
          You do not have permission to access this application.
        </p>

        <button
          onClick={() => navigate("/login")}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Go to Login
        </button>
      </div>
       {/* BUTTONS */}
      <div className="flex gap-4 mt-6">
        <button
          onClick={() => navigate("/login")}
          className="px-5 py-2 border rounded-full text-gray-700 text-[12px] hover:bg-gray-100"
        >
          Login
        </button>

        <button
          onClick={() => navigate("/dashboard")}
          className="px-6 py-2 bg-black text-white rounded-full text-[12px] hover:bg-gray-800"
        >
          Back to Homepage
        </button>
      </div>
    </div>
  );
};

export default Unauthorized;
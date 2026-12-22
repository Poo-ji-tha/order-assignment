/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Error.tsx file - 404 page-not-found screen
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Error.tsx — 404 "Page Not Found" fallback screen.
 *
 * Full-screen branded error page with a large background "404", lightning/cloud
 * art, and two navigation buttons (Login, Back to Homepage) wired through
 * react-router-dom's useNavigate. Purely presentational; takes no props.
 */
import { useNavigate } from "react-router-dom";

/**
 * Error
 * -----
 * The screen shown for any web address the app does not recognise. It is the
 * catch-all "*" route in AppRoutes.
 *
 * @returns the full-screen 404 message with two ways back into the app.
 */
const Error = () => {
  // Lets the buttons below move the user without a full page reload.
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center  bg-gray-50 text-center px-4 relative overflow-hidden">
      {/* BIG BACKGROUND 404 */}
      <h1 className="absolute text-[180px] md:text-[250px] font-bold text-gray-200 opacity-40 top-0 select-none">
        404
      </h1>

      {/* CLOUD + ICON */}
      <div className="relative">
        <div className="w-32 h-20 bg-gray-200 rounded-full relative flex items-center justify-center shadow-inner">
          {/* Lightning ⚡ */}
          <div className="text-red-500 text-6xl mt-12">
            ⚡
          </div>

          {/* Cloud bubbles */}
          <div className="absolute -top-6 left-6 w-16 h-16 bg-gray-200 rounded-full"></div>
          <div className="absolute -top-4 right-6 w-12 h-12 bg-gray-200 rounded-full"></div>
        </div>
      </div>

      {/* TEXT */}
      <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mt-8">
        Oops! Page Not Found
      </h2>

      <p className="text-gray-500 mt-3 max-w-md text-[12px]">
        The page you are looking for doesn't exist. It might have been moved or
        deleted.
      </p>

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

export default Error;

/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ForgotPasswordSent.tsx file - screen shown after a password reset link has been e-mailed
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ForgotPasswordSent — confirmation screen shown after a reset link is requested.
 *
 * Reached by redirect from the Login page once /auth/forgotpassword succeeds.
 * Displays the backend's message (passed via router state) cleanly and offers a
 * link back to sign in.
 */
import { useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/favicon.png";

const DEFAULT_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

const ForgotPasswordSent = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as { message?: string; username?: string } | null;
  const message = state?.message || DEFAULT_MESSAGE;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-white">
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <img src={logo} alt="Order Assignment System" className="w-8 h-8" />
        <span className="font-semibold text-lg">Order Assignment System</span>
      </div>

      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-3xl">
          ✉️
        </div>

        <h1 className="text-2xl font-semibold mb-2">Check your email</h1>

        <p className="text-sm text-gray-600 leading-relaxed">{message}</p>

        {state?.username && (
          <p className="mt-1 text-sm text-gray-500">
            Sent to <span className="font-medium">{state.username}</span>
          </p>
        )}

        <p className="mt-4 text-xs text-gray-400">
          Didn't get it? Check your spam folder, or try again from the sign-in
          page.
        </p>

        <button
          type="button"
          onClick={() => navigate("/login", { replace: true })}
          className="mt-6 w-full p-3 font-semibold text-white rounded-md text-sm"
          style={{ background: "var(--accent)" }}
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
};

export default ForgotPasswordSent;

/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ResetPassword.tsx file - screen used to set a new password from the e-mailed link
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ResetPassword — sets a new password from the emailed reset link.
 *
 * Opened via the link in the reset email:
 *   https://<app-host>/resetpassword?token=<token>
 * Reads the token from the URL (shows an error if it's missing), captures a new
 * password + confirmation, validates them, and POSTs to /auth/resetpassword
 * ({ token, password }). On success it shows the backend message and returns to
 * the sign-in page.
 */
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { message } from "antd";
import { resetPasswordApi } from "../services/authApi";
import logo from "../assets/favicon.png";

/* Shared page chrome (logo + centered card). Defined at module scope so it
 * isn't remounted on each render — otherwise the inputs would lose focus. */
const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen flex items-center justify-center px-4 bg-white">
    <div className="absolute top-6 left-6 flex items-center gap-2">
      <img src={logo} alt="Order Assignment System" className="w-8 h-8" />
      <span className="font-semibold text-lg">Order Assignment System</span>
    </div>
    <div className="w-full max-w-md">{children}</div>
  </div>
);

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token")?.trim() || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

const handleSubmit = async () => {
  if (!password || !confirm) {
    message.error("Please fill in both password fields");
    return;
  }

  if (password.length < 8) {
    message.error("Password must be at least 8 characters");
    return;
  }

  if (password !== confirm) {
    message.error("Passwords do not match");
    return;
  }

  try {
    setLoading(true);

    const res = await resetPasswordApi(token, password);

    console.log("Reset password response:", res);

    // Backend response:
    // {
    //   status: "BAD_REQUEST",
    //   message: "TOKEN_INVALID — reset link is not valid or has already been used. Please request a new one.",
    //   data: null
    // }

    if (
      res?.status === "BAD_REQUEST" ||
      res?.status === "TOKEN_INVALID" ||
      res?.status === "400 Bad Request"
    ) {
      message.error(
        res?.message ||
          "The reset link is invalid or has expired."
      );

      navigate("/error", { replace: true });
      return;
    }

    // Success
    const successMessage =
      typeof res === "object" &&
      res !== null &&
      "message" in res &&
      typeof res.message === "string"
        ? res.message
        : "Your password has been reset successfully.";

    message.success(successMessage);

    setDone(true);
  } catch (error: unknown) {
    console.error("Reset password error:", error);

    /**
     * Extract backend error response.
     */
    const data = (
      error as {
        response?: {
          data?: unknown;
        };
      }
    )?.response?.data;

    /**
     * Backend may return:
     *
     * {
     *   status: "BAD_REQUEST",
     *   message: "TOKEN_INVALID — ..."
     * }
     */

    const backendStatus =
      data &&
      typeof data === "object" &&
      "status" in data &&
      typeof (data as { status?: unknown }).status ===
        "string"
        ? (data as { status: string }).status
        : "";

    const backendMsg =
      typeof data === "string"
        ? data
        : data &&
            typeof data === "object" &&
            "message" in data &&
            typeof (data as { message?: unknown }).message ===
              "string"
          ? (data as { message: string }).message
          : "";

    /**
     * Invalid / expired / already-used token.
     */
    if (
      backendStatus === "BAD_REQUEST" ||
      backendStatus === "TOKEN_INVALID" ||
      /TOKEN_INVALID/i.test(backendMsg) ||
      /reset link/i.test(backendMsg) ||
      /token/i.test(backendMsg)
    ) {
      message.error(
        backendMsg ||
          "The reset link is invalid or has expired."
      );

      navigate("/error", { replace: true });
      return;
    }

    /**
     * Generic API error.
     */
    message.error(
      backendMsg ||
        "Failed to reset password. The link may have expired."
    );
  } finally {
    setLoading(false);
  }
};

  /* Invalid / missing token — the link must be of the form
   * .../resetpassword?token=<value>. */
  if (!token) {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-3xl">
            ⚠️
          </div>
          <h1 className="text-2xl font-semibold mb-2">Invalid reset link</h1>
          <p className="text-sm text-gray-600">
            This password reset link is invalid or has expired. Please request a
            new one from the sign-in page.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block w-full p-3 font-semibold text-white rounded-md text-sm"
            style={{ background: "var(--accent)" }}
          >
            Back to sign in
          </Link>
        </div>
      </Shell>
    );
  }

  /* Success state. */
  if (done) {
    return (
      <Shell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-3xl">
            ✅
          </div>
          <h1 className="text-2xl font-semibold mb-2">Password updated</h1>
          <p className="text-sm text-gray-600">
            Your password has been reset. You can now sign in with your new
            password.
          </p>
          <button
            type="button"
            onClick={() => navigate("/login", { replace: true })}
            className="mt-6 w-full p-3 font-semibold text-white rounded-md text-sm"
            style={{ background: "var(--accent)" }}
          >
            Go to sign in
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-center text-3xl font-semibold mb-2">
        Reset your password
      </h1>
      <p className="text-center text-sm text-gray-500 mb-6">
        Enter a new password for your account.
      </p>

      <div className="p-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            New password
          </label>
          <input
            type="password"
            placeholder="New password"
            className="w-full p-3 border rounded-md text-xs"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Confirm password
          </label>
          <input
            type="password"
            placeholder="Confirm new password"
            className="w-full p-3 border rounded-md text-xs"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          />
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="w-full p-3 font-semibold text-white rounded-md text-xs mt-2 disabled:opacity-60"
          style={{ background: "var(--accent)" }}
        >
          {loading ? "Resetting..." : "Reset password"}
        </button>

        <div className="text-center">
          <Link to="/login" className="text-sm font-bold hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </Shell>
  );
};

export default ResetPassword;

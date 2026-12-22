/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Login.tsx file - sign-in screen with username / password and Google sign-in
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Login — authentication page.
 *
 * Renders username/password login (loginApi) plus Google SSO (googleSsoUrl).
 * Manual login derives the user straight from the login response and stores the
 * JWT. getUserDetailsApi is called ONLY when returning from the SSO redirect
 * (detected via callback params in the URL), never for manual login.
 */
import { useEffect, useState } from "react";
import {
  forgotPasswordApi,
  getUserDetailsApi,
  googleSsoUrl,
  loginApi,
  normalizeAuthUser,
} from "../services/authApi";
import { useDispatch } from "react-redux";
import { setUser } from "../app/auth/authSlice";
import { setAuthToken } from "../utils/auth";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import logo from "../assets/favicon.png";
import { message } from "antd";

const SSO_PENDING_KEY = "orderAssignmentSsoPending";

const Login = () => {
  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(
    () => sessionStorage.getItem(SSO_PENDING_KEY) === "true",
  );

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const unauthorized = searchParams.get("reason") === "unauthorized";
  const redirectTo =
    (location.state as { from?: string } | null)?.from || "/dashboard";

  useEffect(() => {
    if (unauthorized) return;

    // getuserdetails is for the SSO flow ONLY. We're returning from the Google
    // redirect when either the URL carries callback params OR the "SSO pending"
    // marker (set when the user clicked the Google button) is present. A manual
    // username/password login sets neither, so this never runs for manual login.
    const hasSsoCallbackParams =
      searchParams.has("code") ||
      searchParams.has("state") ||
      searchParams.get("sso") === "success";
    const ssoPending = sessionStorage.getItem(SSO_PENDING_KEY) === "true";

    if (!hasSsoCallbackParams && !ssoPending) return;

    let cancelled = false;

    const hydrateSsoUser = async () => {
      setSsoLoading(true);

      try {
        // Some SSO setups return the JWT in the redirect URL — capture it so
        // the Bearer interceptor can authenticate the getuserdetails call.
        const ssoToken =
          searchParams.get("token") || searchParams.get("access_token");
        if (ssoToken) setAuthToken(ssoToken);

        const res = await getUserDetailsApi();
        if (cancelled) return;

        const user = normalizeAuthUser(res);

        sessionStorage.removeItem(SSO_PENDING_KEY);
        dispatch(setUser(user));
        navigate("/dashboard", { replace: true });
      } catch {
        if (cancelled) return;

        sessionStorage.removeItem(SSO_PENDING_KEY);
        message.error("SSO login failed. Please try again.");
        setSsoLoading(false);
      }
    };

    hydrateSsoUser();

    return () => {
      cancelled = true;
    };
  }, [dispatch, navigate, searchParams, unauthorized]);


const isLoginSuccess = (res: any) =>
  res?.message === "Login successful" ||
  res?.status === "200" ||
  res?.status === "OK" ||
  res?.status === "SUCCESS";

const handleLogin = async () => {
  try {
    setLoading(true);

    const res = await loginApi({
      username: form.username.trim(),
      password: form.password,
    });

    // Backend responded but login was NOT successful — always show res.message
    if (!res || !isLoginSuccess(res)) {
      message.error(res?.message || "Login failed. Please try again.");
      return;
    }

    // Successful login
    message.success(res.message || "Login successful");

    const user = normalizeAuthUser(res);
    const roles = user?.roles || [];

    // User has no roles
    if (!roles.length) {
     
      navigate("/unauth", { replace: true });
      return;
    }

    // Set token
    const token =
      typeof res === "object" &&
      res !== null &&
      "token" in res &&
      typeof (res as any).token === "string"
        ? (res as any).token
        : null;

    if (token) {
      setAuthToken(token);
    }

    // Save user in Redux
    dispatch(
      setUser({
        username: user.username,
        roles: user.roles,
      }),
    );

    // Navigate
    navigate(redirectTo || "/search", {
      replace: true,
    });
  } catch (error: unknown) {
    console.error("LOGIN ERROR:", error);

    /*
     * IMPORTANT:
     *
     * For Axios 400/401/403 responses, the backend response
     * is normally available at:
     *
     * error.response.data
     *
     * Example:
     *
     * {
     *   status: "BAD_REQUEST",
     *   message: "Error saving role: Role already exists.",
     *   data: null
     * }
     */

    const axiosError = error as {
      response?: {
        status?: number;
        data?: unknown;
      };
      message?: string;
    };

    const responseData = axiosError?.response?.data;

    let errorMessage = "Invalid username or password";

    // Backend returned a string
    if (
      typeof responseData === "string" &&
      responseData.trim()
    ) {
      errorMessage = responseData.trim();
    }

    // Backend returned an object
    else if (
      responseData &&
      typeof responseData === "object"
    ) {
      const data = responseData as {
        message?: unknown;
        error?: unknown;
        status?: unknown;
      };

      if (
        typeof data.message === "string" &&
        data.message.trim()
      ) {
        errorMessage = data.message.trim();
      } else if (
        typeof data.error === "string" &&
        data.error.trim()
      ) {
        errorMessage = data.error.trim();
      }
    }

    // Only use Axios error message as a last fallback.
    // This prevents "Request failed with status code 400"
    // from being shown when backend has supplied its own message.
    else if (
      axiosError?.message &&
      axiosError.message !==
        "Request failed with status code 400"
    ) {
      errorMessage = axiosError.message;
    }

    message.error(errorMessage);
  } finally {
    setLoading(false);
  }
};

  const handleForgotPassword = async () => {
    const username = form.username.trim();
    if (!username) {
      message.error("Please enter your username to reset your password");
      return;
    }
    try {
      setForgotLoading(true);
      const res = await forgotPasswordApi(username);
      const successMessage =
        typeof res === "object" &&
        res !== null &&
        "message" in res &&
        typeof res.message === "string"
          ? res.message
          : "If an account exists, a password reset link has been sent.";
      // Redirect to a clean confirmation page with the backend's message.
      navigate("/forgot-password-sent", {
        replace: true,
        state: { message: successMessage, username },
      });
    } catch (error: unknown) {
      message.error(
        error instanceof Error
          ? error.message
          : "Failed to send password reset link",
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const handleGoogleSso = () => {
    sessionStorage.setItem(SSO_PENDING_KEY, "true");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-white">
      {/* HEADER */}
      <div className="absolute top-6 left-6 flex items-center gap-2">
        <img src={logo} alt="Order Assignment System" className="w-8 h-8" />
        <span className="font-semibold text-lg">Order Assignment System</span>
      </div>

      <div className="w-full max-w-md">
        <h1 className="text-center text-3xl font-semibold mb-6">
          Sign in to your account
        </h1>

        {unauthorized && (
          <div
            role="alert"
            className="flex items-start gap-2 px-4 py-3 mb-4 rounded-md border border-red-200 bg-red-50 text-red-700 text-sm"
          >
            <span aria-hidden>!</span>
            <div>
              <div className="font-semibold">Unauthorized</div>
              <div className="text-xs text-red-600/90 mt-0.5">
                Your session has expired or you are not signed in. Please sign
                in again to continue.
              </div>
            </div>
          </div>
        )}

        <div className="p-6">
          {/* GOOGLE */}
          <a
            href={googleSsoUrl}
            onClick={handleGoogleSso}
            className="w-full p-3 flex items-center justify-center gap-2 text-sm font-medium border"
            style={{ borderRadius: "var(--radius-sm)" }}
          >
            <img
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              className="w-4 h-4"
            />
            {ssoLoading ? "Completing SSO..." : "Sign in with Google"}
          </a>

          <div className="flex items-center gap-2 my-5">
            <div className="flex-1 h-px bg-gray-200"></div>
            <span className="text-xs text-gray-400">or</span>
            <div className="flex-1 h-px bg-gray-200"></div>
          </div>

          {/* FORM */}
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Username"
              className="w-full p-3 border rounded-md text-xs"
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />

            <input
              type="password"
              placeholder="Password"
              className="w-full p-3 border rounded-md text-xs"
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            {/* BUTTON */}
            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full p-3 font-semibold text-white rounded-md text-xs mt-4"
              style={{ background: "var(--accent)" }}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={forgotLoading}
                className="text-sm font-bold hover:underline disabled:opacity-50"
              >
                {forgotLoading ? "Sending..." : "Forgot password?"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

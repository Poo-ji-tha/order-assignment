/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  App.tsx file - root component that sets the theme, toast messages and routes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * App — Root application component.
 *
 * Wraps the app in an Ant Design ConfigProvider (theme mapped to the reference
 * design tokens, motion/wave disabled), mounts the global Toaster, and renders
 * the route tree via AppRoutes.
 *
 * Toasts: error toasts persist (no auto-timeout), show a custom icon + an X
 * close button, and are dismissed when the user clicks anywhere on the screen.
 * Success/other toasts keep their default auto-dismiss behavior.
 */
import { ConfigProvider } from "antd";
import { useEffect } from "react";
import {
  toast,
  useToasterStore,
} from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";

/* Ant Design theme — mapped 1:1 to the reference HTML design tokens so every
 * antd control (Button / Input / Select / Tabs / Table / Modal / Slider)
 * renders with the same font, colors, radius and sizing as the mock.
 * Motion durations are near-zero and the click wave is disabled to keep the
 * UI flat / animation-free. */
const theme = {
  token: {
    colorPrimary: "#2563eb",
    colorLink: "#2563eb",
    colorLinkHover: "#1d4ed8",
    colorSuccess: "#16a34a",
    colorWarning: "#d97706",
    colorError: "#dc2626",
    colorText: "#0f1523",
    colorTextSecondary: "#4b5468",
    colorTextTertiary: "#9199ab",
    colorBorder: "#e8eaef",
    colorBorderSecondary: "#e8eaef",
    colorBgContainer: "#ffffff",
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 13,
    borderRadius: 8,
    borderRadiusLG: 14,
    controlHeight: 36,
    // Effectively disable motion everywhere (flat, no animation).
    motionDurationFast: "0.001s",
    motionDurationMid: "0.001s",
    motionDurationSlow: "0.001s",
  },
  components: {
    Button: { fontWeight: 600, primaryShadow: "none", defaultShadow: "none" },
    Tabs: {
      inkBarColor: "#2563eb",
      itemColor: "#4b5468",
      itemActiveColor: "#2563eb",
      itemSelectedColor: "#2563eb",
      itemHoverColor: "#0f1523",
      titleFontSize: 13,
    },
    Table: { headerColor: "#9199ab", headerBg: "#f5f6f8" },
  },
};

/**
 * Dismiss any visible error toast when the user clicks anywhere on screen.
 * A short grace window ignores the very click that spawned the toast (e.g. a
 * "Save" click whose validation fails synchronously) so it isn't closed
 * instantly.
 */
const DismissErrorsOnClick = () => {
  const { toasts } = useToasterStore();

  useEffect(() => {
    const onClick = () => {
      const now = Date.now();
      toasts.forEach((t) => {
        if (t.type === "error" && t.visible && now - t.createdAt > 250) {
          toast.dismiss(t.id);
        }
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [toasts]);

  return null;
};

function App() {
  return (
    <ConfigProvider theme={theme} wave={{ disabled: true }}>
      {/* <Toaster
        position="top-center"
        containerStyle={{
          top: 20,
          left: 0,
          right: 0,
        }}
        toastOptions={{
          // Error toasts stay until the user dismisses them (X) or clicks away,
          // and are shown larger/centered for visibility.
          error: {
            duration: Infinity,
            style: {
              minWidth: 360,
              maxWidth: 600,
              padding: "16px 18px",
              fontSize: 15,
              fontWeight: 500,
              color: "#0f1523",
              background: "#fff",
              borderLeft: "4px solid #dc2626",
              boxShadow: "0 10px 30px rgba(0,0,0,0.14)",
            },
          },
        }}
      >
        {(t) => (
          <ToastBar toast={t}>
            {({ icon, message }) => (
              <div className="flex items-center gap-3">
                {t.type === "error" ? (
                  <ExclamationCircleIcon className="h-7 w-7 shrink-0 text-red-500" />
                ) : (
                  icon
                )}

                <div className="flex-1">{message}</div>

                {t.type === "error" && (
                  <button
                    type="button"
                    onClick={() => toast.dismiss(t.id)}
                    aria-label="Close"
                    className="-mr-1 ml-1 shrink-0 rounded p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
          </ToastBar>
        )}
      </Toaster> */}

      <DismissErrorsOnClick />

      <AppRoutes />
    </ConfigProvider>
  );
}

export default App;

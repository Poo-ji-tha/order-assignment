/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  LogoutConfirmModal.tsx file - confirmation popup shown before signing out
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * LogoutConfirmModal.tsx — "Sign out?" confirmation dialog.
 *
 * Clean, app-styled confirmation: a blue-tint icon chip, title, the signed-in
 * user, and Cancel / Sign out actions using the app's design tokens. Controlled
 * via open/loading props; delegates to onCancel and onConfirm.
 */
import { Modal, Button } from "antd";
import { ArrowLeftStartOnRectangleIcon } from "@heroicons/react/24/outline";

/** Props of the sign-out confirmation dialog. */
type Props = {
  open: boolean; // whether the dialog is on screen
  username?: string; // shown so the user can see who is signing out
  loading?: boolean; // true while the sign-out call is in flight
  onCancel: () => void; // called when the user backs out
  onConfirm: () => void; // called when the user really wants to sign out
};

/**
 * LogoutConfirmModal
 * ------------------
 * Asks the user to confirm before signing out, so an accidental click on the
 * header's sign-out button does not end their session.
 *
 * The component owns no state of its own: the header decides when it opens and
 * what happens on each button.
 *
 * @param open      whether the dialog is showing.
 * @param username  the signed-in user's name.
 * @param loading   true to show a spinner on the Sign out button.
 * @param onCancel  handler for the Cancel button.
 * @param onConfirm handler for the Sign out button.
 * @returns the confirmation dialog.
 */
const LogoutConfirmModal = ({
  open,
  username,
  loading,
  onCancel,
  onConfirm,
}: Props) => (
  <Modal
    open={open}
    onCancel={onCancel}
    footer={null}
    title={null}
    width={400}
    centered
    destroyOnHidden
    closable={false}
  >
    <div className="px-6 pt-6 pb-5 text-center">
      <div
        className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
        style={{ background: "rgba(37,99,235,0.1)" }}
      >
        <ArrowLeftStartOnRectangleIcon
          style={{ width: 24, height: 24, color: "var(--accent)" }}
        />
      </div>

      <h2 className="text-lg font-semibold text-[var(--text)]">Sign out?</h2>

      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text2)]">
        {username && (
          <>
            You're signed in as{" "}
            <span className="font-medium text-[var(--text)]">{username}</span>.{" "}
          </>
        )}
        You'll need to sign in again to continue.
      </p>
    </div>

    <div
      className="flex gap-3 px-6 py-4"
      style={{ borderTop: "1px solid var(--border)" }}
    >
      <Button
        block
        onClick={onCancel}
        disabled={loading}
        style={{ height: 40, fontWeight: 600 }}
      >
        Cancel
      </Button>
      <Button
        block
        type="primary"
        loading={loading}
        onClick={onConfirm}
        icon={<ArrowLeftStartOnRectangleIcon style={{ width: 16, height: 16 }} />}
        style={{
          height: 40,
          fontWeight: 600,
          background:
            "linear-gradient(90deg, var(--accent) 0%, var(--accent2) 100%)",
          border: "none",
        }}
      >
        {loading ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  </Modal>
);

export default LogoutConfirmModal;

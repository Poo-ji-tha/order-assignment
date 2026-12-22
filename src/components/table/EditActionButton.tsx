/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  EditActionButton.tsx file - small Edit button shown on a table row
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * EditActionButton.tsx — Standard table-row "Edit" action button.
 *
 * Flat ghost button (matches the HTML reference .btn-ghost.btn-xs: light border,
 * gray text, subtle hover fill). Stateless; fires the supplied onClick handler.
 * Hidden for read-only (OA_VIEWER) users — only editors/admins can edit.
 */
import { usePermissions } from "../../utils/permissions";

/** Props of the row Edit button. */
type Props = {
  onClick: () => void; // what the page should do when Edit is pressed
};

/**
 * EditActionButton
 * ----------------
 * The small "Edit" button that appears in a table row's Actions column.
 * It checks the signed-in user's permissions itself, so no page has to repeat
 * that logic: a read-only (viewer) user simply never sees the button.
 *
 * @param onClick handler that opens the Edit form for that row.
 * @returns the button, or null when the user may not edit.
 */
const EditActionButton = ({ onClick }: Props) => {
  const { canMutate } = usePermissions();

  // Viewers get no Edit button at all.
  if (!canMutate) return null;

  return (
    <button type="button" onClick={onClick} className="oa-edit-btn">
      <span>Edit</span>
    </button>
  );
};

export default EditActionButton;

/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  StatusToggleButton.tsx file - row button that activates or deactivates a record
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * StatusToggleButton.tsx — Standard table-row activate/deactivate toggle.
 *
 * Solid button that reads "Deactivate" (orange) when the row is active and
 * "Activate" (green) when inactive, driven by the `active` prop. Stateless;
 * fires the supplied onClick handler. Hidden for read-only (OA_VIEWER) users.
 */
import { usePermissions } from "../../utils/permissions";

/** Props of the row activate/deactivate button. */
type Props = {
  active: boolean; // the row's current status, which sets the label and colour
  onClick: () => void; // what the page should do when the button is pressed
};

/**
 * StatusToggleButton
 * ------------------
 * The button in a table row that switches a record on or off. It reads
 * "Deactivate" for a record that is currently active and "Activate" for one
 * that is not. Like the Edit button, it hides itself from read-only users.
 *
 * @param active  the row's current status.
 * @param onClick handler that performs the switch (usually after a confirm).
 * @returns the button, or null when the user may not change records.
 */
const StatusToggleButton = ({ active, onClick }: Props) => {
  const { canMutate } = usePermissions();

  // Viewers get no toggle button at all.
  if (!canMutate) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`oa-toggle-btn ${active ? "deactivate" : "activate"}`}
    >
      {active ? "Deactivate" : "Activate"}
    </button>
  );
};

export default StatusToggleButton;

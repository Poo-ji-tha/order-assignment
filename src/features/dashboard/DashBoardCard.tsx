/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  DashBoardCard.tsx file - single number card shown on the dashboard
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * DashBoardCard.tsx — one statistic card on the dashboard.
 *
 * Shows a single number with a small heading above it and a note below, in the
 * colour the dashboard asks for. Purely presentational: it fetches nothing and
 * holds no state of its own.
 */

/** Props of one dashboard card. */
type Props = {
  title: string; // small heading, e.g. "Total Hubs"
  value: string; // the number itself, as text
  sub: string; // supporting note under the number
  color: string; // Tailwind colour name the dashboard chose
};

/**
 * valueColorClass
 * ---------------
 * Maps the Tailwind text-color the caller passes to the reference design's
 * stat-value color modifier (blue / green / warn / red / purple).
 *
 * @param color the Tailwind colour name from the dashboard.
 * @returns the matching design-system modifier, or "" for the default look.
 */
const valueColorClass = (color: string): string => {
  if (/indigo|blue/.test(color)) return "blue";
  if (/green|emerald|teal/.test(color)) return "green";
  if (/amber|orange|yellow/.test(color)) return "warn";
  if (/purple|violet|pink/.test(color)) return "purple";
  if (/red|rose/.test(color)) return "red";
  return "";
};

/**
 * DashboardCard
 * -------------
 * Draws one statistic card. Numbers are formatted with thousands separators
 * so a large count stays easy to read.
 *
 * @param title the small heading above the number.
 * @param value the number to show, as text.
 * @param sub   the supporting note below the number.
 * @param color the Tailwind colour the dashboard picked for this card.
 * @returns the card element.
 */
const DashboardCard = ({ title, value, sub, color }: Props) => {
  // The value arrives as text, so check whether it is really a number.
  const numeric = Number(value);
  const isNumber = !Number.isNaN(numeric) && value.trim() !== "";

  // Only add thousands separators when it genuinely is a number.
  const displayValue = isNumber ? numeric.toLocaleString() : value;

  return (
    <div className="stat-card">
      <div className="stat-label">{title}</div>
      <div className={`stat-value ${valueColorClass(color)}`}>
        {displayValue}
      </div>
      <div className="stat-delta">{sub}</div>
    </div>
  );
};

export default DashboardCard;

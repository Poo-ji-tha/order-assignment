/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Loader.tsx file - loading spinner shown while data is being fetched
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Loader.tsx — Overlay loading spinner.
 *
 * Renders an absolutely-positioned, semi-transparent backdrop with an animated
 * ping/spinner and "Loading data..." label. Returns null when `loading` is
 * false. Pure presentational component controlled by the `loading` prop.
 */
/** Props of the Loader component. */
type LoaderProps = {
  loading: boolean; // true while data is on its way
};

/**
 * Loader
 * ------
 * A translucent cover with a spinner, shown over a table or form while its
 * data is loading. The parent that owns the request decides when it appears.
 *
 * @param loading true to show the spinner, false to show nothing.
 * @returns the overlay, or null when there is nothing to wait for.
 */
const Loader = ({ loading }: LoaderProps) => {
  // Render nothing at all when the parent is not waiting on anything.
  if (!loading) return null;

  return (
    <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex flex-col justify-center items-center z-10">
      {/* Outer pulse */}
      <div className="relative flex items-center justify-center">
        <span className="absolute h-14 w-14 rounded-full bg-blue-400 opacity-30 animate-ping"></span>

        {/* Spinner */}
        <span className="h-10 w-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></span>
      </div>

      <p className="mt-4 text-sm text-blue-700 font-semibold tracking-wide">
        Loading data...
      </p>
    </div>
  );
};

export default Loader;

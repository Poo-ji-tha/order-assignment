/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Offline.tsx file - screen shown when the browser has no internet connection
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * Offline.tsx — "You're offline" full-screen screen.
 *
 * Shown when the browser loses network connectivity: animated wifi-off art on a
 * dark gradient with a "Retry now" button that reloads the page. Purely
 * presentational; takes no props.
 */
/**
 * Offline
 * -------
 * The screen shown while the browser has no network connection. AppRoutes
 * swaps the whole app for this, because nothing else would work anyway.
 *
 * @returns the full-screen "You're offline" message with a Retry button.
 */
const Offline = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-center px-4 relative overflow-hidden">
      {/* Background dots */}
      <div className="absolute inset-0 opacity-20">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-white rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
          />
        ))}
      </div>

      {/* Wifi-off icon */}
      <div className="relative z-10 mb-6">
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Outer rings */}
          <div className="absolute inset-0 border-2 border-red-400 rounded-full" />
          <div className="absolute inset-0 border-2 border-red-400 rounded-full" />
          <div className="relative w-24 h-24 bg-red-500/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-red-400/40">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="w-12 h-12 text-red-300"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3l18 18M8.288 14.212a5.25 5.25 0 0 1 5.733-1.107M5.25 11.25a8.967 8.967 0 0 1 5.231-2.575M1.5 8.25a12.43 12.43 0 0 1 4.464-2.96m12.36 3.7a12.499 12.499 0 0 0-2.92-2.1M12 20.25h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
        </div>
      </div>

      <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 relative z-10">
        You&apos;re offline
      </h1>

      <p className="text-slate-400 max-w-md text-sm md:text-base relative z-10">
        It looks like your internet connection went away. We&apos;ll reconnect
        you automatically as soon as you&apos;re back online.
      </p>

      <div className="mt-8 flex items-center gap-3 relative z-10">
        <div className="w-2.5 h-2.5 bg-red-400 rounded-full" />
        <span className="text-slate-300 text-sm font-medium">
          Waiting for connection…
        </span>
      </div>

      <button
        onClick={() => window.location.reload()}
        className="mt-8 px-6 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full text-sm font-medium backdrop-blur-sm relative z-10"
      >
        Retry now
      </button>
    </div>
  );
};

export default Offline;

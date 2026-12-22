/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  AppRoutes.tsx file - list of every screen in the app and its web address
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * AppRoutes — Application route table.
 *
 * Declares all routes inside a BrowserRouter, wrapping authenticated pages in
 * ProtectedRoute + Layout via the local Protected helper. Redirects based on
 * auth state, shows an Offline screen when the network is down, and renders an
 * Error page for unknown paths.
 */
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Dashboard from "../features/dashboard/Dashboard";
import OrderTypes from "../pages/OrderTypesDetails";
import Login from "../pages/Login";
import ResetPassword from "../pages/ResetPassword";
import ForgotPasswordSent from "../pages/ForgotPasswordSent";
import ProtectedRoute from "./ProtectedRoute";
import { useSelector } from "react-redux";
import { usePermissions } from "../utils/permissions";
import Error from "../components/layout/Error";
import Offline from "../components/layout/Offline";
import { useOnline } from "../utils/useOnline";
import ParameterDefinitionDetails from "../pages/ParameterDefinitionDetails";
import ModelRegistryDetails from "../pages/ModelRegistryDetails";
import ThreePLPartnerDetails from "../pages/ThreePLPartnerDetails";
import ServiceCategoryDetails from "../pages/ServiceCategoryDetails";
import ServiceClassificationDetails from "../pages/ServiceClassificationDetails";
import ServiceClassificationMappingDetails from "../pages/ServiceClassificationMappingDetails";
import WarrantyEntitlementDetails from "../pages/WarrantyEntitlementDetails";
import ServiceTypeDetails from "../pages/ServiceTypeDetails";
import HubDetails from "../pages/HubDetails";
import CoverageDetails from "../pages/CoverageDetails";
import PartnerOrderMappingDetails from "../pages/PartnerOrderMappingDetails";
import AlgorithmProfileDetails from "../pages/AlgorithmProfileDetails";
import AssignmentLogDetails from "../pages/AssignmentLogDetails";
import AssignmentTraceDetails from "../pages/AssignmentTraceDetails";
import ManualTriggerDetails from "../pages/ManualTriggerDetails";
import VersionHistoryDetails from "../pages/VersionHistoryDetails";
import ProfileDiffViewerDetails from "../pages/ProfileDiffViewerDetails";
import SystemChangeLogDetails from "../pages/SystemChangeLogDetails";
import UserManagementDetails from "../pages/UserManagementDetails";
import CountryDetails from "../pages/CountryDetails";
import CityDetails from "../pages/CityDetails";
import StateDetails from "../pages/StateDetails";
import PostalCodeDetails from "../pages/PostalCodeDetails";
import Unauth from "../components/layout/Unauth";
import CategoryTypeDetails from "../pages/CategoryTypeDetails";
import HubOrderTypeDetails from "../pages/HubOrderTypeDetails";



/**
 * Protected
 * ---------
 * Helper: wraps a page in <ProtectedRoute><Layout>…</Layout></ProtectedRoute>
 * Cuts out the repetition that was making this file hard to scan.
 *
 * @param children the page component to show inside the app frame.
 * @returns the page wrapped in the sign-in guard and the sidebar/header shell.
 */
const Protected = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

/**
 * AppRoutes
 * ---------
 * Declares every web address the app answers to and which screen each one
 * shows. Also handles the "signed in / signed out", "admin only" and "no
 * internet" cases before any page is rendered.
 *
 * @returns the router element that App.tsx renders.
 */
const AppRoutes = () => {
  // Is somebody signed in? Used to choose between /login and /dashboard.
  const isAuthenticated = useSelector(
    (state: any) => state.auth.isAuthenticated,
  );

  // Role check used by the admin-only routes below.
  const { isAdmin } = usePermissions();

  // Live network status, so we can swap in the offline screen.
  const online = useOnline();

  /**
   * Wraps an admin-only page (Algorithm Config, Version History, Profile Diff
   * Viewer, User Management). Editors/viewers never see these in the sidebar,
   * so a hit here means a typed or bookmarked URL — bounce them to the
   * dashboard rather than rendering an empty shell.
   *
   * A plain function, not a component: an inline component would get a new
   * identity on every AppRoutes render and remount the page under it.
   *
   * @param page the admin-only screen to show.
   * @returns the guarded page for an admin, otherwise a dashboard redirect.
   */
  const adminOnly = (page: React.ReactNode) =>
    isAdmin ? <Protected>{page}</Protected> : <Navigate to="/dashboard" replace />;

  // Offline takes precedence over everything else — when the user has no
  // network connection there's nothing else they can usefully do.
  if (!online) return <Offline />;

  return (
    <BrowserRouter>
      <Routes>
        {/* DEFAULT — initial load shows login until the user authenticates */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* PUBLIC — if already signed in, bounce away from /login */}
        <Route
          path="/login"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
          }
        />
        <Route path="/error" element={<Error />} />

        {/* PUBLIC — password reset flow (reached via emailed link) */}
        <Route path="/resetpassword" element={<ResetPassword />} />
        <Route path="/forgot-password-sent" element={<ForgotPasswordSent />} />

        {/* OVERVIEW */}
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />

        {/* MASTER DATA */}
        <Route path="/3pl-partners" element={<Protected><ThreePLPartnerDetails /></Protected>} />
        <Route path="/3pl-order-mapping" element={<Protected><PartnerOrderMappingDetails /></Protected>} />
        <Route path="/service-category" element={<Protected><ServiceCategoryDetails /></Protected>} />
        <Route path="/service-classification" element={<Protected><ServiceClassificationDetails /></Protected>} />
        <Route path="/service-classification-mapping" element={<Protected><ServiceClassificationMappingDetails /></Protected>} />
        <Route path="/category-type" element={<Protected><CategoryTypeDetails /></Protected>} />
        <Route path="/warranty-entitlement" element={<Protected><WarrantyEntitlementDetails /></Protected>} />
        <Route path="/service-type" element={<Protected><ServiceTypeDetails /></Protected>} />
        <Route path="/hub" element={<Protected><HubDetails /></Protected>} />
        <Route path="/hub-order-type-mapping" element={<Protected><HubOrderTypeDetails /></Protected>} />
        <Route path="/coverage" element={<Protected><CoverageDetails /></Protected>} />

        {/* ALGORITHM CONFIG — admin / super-admin only */}
        <Route path="/order-types" element={adminOnly(<OrderTypes />)} />
        <Route path="/algorithm-profiles" element={adminOnly(<AlgorithmProfileDetails />)} />
        <Route path="/parameter-definitions" element={adminOnly(<ParameterDefinitionDetails />)} />

        {/* EXT MODULES */}
        <Route path="/model-registry" element={<Protected><ModelRegistryDetails /></Protected>} />

        {/* ASSIGNMENT EXECUTION */}
        <Route path="/assignment-log" element={<Protected><AssignmentLogDetails /></Protected>} />
        <Route path="/assignment-log/trace/:orderId" element={<Protected><AssignmentTraceDetails /></Protected>} />
        <Route path="/manual-trigger" element={<Protected><ManualTriggerDetails /></Protected>} />

        {/* AUDIT & VERSIONING — Version History + Profile Diff are admin-only;
            the System Change Log stays open to editors and viewers. */}
        <Route path="/version-history" element={adminOnly(<VersionHistoryDetails />)} />
        <Route path="/profile-diff" element={adminOnly(<ProfileDiffViewerDetails />)} />
        <Route path="/system-log" element={<Protected><SystemChangeLogDetails /></Protected>} />
        <Route path="/country" element={<Protected><CountryDetails /></Protected>} />
        <Route path="/state" element={<Protected><StateDetails /></Protected>} />
        <Route path="/city" element={<Protected><CityDetails /></Protected>} />
        <Route path="/postal-code" element={<Protected><PostalCodeDetails /></Protected>} />

        {/* SETTINGS — User Management is admin-only; others are redirected. */}
        <Route path="/users" element={adminOnly(<UserManagementDetails />)} />

        {/* UNKNOWN */}
        <Route path="*" element={<Error />} />
        <Route path="unauth" element={<Unauth />} />
       
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;

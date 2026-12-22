/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CoverageMap.tsx file - map screen that shows the areas a partner covers
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/

/**
 * CoverageMap.tsx — Interactive partner coverage map (react-leaflet + leaflet).
 *
 * Cascade:
 *   Partner → Hub
 *
 * Order Type is independent and is loaded directly from listOfOrderTypes().
 *
 * The map itself is driven by partnerId + optional hubId.
 * Auto-fits bounds to the visible markers.
 */

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button, Select, Spin } from "antd";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";

import MarkerClusterGroup from "react-leaflet-cluster";

import { LatLngBounds, divIcon } from "leaflet";

import {
  MapIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";

import {
  getCoveragePoints,
  getPartnerHubs,
} from "../../services/coverageApi";

import { listOfPlPartners } from "../../services/dropdownListsApi";

import { listOfOrderTypes } from "../../services/orderTypeApi";

import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";

/* Shape of one coverage point returned by
 * GET /restcoverage/coveragepoints?partnerId={id}&hubId={id}
 */
type CoveragePoint = {
  hubCoverageId: number;
  serviceProviderHubId: number;
  hubName: string;
  partnerId: number;
  partnerName: string;
  postalCodeId: number;
  postalCode: string;
  latitude: number;
  longitude: number;
  active: boolean;
};

type Option = {
  label: string;
  value: number;
};

const COLORS = [
  "#2563eb",
  "#16a34a",
  "#dc2626",
  "#9333ea",
  "#ea580c",
  "#0891b2",
  "#db2777",
];

const getColor = (partnerId: number) =>
  COLORS[Math.abs(partnerId) % COLORS.length];

/* Small colored circle marker.
 * Cached per colour so we don't rebuild the icon for every point.
 */
const pinIconCache: Record<
  string,
  ReturnType<typeof divIcon>
> = {};

const getPinIcon = (color: string) => {
  if (!pinIconCache[color]) {
    pinIconCache[color] = divIcon({
      className: "coverage-pin",
      html: `<span aria-hidden="true" style="background:${color}"></span>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -12],
    });
  }

  return pinIconCache[color];
};

const getClusterIcon = () => {
  return divIcon({
    className: "coverage-cluster",
    html: `<span aria-hidden="true"></span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
};

/**
 * Normalise the different response wrappers into a plain array:
 *
 * - apiHandler() returns the parsed body: { data: [...] }
 * - raw api.get() returns the axios response:
 *   { data: { data: [...] } }
 */
const toArray = (res: any): any[] => {
  if (!res) return [];

  if (Array.isArray(res)) return res;

  if (Array.isArray(res.data)) return res.data;

  if (Array.isArray(res.data?.content)) {
    return res.data.content;
  }

  if (Array.isArray(res.data?.data)) {
    return res.data.data;
  }

  return [];
};

/**
 * Pans/zooms the map to fit every marker whenever the points change.
 */
const FitBounds = ({
  points,
}: {
  points: CoveragePoint[];
}) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return;

    const bounds = new LatLngBounds(
      points.map(
        (p) =>
          [p.latitude, p.longitude] as [number, number]
      )
    );

    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 13,
    });
  }, [points, map]);

  return null;
};

const CoverageMap = () => {
  const [loading, setLoading] = useState(false);

  const [partners, setPartners] = useState<Option[]>([]);

  const [hubRows, setHubRows] = useState<any[]>([]);

  const [orderTypes, setOrderTypes] = useState<Option[]>([]);

  const hubsCache = useRef<Record<number, any[]>>({});

  const [partnerId, setPartnerId] = useState<number>();

  const [hubId, setHubId] = useState<number>();

  const [orderTypeId, setOrderTypeId] =
    useState<number>();

  const [points, setPoints] =
    useState<CoveragePoint[]>([]);

  const deferredHubRows =
    useDeferredValue(hubRows);

  const hubs = useMemo(
    () =>
      deferredHubRows.map((hub: any) => ({
        label: hub.hubName ?? hub.name,
        value:
          hub.id ??
          hub.serviceProviderHubId ??
          hub.hubId,
      })),
    [deferredHubRows]
  );

  /**
   * On page load:
   *
   * 1. Load Partners
   * 2. Load Order Types
   *
   * These two APIs are independent, so they are
   * requested in parallel.
   */
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);

        const [
          partnersRes,
          orderTypesRes,
        ] = await Promise.all([
          listOfPlPartners(),
          listOfOrderTypes(),
        ]);

        /* Load Partners */
        setPartners(
          toArray(partnersRes).map(
            (partner: any) => ({
              label: partner.name,
              value: partner.id,
            })
          )
        );

        /* Load Order Types independently */
        setOrderTypes(
          toArray(orderTypesRes).map(
            (orderType: any) => ({
              label:
                orderType.orderType ??
                orderType.orderTypeName ??
                orderType.name,
              value:
                orderType.id ??
                orderType.orderTypeId,
            })
          )
        );
      } catch (error) {
        console.error(
          "Failed to load partners or order types:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  /**
   * Keep only points that have usable coordinates.
   */
  const toLocations = (
    res: any
  ): CoveragePoint[] =>
    toArray(res).filter(
      (point: any) =>
        typeof point.latitude === "number" &&
        typeof point.longitude === "number"
    );

  /**
   * Partner selection:
   *
   * Partner → Hub
   *
   * Selecting a partner loads only its hubs.
   *
   * Order Types are independent, so we DO NOT
   * clear or reload orderTypes here.
   */
  const handlePartnerChange = async (
    value?: number
  ) => {
    setPartnerId(value);

    /* Reset Hub */
    setHubId(undefined);

    /* Reset selected Order Type */
    setOrderTypeId(undefined);

    /* Reset Hub data */
    setHubRows([]);

    /* Reset map */
    setPoints([]);

    if (!value) return;

    try {
      setLoading(true);

      /* Check cached hubs first */
      const cachedHubs =
        hubsCache.current[value];

      if (cachedHubs) {
        startTransition(() =>
          setHubRows(cachedHubs)
        );

        return;
      }

      /* Fetch hubs for selected partner */
      const hubsRes =
        await getPartnerHubs(value);

      const rows = toArray(hubsRes);

      /* Cache hubs */
      hubsCache.current[value] = rows;

      startTransition(() =>
        setHubRows(rows)
      );
    } catch (error) {
      console.error(
        "Failed to load partner hubs:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  /**
   * Hub selection:
   *
   * Hub no longer loads Order Types.
   *
   * Order Types are already loaded independently
   * using listOfOrderTypes().
   */
  const handleHubChange = (
    value?: number
  ) => {
    setHubId(value);
  };

  /**
   * Order Type selection.
   *
   * This is completely independent of Partner and Hub.
   */
  const handleOrderTypeChange = (
    value?: number
  ) => {
    setOrderTypeId(value);
  };

  /**
   * Search loads coverage points.
   *
   * Current coverage API supports:
   * - partnerId
   * - optional hubId
   *
   * Order Type is currently only maintained
   * as a UI selection because getCoveragePoints()
   * does not accept orderTypeId.
   */
  const handleSearch = async () => {
    if (!partnerId) return;

    try {
      setLoading(true);

      const res =
        await getCoveragePoints(
          partnerId,
          hubId
        );

      setPoints(toLocations(res));
    } catch (error) {
      console.error(
        "Failed to load coverage points:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  const showMap =
    points.length > 0;

  const totalPostalCodes =
    useMemo(
      () => points.length,
      [points]
    );

  const markers = useMemo(
    () =>
      points.map((point) => (
        <Marker
          key={`${point.hubCoverageId}-${point.postalCodeId}`}
          position={[
            point.latitude,
            point.longitude,
          ]}
          icon={getPinIcon(
            getColor(point.partnerId)
          )}
          title={point.hubName}
        >
          <Tooltip
            direction="top"
            offset={[0, -36]}
            className="coverage-tooltip"
            sticky
          >
            <div className="space-y-0.5">
              <div className="font-semibold">
                Hub:{" "}
                {point.hubName ||
                  "Unknown"}
              </div>

              <div>
                <b>Partner:</b>{" "}
                {point.partnerName ||
                  "Unknown"}
              </div>

              <div>
                <b>Postal Code:</b>{" "}
                {point.postalCode}
              </div>

              <div>
                <b>Lat / Long:</b>{" "}
                {point.latitude},{" "}
                {point.longitude}
              </div>
            </div>
          </Tooltip>

          <Popup>
            <div className="space-y-1">
              <div className="font-semibold">
                {point.hubName}
              </div>

              <div>
                <b>Partner:</b>{" "}
                {point.partnerName}
              </div>

              <div>
                <b>Postal Code:</b>{" "}
                {point.postalCode}
              </div>

              <div>
                <b>Latitude:</b>{" "}
                {point.latitude}
              </div>

              <div>
                <b>Longitude:</b>{" "}
                {point.longitude}
              </div>

              <div>
                <b>Status:</b>{" "}
                {point.active
                  ? "Active"
                  : "Inactive"}
              </div>
            </div>
          </Popup>
        </Marker>
      )),
    [points]
  );

  /**
   * Initial map center.
   * It is overridden by FitBounds once
   * coverage points arrive.
   */
  const center: [number, number] =
    points.length
      ? [
          points[0].latitude,
          points[0].longitude,
        ]
      : [39.8283, -98.5795];

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden mb-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b bg-white">

        {/* Title */}
        <div className="flex items-center gap-2 mr-auto">
          <MapIcon className="w-5 h-5 text-indigo-600" />

          <div>
            <div className="font-semibold text-gray-800">
              Coverage Map
            </div>

            <div className="text-xs text-gray-500">
              Select a Partner to view coverage —
              narrow by Order Type or Hub
            </div>
          </div>
        </div>

        {/* Partner */}
        <Select
          allowClear
          showSearch
          filterOption={(
            input,
            option
          ) =>
            (option?.label ?? "")
              .toString()
              .toLowerCase()
              .includes(
                input.toLowerCase()
              )
          }
          style={{
            width: 220,
          }}
          placeholder="Select Partner"
          loading={loading}
          options={partners}
          value={partnerId}
          onChange={
            handlePartnerChange
          }
        />

        {/* Order Type */}
        <Select
          allowClear
          showSearch
          filterOption={(
            input,
            option
          ) =>
            (option?.label ?? "")
              .toString()
              .toLowerCase()
              .includes(
                input.toLowerCase()
              )
          }
          style={{
            width: 220,
          }}
          placeholder="Filter by Order Type"
          options={orderTypes}
          value={orderTypeId}
          onChange={
            handleOrderTypeChange
          }
        />

        {/* Hub */}
        <Select
          allowClear
          showSearch
          filterOption={(
            input,
            option
          ) =>
            (option?.label ?? "")
              .toString()
              .toLowerCase()
              .includes(
                input.toLowerCase()
              )
          }
          style={{
            width: 220,
          }}
          placeholder="Select Hub"
          disabled={!partnerId}
          options={hubs}
          virtual
          listHeight={320}
          value={hubId}
          onChange={
            handleHubChange
          }
        />

        {/* Search */}
        <Button
          type="primary"
          icon={
            <MagnifyingGlassIcon className="h-4 w-4" />
          }
          disabled={
            !partnerId || loading
          }
          loading={loading}
          onClick={handleSearch}
        >
          Search
        </Button>
      </div>

      {/* Empty state */}
      {!showMap && !loading && (
        <div className="h-[550px] flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <MapIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />

            <h3 className="text-lg font-semibold text-gray-700">
              Coverage Map
            </h3>

            <p className="text-gray-500">
              Select filters and click Search
              to display locations
            </p>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="h-[550px] flex items-center justify-center">
          <Spin size="large" />
        </div>
      )}

      {/* Map */}
      {showMap && !loading && (
        <>
          <div className="px-4 py-2 bg-slate-50 border-b">
            <strong>
              Total Postal Codes:
            </strong>{" "}
            {totalPostalCodes}
          </div>

          <MapContainer
            center={center}
            zoom={10}
            scrollWheelZoom
            style={{
              width: "100%",
              height: "650px",
            }}
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FitBounds
              points={points}
            />

            <MarkerClusterGroup
              chunkedLoading
              iconCreateFunction={
                getClusterIcon
              }
            >
              {markers}
            </MarkerClusterGroup>
          </MapContainer>
        </>
      )}
    </div>
  );
};

export default CoverageMap;
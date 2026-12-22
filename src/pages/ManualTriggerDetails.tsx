/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *-------------------------------------------------------------------------------------------
 *   Purpose:  ManualTriggerDetails.tsx file - screen used to test-run the assignment engine
 *             with your own input
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/

import { useEffect, useState } from "react";
import { Button, Select, message } from "antd";

import {
  triggerAssignment,
  type TriggerOrderInput,
} from "../services/assignmentApi";

import { listOfOrderTypes } from "../services/orderTypeApi";

import { listWarrantyDropdowns } from "../services/warrantyEntitlementApi";

import {
  getServiceTypes,
  listOfProductTypes,
} from "../services/serviceTypeApi";

import {
  listCountries,
  listStates,
  listCities,
  listPostalCodes,
} from "../services/locationApi";

import AssignmentTrace, {
  unwrapTriggerData,
  type TriggerData,
} from "../components/trace/AssignmentTrace";

/**
 * ManualTriggerDetails — dev/QA tool to run the assignment pipeline on demand.
 *
 * Provides a form for order inputs and submits a dry-run trigger,
 * rendering the returned pipeline trace.
 *
 * Repair-specific fields:
 *
 * - Product Type is required for Repair
 * - Warranty Entitlement is required for Repair
 *
 * Warranty Entitlement is optional for other Order Types.
 *
 * Selected Warranty Entitlement is passed to the backend
 * as `claimOrderType`.
 */

type Option = {
  label: string;
  value: string;
};

/* Form type used by the UI */
type TriggerOrderForm = Omit<
  TriggerOrderInput,
  "serviceType"
> & {
  serviceType: string[];
};

const DEFAULT_FORM: TriggerOrderForm = {
  orderId: "",
  orderType: "",
  serviceType: [],
  shippingCountry: "",
  shippingState: "",
  shippingCity: "",
  shippingStreet: "",
  shippingPostalCode: "",
  sfdcOrderLink: "",
  workOrderType: "",
  claimOrderType: "",
  productType: "",
};

/**
 * Converts different API response structures into an array.
 *
 * Supports:
 *
 * {
 *   data: {
 *     content: [...]
 *   }
 * }
 *
 * {
 *   data: {
 *     data: [...]
 *   }
 *
 * {
 *   data: [...]
 * }
 */
const toArray = (res: any): any[] => {
  const d =
    res?.data?.content ??
    res?.data?.data ??
    res?.data ??
    res;

  return Array.isArray(d) ? d : [];
};

const ManualTriggerDetails = () => {
  const [form, setForm] =
    useState<TriggerOrderForm>(DEFAULT_FORM);

  const [running, setRunning] =
    useState(false);

  const [result, setResult] =
    useState<TriggerData | null>(null);

  const [elapsed, setElapsed] =
    useState<number | null>(null);

  /* ============================================================
   * Dropdown option lists
   * ========================================================== */

  const [orderTypes, setOrderTypes] =
    useState<Option[]>([]);

  const [productTypes, setProductTypes] =
    useState<Option[]>([]);

  const [serviceTypes, setServiceTypes] =
    useState<Option[]>([]);

  const [warrantyEntitlements, setWarrantyEntitlements] =
    useState<Option[]>([]);

  const [countries, setCountries] =
    useState<
      {
        id: number;
        name: string;
      }[]
    >([]);

  const [states, setStates] =
    useState<
      {
        id: number;
        name: string;
      }[]
    >([]);

  const [cities, setCities] =
    useState<
      {
        id: number;
        name: string;
      }[]
    >([]);

  const [postalCodes, setPostalCodes] =
    useState<string[]>([]);

  /* ============================================================
   * Selected location IDs
   * ========================================================== */

  const [loc, setLoc] = useState<{
    countryId?: number;
    stateId?: number;
    cityId?: number;
  }>({});

  /**
   * Generic form setter.
   */
  const set = (
    key: keyof TriggerOrderForm,
    value: string | string[],
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /* ============================================================
   * Initial Dropdown Loading
   * ========================================================== */

  useEffect(() => {
    (async () => {
      try {
        const [
          otRes,
          ptRes,
          stRes,
          cRes,
          warrantyRes,
        ] = await Promise.all([
          listOfOrderTypes(),
          listOfProductTypes(),
          getServiceTypes({
            pageNo: 1,
            pageSize: 1000,
          }),
          listCountries(),
          listWarrantyDropdowns(),
        ]);

        /* ======================================================
         * Order Types
         *
         * API example:
         *
         * {
         *   id: 56,
         *   orderType: "Repair",
         *   sfdcCondition: "Tonal Repair",
         *   active: true
         * }
         * ==================================================== */

        setOrderTypes(
          toArray(otRes)
           
            .map((o: any) => ({
              label: o.orderType,
              value: String(
                o.sfdcCondition ||
                  o.orderType,
              ).toLowerCase(),
            })),
        );

        /* ======================================================
         * Product Types
         * ==================================================== */

        setProductTypes(
          toArray(ptRes)
            .filter(Boolean)
            .map((p: string) => ({
              label: p,
              value: p,
            })),
        );

        /* ======================================================
         * Service Types
         * ==================================================== */

        const uniqueServiceTypes = [
          ...new Set(
            toArray(stRes)
              .map(
                (s: any) =>
                  s.serviceType,
              )
              .filter(Boolean),
          ),
        ] as string[];

        setServiceTypes(
          uniqueServiceTypes.map(
            (v) => ({
              label: v,
              value: v,
            }),
          ),
        );

        /* ======================================================
         * Countries
         * ==================================================== */

        setCountries(
          toArray(cRes),
        );

        /* ======================================================
         * Warranty Entitlements
         *
         * IMPORTANT:
         *
         * Warranty API response is:
         *
         * {
         *   status: "OK",
         *   message: "Successfully completed",
         *   data: {
         *     WarrantyEntitlementList: [
         *       "Standard In-Warranty",
         *       "Extended In-Warranty",
         *       "Out-of-Warranty",
         *       "Limited"
         *     ],
         *     PartnerList: [...]
         *   }
         * }
         *
         * Therefore we must read:
         *
         * warrantyRes.data.WarrantyEntitlementList
         *
         * NOT use toArray() here.
         * ==================================================== */

        const warrantyList =
          warrantyRes?.data
            ?.WarrantyEntitlementList ?? [];

        setWarrantyEntitlements(
          Array.isArray(
            warrantyList,
          )
            ? warrantyList
                .filter(Boolean)
                .map(
                  (
                    value: string,
                  ) => ({
                    label: value,
                    value: value,
                  }),
                )
            : [],
        );
      } catch (error) {
        console.error(
          "Failed to load form options:",
          error,
        );

        message.error(
          "Failed to load form options",
        );
      }
    })();
  }, []);

  /* ============================================================
   * Country → State
   * ========================================================== */

  const handleCountry = async (
    countryId: number,
    name: string,
  ) => {
    set(
      "shippingCountry",
      name,
    );

    set(
      "shippingState",
      "",
    );

    set(
      "shippingCity",
      "",
    );

    set(
      "shippingPostalCode",
      "",
    );

    setLoc({
      countryId,
    });

    setStates([]);
    setCities([]);
    setPostalCodes([]);

    try {
      const res =
        await listStates(countryId);

      setStates(
        toArray(res),
      );
    } catch {
      message.error(
        "Failed to load states",
      );
    }
  };

  /* ============================================================
   * State → City
   * ========================================================== */

  const handleState = async (
    stateId: number,
    name: string,
  ) => {
    set(
      "shippingState",
      name,
    );

    set(
      "shippingCity",
      "",
    );

    set(
      "shippingPostalCode",
      "",
    );

    setLoc((l) => ({
      countryId:
        l.countryId,
      stateId,
    }));

    setCities([]);
    setPostalCodes([]);

    try {
      const res =
        await listCities(stateId);

      setCities(
        toArray(res),
      );
    } catch {
      message.error(
        "Failed to load cities",
      );
    }
  };

  /* ============================================================
   * City → Postal Code
   * ========================================================== */

  const handleCity = async (
    cityId: number,
    name: string,
  ) => {
    set(
      "shippingCity",
      name,
    );

    set(
      "shippingPostalCode",
      "",
    );

    setLoc((l) => ({
      ...l,
      cityId,
    }));

    setPostalCodes([]);

    try {
      const res =
        await listPostalCodes(cityId);

      setPostalCodes(
        toArray(res)
          .map(
            (p: any) =>
              p.zipCode,
          )
          .filter(Boolean),
      );
    } catch {
      message.error(
        "Failed to load postal codes",
      );
    }
  };

  /* ============================================================
   * Run Assignment Pipeline
   * ========================================================== */

  const handleRun = async () => {
    /* ---------------------------------------------------------
     * 1. Validate normal required fields
     * --------------------------------------------------------- */

    const required: [
      keyof TriggerOrderInput,
      string,
    ][] = [
      ["orderType", "Order Type"],
      [
        "shippingCountry",
        "Country",
      ],
      [
        "shippingState",
        "State",
      ],
      [
        "shippingCity",
        "City",
      ],
      [
        "shippingPostalCode",
        "Postal Code",
      ],
    ];

    const missing =
      required.find(([key]) => {
        const value = form[key];

        return typeof value ===
          "string"
          ? value.trim() === ""
          : !value;
      });

    if (missing) {
      message.error(
        `${missing[1]} is required`,
      );

      return;
    }

    /* ---------------------------------------------------------
     * 2. Service Type validation
     * --------------------------------------------------------- */

    if (
      !form.serviceType ||
      form.serviceType.length === 0
    ) {
      message.error(
        "Service Type is required",
      );

      return;
    }

    /* ---------------------------------------------------------
     * 3. Find selected Order Type
     * --------------------------------------------------------- */

    const selectedOrderType =
      orderTypes.find(
        (option) =>
          option.value ===
          form.orderType,
      );

    const isRepairOrder =
      selectedOrderType?.label
        ?.toLowerCase()
        .includes("repair") ?? false;

    /* ---------------------------------------------------------
     * 4. Product Type validation
     *
     * Only required for Repair.
     * --------------------------------------------------------- */

    if (
      isRepairOrder &&
      !form.productType.trim()
    ) {
      message.error(
        "Product Type is required for Repair order type",
      );

      return;
    }

    /* ---------------------------------------------------------
     * 5. Warranty Entitlement validation
     *
     * Only required for Repair.
     * --------------------------------------------------------- */

    if (
      isRepairOrder &&
      !form.claimOrderType.trim()
    ) {
      message.error(
        "Warranty Entitlement is required for Repair order type",
      );

      return;
    }

    /* ---------------------------------------------------------
     * 6. Submit
     * --------------------------------------------------------- */

    try {
      setRunning(true);
      setResult(null);

      const start =
        performance.now();

      type TriggerAssignmentPayload =
        Omit<
          TriggerOrderInput,
          "serviceType"
        > & {
          serviceType: string;
        };

      const payload: TriggerAssignmentPayload =
        {
          ...form,

          /**
           * Service Type array → string
           */
          serviceType:
            form.serviceType.join(
              "|",
            ),

          /**
           * Product Type
           */
          productType:
            form.productType,

          /**
           * Warranty Entitlement
           *
           * The selected Warranty Entitlement
           * is stored in form.claimOrderType.
           *
           * Always sent, for every order type.
           */
          claimOrderType:
            form.claimOrderType,

          /**
           * Work Order Type
           *
           * The selected Service Type is sent as workOrderType.
           */
          workOrderType:
            form.serviceType.join(
              "|",
            ),
        };

      console.log(
        "Trigger Assignment Payload:",
        payload,
      );

      const res =
        await triggerAssignment(
          payload,
          true,
        );

      const ms = Math.round(
        performance.now() -
          start,
      );

      const data =
        unwrapTriggerData(res);

      setElapsed(ms);
      setResult(data);

      if (data?.error) {
        message.warning(
          "Pipeline completed with errors",
        );
      } else {
        message.success(
          "Dry run complete — not saved",
        );
      }
    } catch (error) {
      console.error(
        "Pipeline run failed:",
        error,
      );

      message.error(
        "Pipeline run failed",
      );
    } finally {
      setRunning(false);
    }
  };

  /* ============================================================
   * Start New Run
   * ========================================================== */

  const newRun = () => {
    setResult(null);
    setElapsed(null);

    /**
     * Optional:
     * Keep the entered form values when starting
     * a new run.
     */
  };

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">
          Manual Trigger
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Dev/QA tool — supply order
          inputs and run the
          assignment pipeline
        </p>
      </div>

      <div className="mb-4 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
        ⚠️ This is a{" "}
        <b>Dev/QA</b> tool. By
        default, runs in Dry-Run
        mode — no actual
        assignments are saved.
      </div>

      {!result && (
        <OrderInputForm
          form={form}
          set={set}
          running={running}
          onRun={handleRun}
          orderTypes={orderTypes}
          productTypes={productTypes}
          serviceTypes={serviceTypes}
          warrantyEntitlements={
            warrantyEntitlements
          }
          countries={countries}
          states={states}
          cities={cities}
          postalCodes={postalCodes}
          loc={loc}
          onCountry={
            handleCountry
          }
          onState={
            handleState
          }
          onCity={
            handleCity
          }
        />
      )}

      {result && (
        <div>
          <div className="mb-4 flex items-center gap-2 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
            ✅ Pipeline completed

            {elapsed != null && (
              <b className="font-semibold">
                in {elapsed}ms
              </b>
            )}

            <span className="text-gray-500">
              (Dry Run — not saved)
            </span>
          </div>

          <Button
            onClick={newRun}
            className="mb-4"
          >
            ← New Run
          </Button>

          <AssignmentTrace
            result={result}
          />
        </div>
      )}
    </>
  );
};

/* ============================================================= */
/* Order Inputs Form                                             */
/* ============================================================= */

const OrderInputForm = ({
  form,
  set,
  running,
  onRun,
  orderTypes,
  productTypes,
  serviceTypes,
  warrantyEntitlements,
  countries,
  states,
  cities,
  postalCodes,
  loc,
  onCountry,
  onState,
  onCity,
}: {
  form: TriggerOrderForm;

  set: (
    k: keyof TriggerOrderForm,
    v: string | string[],
  ) => void;

  running: boolean;
  onRun: () => void;

  orderTypes: Option[];
  productTypes: Option[];
  serviceTypes: Option[];
  warrantyEntitlements: Option[];

  countries: {
    id: number;
    name: string;
  }[];

  states: {
    id: number;
    name: string;
  }[];

  cities: {
    id: number;
    name: string;
  }[];

  postalCodes: string[];

  loc: {
    countryId?: number;
    stateId?: number;
    cityId?: number;
  };

  onCountry: (
    id: number,
    name: string,
  ) => void;

  onState: (
    id: number,
    name: string,
  ) => void;

  onCity: (
    id: number,
    name: string,
  ) => void;
}) => {
  /**
   * Helper to find selected location ID
   * by matching the name.
   */
  const idByName = (
    list: {
      id: number;
      name: string;
    }[],
    name: string,
  ): number | undefined =>
    list.find(
      (x) => x.name === name,
    )?.id;

  /**
   * Find selected Order Type.
   */
  const selectedOrderType =
    orderTypes.find(
      (option) =>
        option.value ===
        form.orderType,
    );

  /**
   * Repair-specific condition.
   */
  const isRepairOrder =
    selectedOrderType?.label
      ?.toLowerCase()
      .includes("repair") ?? false;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-4 border-b pb-2 text-sm font-semibold">
        Order Inputs
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

        {/* =====================================================
            ORDER TYPE
        ====================================================== */}

        <Field
          label="Order Type"
          required
        >
          <Select
            className="w-full"
            placeholder="Select order type"
            showSearch
            optionFilterProp="label"
            value={
              form.orderType ||
              undefined
            }
            onChange={(v) => {
              set(
                "orderType",
                v,
              );

              /**
               * Find selected order type.
               */
              const selected =
                orderTypes.find(
                  (option) =>
                    option.value ===
                    v,
                );

              const repair =
                selected?.label
                  ?.trim()
                  .toLowerCase() ===
                "repair";

              /**
               * If changing away from Repair,
               * clear Repair-specific fields.
               */
              if (!repair) {
                set(
                  "productType",
                  "",
                );

                set(
                  "claimOrderType",
                  "",
                );
              }
            }}
            options={orderTypes}
          />
        </Field>

        {/* =====================================================
            PRODUCT TYPE
        ====================================================== */}

        <Field
          label="Product Type"
          required={isRepairOrder}
        >
          <Select
            className="w-full"
            placeholder="Select product type"
            showSearch
            optionFilterProp="label"
            allowClear
            value={
              form.productType ||
              undefined
            }
            onChange={(v) =>
              set(
                "productType",
                v ?? "",
              )
            }
            options={productTypes}
          />
        </Field>

        {/* =====================================================
            SERVICE TYPE
        ====================================================== */}

        <Field
          label="Service Type"
          required
        >
          <Select
            mode="multiple"
            className="w-full"
            placeholder="Select service type"
            showSearch
            optionFilterProp="label"
            value={
              form.serviceType
            }
            onChange={(v) =>
              set(
                "serviceType",
                v,
              )
            }
            options={
              serviceTypes
            }
          />
        </Field>

        {/* =====================================================
            COUNTRY
        ====================================================== */}

        <Field
          label="Country"
          required
        >
          <Select
            className="w-full"
            placeholder="Select country"
            showSearch
            optionFilterProp="label"
            value={
              loc.countryId
            }
            onChange={(
              id,
              opt: any,
            ) =>
              onCountry(
                id,
                opt.label,
              )
            }
            options={countries.map(
              (c) => ({
                label: c.name,
                value: c.id,
              }),
            )}
          />
        </Field>

        {/* =====================================================
            STATE
        ====================================================== */}

        <Field
          label="State"
          required
        >
          <Select
            className="w-full"
            placeholder="Select state"
            showSearch
            optionFilterProp="label"
            disabled={
              !loc.countryId
            }
            value={
              idByName(
                states,
                form.shippingState,
              ) ??
              undefined
            }
            onChange={(
              id,
              opt: any,
            ) =>
              onState(
                id,
                opt.label,
              )
            }
            options={states.map(
              (s) => ({
                label: s.name,
                value: s.id,
              }),
            )}
          />
        </Field>

        {/* =====================================================
            CITY
        ====================================================== */}

        <Field
          label="City"
          required
        >
          <Select
            className="w-full"
            placeholder="Select city"
            showSearch
            optionFilterProp="label"
            disabled={
              !loc.stateId
            }
            value={
              idByName(
                cities,
                form.shippingCity,
              ) ??
              undefined
            }
            onChange={(
              id,
              opt: any,
            ) =>
              onCity(
                id,
                opt.label,
              )
            }
            options={cities.map(
              (c) => ({
                label: c.name,
                value: c.id,
              }),
            )}
          />
        </Field>

        {/* =====================================================
            POSTAL CODE
        ====================================================== */}

        <Field
          label="Postal Code"
          required
        >
          <Select
            className="w-full"
            placeholder="Select postal code"
            showSearch
            optionFilterProp="label"
            disabled={
              !loc.cityId
            }
            value={
              form.shippingPostalCode ||
              undefined
            }
            onChange={(v) =>
              set(
                "shippingPostalCode",
                v,
              )
            }
            options={postalCodes.map(
              (p) => ({
                label: p,
                value: p,
              }),
            )}
          />
        </Field>

        {/* =====================================================
            WARRANTY ENTITLEMENT
            Added after Postal Code
        ====================================================== */}

        <Field
          label="Warranty Entitlement"
          required={isRepairOrder}
        >
          <Select
            className="w-full"
            placeholder="Select warranty entitlement"
            showSearch
            allowClear
            optionFilterProp="label"
            value={
              form.claimOrderType ||
              undefined
            }
            onChange={(v) =>
              set(
                "claimOrderType",
                v ?? "",
              )
            }
            options={
              warrantyEntitlements
            }
          />
        </Field>
      </div>

      {/* =====================================================
          RUN BUTTON
      ====================================================== */}

      <div className="mt-5">
        <Button
          type="primary"
          loading={running}
          onClick={onRun}
        >
          ▶ Run Pipeline
        </Button>
      </div>
    </div>
  );
};

/* ============================================================= */
/* Field Component                                                */
/* ============================================================= */

const Field = ({
  label,
  required = false,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={className}>
    <label className="mb-1 block text-sm font-medium text-gray-700">
      {label}

      {required && (
        <span className="text-red-500">
          {" "}*
        </span>
      )}
    </label>

    {children}
  </div>
);

export default ManualTriggerDetails;
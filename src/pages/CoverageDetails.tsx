/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CoverageDetails.tsx file - screen used to manage which hub covers which postal code
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState, useMemo } from "react";
import { Button, message } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import DynamicFormModal from "../components/form/DynamicForm";
import BatchImportModal from "../components/form/BatchImportModal";
import CoverageBulkUpdateModal from "../components/form/CoverageBulkUpdateModal";
import CoveragePriorityModal from "../components/form/CoveragePriorityModal";
import {
  getCoverageColumns,
  getCoverageFormConfig,
  type Coverage,
  type CoverageFormLookups,
  type ServiceCategory,
  type OrderTypeCategories,
} from "../data/coverageData";

import {
  getCoverage,
  saveCoverage,
  exportCoverage,
  getPartnerHubs,
  getOrderTypesByHub,
  getOrderTypesByPartner,
  getServiceCategories,
  downloadCoverageTemplate,
  batchUpdateCoverage,
  subscribeCoverageProgress,
} from "../services/coverageApi";
import { listOfPlPartners } from "../services/dropdownListsApi";
import { listOfOrderTypes } from "../services/orderTypeApi";
import { triggerBlobDownload } from "../utils/downloadFile";
import { usePermissions } from "../utils/permissions";
import CoverageMap from "../components/coverage/CoverageMap";

/**
 * CoverageDetails — master-data CRUD page for postal-code coverage tied to hubs.
 *
 * Renders a paginated, searchable/sortable coverage list (getCoverage) with a
 * map view (CoverageMap). Supports Add/Edit via DynamicFormModal, batch import
 * (BatchImportModal), partner/hub dropdown lookups, and exporting all rows.
 */
const CoverageDetails = () => {
  const { canMutate } = usePermissions();
  const [data, setData] = useState<Coverage[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  // Search box text vs. the value actually sent to the API. Status filtering
  // routes through the same `search` param ("true" / "false"), so the two are
  // kept separate to avoid showing "true"/"false" in the search box.
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  

  const [openForm, setOpenForm] = useState(false);
  const [openBatch, setOpenBatch] = useState(false);
  const [openBulkUpdate, setOpenBulkUpdate] = useState(false);
  const [priorityRow, setPriorityRow] = useState<Coverage | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  const [providers, setProviders] = useState<any[]>([]);
  const [batchOrderTypes, setBatchOrderTypes] = useState<any[]>([]);
 const [lookups, setLookups] = useState<CoverageFormLookups>({
  partners: [],
  hubs: [],
  orderTypes: [],
});
  const [lookupsLoaded, setLookupsLoaded] = useState(false);

  const columns = useMemo(() => getCoverageColumns(data), [data]);

  const [selectedOrderTypeIds, setSelectedOrderTypeIds] = useState<number[]>([]);
const [categoriesByOrderType, setCategoriesByOrderType] = useState<Record<number, ServiceCategory[]>>({});

  const toArray = (res: any): any[] => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res?.data?.content)) return res.data.content;
    if (Array.isArray(res?.data?.data)) return res.data.data;
    if (Array.isArray(res.content)) return res.content;
    return [];
  };

  /* Providers are used by the Batch Import modal — loaded up-front since
   * that modal can be opened independently of the form. */
  useEffect(() => {
    (async () => {
      try {
        const pRes = await listOfPlPartners();
        const provList = toArray(pRes);
        setProviders([
          { label: "All", value: "all" },
          ...provList.map((p: any) => ({ label: p.name, value: p.id })),
        ]);
      } catch {
        /* silent */
      }
    })();
  }, []);

  /* Form dropdowns — only the partner list is needed up-front. Hubs cascade
   * off the selected partner. Lazy on first Add/Edit. */
  const loadLookups = async () => {
    try {
      const pRes = await listOfPlPartners();
      const partners = toArray(pRes).map((p: any) => ({
        label: p.name,
        value: p.id,
      }));
      setLookups((prev) => ({ ...prev, partners }));
      setLookupsLoaded(true);
    } catch {
      message.error("Failed to load form options");
    }
  };

  /* Map a hubs response into {label,value} options. The value is the hub's
   * serviceProviderHubId — that's what the save payload expects. */
  const toHubOptions = (res: any) =>
    toArray(res).map((h: any) => ({
      label: h.hubName ?? h.name,
      value: h.serviceProviderHubId ?? h.id ?? h.hubId,
    }));

  /* Partner -> hubs (unchanged from your existing handlePartnerChange) */
const handlePartnerChange = async (partnerId: number) => {
  setFormData((prev: any) => ({
    ...prev,
    partnerId,
    serviceProviderHubId: undefined,
    orderTypeIds: undefined,
  }));
  setLookups((prev) => ({ ...prev, hubs: [], orderTypes: [] }));
  setSelectedOrderTypeIds([]);
  setCategoriesByOrderType({});
  if (!partnerId) return;
  try {
    const res = await getPartnerHubs(partnerId);
    setLookups((prev) => ({ ...prev, hubs: toHubOptions(res) }));
  } catch {
    message.error("Failed to load hubs");
  }
};

/* Hub -> order types */
const handleHubChange = async (hubId: number) => {
  setFormData((prev: any) => ({
    ...prev,
    serviceProviderHubId: hubId,
    orderTypeIds: undefined,
  }));
  setLookups((prev) => ({ ...prev, orderTypes: [] }));
  setSelectedOrderTypeIds([]);
  setCategoriesByOrderType({});
  if (!hubId) return;
  try {
    const res = await getOrderTypesByHub(hubId);
    const list = toArray(res);
    const orderTypes = list.map((ot: any) => ({
      label: ot.orderTypeName,
      value: ot.orderTypeId,
    }));
    setLookups((prev) => ({ ...prev, orderTypes }));
  } catch {
    message.error("Failed to load order types");
  }
};

/* Order Type multi-select -> service categories for every selected type */
const handleOrderTypeChange = async (orderTypeIds: number[]) => {
  setSelectedOrderTypeIds(orderTypeIds);
  if (!formData?.partnerId || orderTypeIds.length === 0) {
    setCategoriesByOrderType({});
    return;
  }
  try {
    const res = await getServiceCategories(formData.partnerId, orderTypeIds);
    const list = toArray(res);
    const map: Record<number, ServiceCategory[]> = {};
    list.forEach((entry: OrderTypeCategories) => {
      map[entry.orderTypeId] = entry.categories ?? [];
    });
    setCategoriesByOrderType(map);
  } catch {
    message.error("Failed to load service categories");
  }
};
  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchValue) {
        // GET /restcoverage/getcoverage/{pageNo}/{pageSize}?search=01002
        // (status filter reuses this param as "true" / "false")
        params.search = searchValue;
      }
          const res = await getCoverage({ pageNo, pageSize, ...params });
      const list = toArray(res);
      const totalCount =
        res?.data?.totalElements || res?.data?.total || list.length;
      setData(list);
      setTotal(totalCount);
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, searchValue]);

  /* Search text — resets the status dropdown to "All". */
  const handleSearch = (v: string) => {
    setPageNo(1);
    setInputValue(v);
    setSearchValue(v);
    
  };

 

  /* ============ HANDLERS ============ */
  const handleAdd = async () => {
    setEditId(null);
    setFormData(null);
    setLookups((prev) => ({ ...prev, hubs: [] }));
    if (!lookupsLoaded) await loadLookups();
    setOpenForm(true);
  };

  

 const handleSubmit = async (values: any) => {
  try {
    const orderTypes = selectedOrderTypeIds.map((otId) => {
      const categories = categoriesByOrderType[otId] ?? [];

      const categoryPayload = categories
        .map((cat: ServiceCategory) => {
          const key = `cat_${otId}_${cat.serviceCategoryId}`;
          const value = values[key];

          if (value === undefined || value === "") return null;

          return {
            serviceCategoryId: cat.serviceCategoryId,
            priority: Number(value),
          };
        })
        .filter(
          (c): c is { serviceCategoryId: number; priority: number } =>
            c !== null
        );

      return {
        orderTypeId: otId,
        categories: categoryPayload,
      };
    });

    const payload = {
      hubCoverageId: editId ?? null,
      serviceProviderHubId: values.serviceProviderHubId,
      postalCode: values.postalCode,
      active: values.active ?? true,
      orderTypes,
    };

    const res = await saveCoverage(payload);

    if (res?.status === "OK" || res?.status === "ok" || res?.status === "200" || res?.status === 200) {
      message.success(res?.message || "Saved");

      setOpenForm(false);
      setEditId(null);
      setFormData(null);
      setSelectedOrderTypeIds([]);
      setCategoriesByOrderType({});
      fetchData();
    } else {
      message.error(res?.message || "Failed to save coverage");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save coverage"
    );
  }
};

  const handleDownloadTemplate = async () => {
    const res = await downloadCoverageTemplate();
    triggerBlobDownload(
      res.data,
      "coverage-template.xlsx",
      res.headers?.["content-type"],
    );
  };

  const handleBatchUpload = async (file: File, provider?: string | number, orderType?: string | number) => {
    const fd = new FormData();
    fd.append("file", file);

    // Only send partnerId if it's not "all"
    if (provider && provider !== "all") {
      fd.append("partnerId", String(provider));
    }

    // Only send orderTypeId if it's not "all"
    if (orderType && orderType !== "all") {
      fd.append("orderTypeId", String(orderType));
    }

    await batchUpdateCoverage(fd);
  };

  const handleBatchProviderChange = async (providerId: string | number) => {
    try {
      let res;

      if (providerId === "all") {
        res = await listOfOrderTypes();
      } else {
        res = await getOrderTypesByPartner(providerId as number);
      }

      const list = toArray(res);
      let orderTypes = list.map((ot: any) => ({
        label: ot.orderType || ot.orderTypeName || ot.name,
        value: ot.id || ot.orderTypeId,
      }));

      // Add "All" option at the beginning for both cases
      orderTypes = [
        { label: "All", value: "all" },
        ...orderTypes,
      ];

      setBatchOrderTypes(orderTypes);
    } catch {
      message.error("Failed to load order types");
      setBatchOrderTypes([]);
    }
  };

  return (
    <>
      <CoverageMap />
      <DataTable
        title="Coverage"
        description="Manage postal code coverage across 3PL partners and hubs"
        data={data}
        columns={columns}
        loading={loading}
        search
        pagination
        
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        onSearch={handleSearch}
        searchValue={inputValue}
        // onStatusChange={handleStatusChange}
        // statusValue={statusValue}
       
        onAdd={handleAdd}
        addButtonLabel="➕ Add Coverage"
        headerActions={
          canMutate ? (
            <div className="flex items-center gap-2">
              <Button onClick={() => setOpenBatch(true)}>📋 Batch Import</Button>
              <Button onClick={() => setOpenBulkUpdate(true)}>⚡ Bulk Update</Button>
            </div>
          ) : undefined
        }
        toolbarActions={
          <div className="flex items-center gap-2">
            
            {/* Coverage exports Excel only — the API has no CSV variant. */}
            <ExportButton
              formats={["XLSX"]}
              exporter={() => exportCoverage("XLSX")}
              baseFileName="coverage"
            />
          </div>
        }
        actions={(row) => (
        <div className="flex items-center gap-3">
          {/* Read-only (OA_VIEWER) users don't get the priority Edit action. */}
          {canMutate && (
            <Button size="small" onClick={() => setPriorityRow(row)} >
              Edit
            </Button>
          )}
        </div>
      )}
      />

     <DynamicFormModal
        open={openForm}
        onClose={() => {
          setOpenForm(false);
          setEditId(null);
          setFormData(null);
          setSelectedOrderTypeIds([]);
          setCategoriesByOrderType({});
        }}
        fields={getCoverageFormConfig(
          lookups,
          handlePartnerChange,
          handleHubChange,
          handleOrderTypeChange,
          formData,
          !!editId,
          selectedOrderTypeIds,
          categoriesByOrderType,
        )}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Coverage" : "➕ Add Coverage"}
        initialValues={formData}
        columns={2}
      />

      <BatchImportModal
        open={openBatch}
        onClose={() => setOpenBatch(false)}
        title="Coverage Batch Update"
        showProvider
        providers={providers}
        orderTypes={batchOrderTypes}
        onProviderChange={handleBatchProviderChange}
        onDownloadTemplate={handleDownloadTemplate}
        onUpload={handleBatchUpload}
        subscribeProgress={subscribeCoverageProgress}
        onSuccess={fetchData}
      />

      <CoverageBulkUpdateModal
        open={openBulkUpdate}
        onClose={() => setOpenBulkUpdate(false)}
        onSaved={fetchData}
        partners={providers.filter((p) => p.value !== "all").map((p) => ({ label: p.label, value: p.value }))}
      />

      <CoveragePriorityModal
        open={priorityRow !== null}
        coverage={priorityRow}
        onClose={() => setPriorityRow(null)}
        onSaved={fetchData}
      />
    </>
  );
};

export default CoverageDetails;

/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  HubOrderTypeDetails.tsx file - screen used to map hubs to the order types they handle
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { Button, Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import StatusToggleButton from "../components/table/StatusToggleButton";
import BulkUpdateModal from "../components/form/BulkHubOrderTypeUpdateModal";
import { hubOrderTypeColumns } from "../data/hubOrderTypeData";
import type { Hub } from "../data/hubOrderTypeData";
import { listOfPlPartners } from "../services/dropdownListsApi";
import {
  getHubOrderTypes,
  createHubOrderType,
} from "../services/hubOrderTypeMappingApi";

import { usePermissions } from "../utils/permissions";

/**
 * HubOrderTypeDetails — CRUD + bulk-update page for hub/order-type/partner
 * capacity mappings.
 */
const HubOrderTypeDetails = () => {
  const { canMutate } = usePermissions();
  const [data, setData] = useState<Hub[]>([]);
  const [loading, setLoading] = useState(false);

  /* paging / filters */
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");
  

  /* modals */
  
  const [openBulk, setOpenBulk] = useState(false);

  /* dropdowns */
  const [partners, setPartners] = useState<any[]>([]);
 

  /* ============ LOAD DROPDOWNS ONCE ============ */
  useEffect(() => {
    (async () => {
      try {
        const res = await listOfPlPartners();
        const list = res?.data?.data || res?.data || [];
        setPartners(list.map((p: any) => ({ label: p.name, value: p.id })));
      } catch {
        /* silent */
      }
    })();

    
  }, []);

  /* ============ FETCH DATA ============ */
  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchValue) params.search = searchValue;
      const res = await getHubOrderTypes({ pageNo, pageSize, ...params });
      const list = res?.data?.content || res?.data?.data || res?.data || [];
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

  /* ============ HANDLERS ============ */
  const handleSearch = (v: string) => {
    setPageNo(1);
    setInputValue(v);
    setSearchValue(v);
    setStatusValue("all");
  };
  const handleStatus = (v: string) => {
    setPageNo(1);
    setStatusValue(v);
    setInputValue("");
    if (v === "active") setSearchValue("true");
    else if (v === "inactive") setSearchValue("false");
    else setSearchValue("");
  };

 

  /* Toggle Active/Inactive — re-save the mapping with `active` flipped. */
  const handleToggleStatus = (row: Hub) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    Modal.confirm({
      title: `${actionLabel} Hub`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.hubName}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createHubOrderType({
            id: row.id,
            hub: { id : row.hubId },
             partnerOrderMapping: {
              id: row.partnerOrderMappingId,
            },
            minCapacity: row.minCapacity,
            maxCapacity: row.maxCapacity,
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message || `${row.hubName} marked ${next ? "Active" : "Inactive"}`,
          );
          fetchData();
        } catch (err: any) {
          message.error(err?.response?.data?.message || "Something went wrong");
        }
      },
    });
  };

  return (
    <>
      <DataTable
        title="Hub - Order Type Mapping"
        description="Manage hub locations and capacity per 3PL partner"
        data={data}
        columns={hubOrderTypeColumns}
        loading={loading}
        search
        pagination
       
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        onSearch={handleSearch}
        onStatusChange={handleStatus}
        searchValue={inputValue}
        statusValue={statusValue}
        headerActions={
          canMutate ? (
            <Button onClick={() => setOpenBulk(true)}>📤 Bulk Update</Button>
          ) : undefined
        }
        actions={(row) => (
          <div className="flex items-center gap-3">
            {/* <EditActionButton onClick={() => handleEdit(row.id)} /> */}
            <StatusToggleButton
              active={row.active}
              onClick={() => handleToggleStatus(row)}
            />
          </div>
        )}
      />

      

    <BulkUpdateModal
  open={openBulk}
  onClose={() => setOpenBulk(false)}
  onSaved={fetchData}
  partners={partners}
/>
    </>
  );
};

export default HubOrderTypeDetails;
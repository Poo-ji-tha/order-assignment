/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceClassificationMappingDetails.tsx file - table of classification mappings with add and edit
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { message } from "antd";

import DataTable from "../components/table/DataTable";
import EditActionButton from "../components/table/EditActionButton";
import ServiceClassificationMappingModal from "../components/form/ServiceClassificationMappingModal";
import ServiceClassificationMappingEditModal from "../components/form/ServiceClassificationMappingEditModal";
import { getClassificationMappingDetails } from "../services/serviceClassificationMappingApi";
import { serviceClassificationMappingColumns } from "../data/serviceClassificationMappingData";

/**
 * ServiceClassificationMappingDetails
 * -----------------------------------
 * Screen for classification mappings: a paged, searchable table with Add and
 * Edit. Add opens the check/uncheck list; Edit opens the read-only status form.
 *
 * @returns the Classification Mapping table and its popups.
 */
const ServiceClassificationMappingDetails = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: "",
  });

  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  /**
   * fetchMappings
   * -------------
   * Loads the current page of mapping rows for the table, using the search
   * text and sort column/direction from the state.
   */
  const fetchMappings = async () => {
    try {
      setLoading(true);

      const params: any = {};

      if (filters.search) {
        params.search = filters.search;
      }

      const res = await getClassificationMappingDetails({
        pageNo,
        pageSize,
        ...params,
      });

      const payload = res?.data || {};
      const list = payload?.content || [];

      setData(list);
      setTotal(payload?.totalElements || 0);
    } catch (error) {
      console.error("Failed to fetch classification mappings", error);
      message.error("Failed to load classification mappings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMappings();
  }, [pageNo, pageSize, filters]);

  /**
   * renderActions
   * -------------
   * Builds the per-row action buttons for the table.
   *
   * @param row the mapping row the buttons belong to.
   * @returns the Edit button for that row.
   */
  const renderActions = (row: any) => (
    <EditActionButton onClick={() => setEditId(row.id)} />
  );

  return (
    <>
      <DataTable
        title="Classification Mapping"
        description="Map service classifications to partners and order types"
        data={data}
        columns={serviceClassificationMappingColumns}
        loading={loading}
        search
        pagination
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        searchValue={filters.search}
        onAdd={() => setAddOpen(true)}
        addButtonLabel="➕ Add Mapping"
        onSearch={(value) => {
          setPageNo(1);
          setFilters({ search: value });
        }}
        actions={renderActions}
      />
      <ServiceClassificationMappingModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={fetchMappings}
      />
      <ServiceClassificationMappingEditModal
        mappingId={editId}
        onClose={() => setEditId(null)}
        onSaved={fetchMappings}
      />
    </>
  );
};

export default ServiceClassificationMappingDetails;

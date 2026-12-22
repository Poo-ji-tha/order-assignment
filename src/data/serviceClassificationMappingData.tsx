/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceClassificationMappingData.tsx file - table columns and row helpers for classification mapping
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceClassificationMappingData — Classification Mapping table columns and
 * helpers that read partner / order type / classification from a showdata row.
 *
 * Row shape (from GET /serviceclassificationmapping/showdata):
 *   {
 *     id, active,
 *     partnerOrderMapping: { id, partner: { id, name }, sfdcOrder: { id, orderType } },
 *     serviceClassification: { id, classificationName, orderType: { id, orderType } }
 *   }
 */
import type { ColumnDef } from "@tanstack/react-table";

/** Columns of the classification mapping table. */
export const serviceClassificationMappingColumns: ColumnDef<any>[] = [
  {
    id: "partnerName",
    header: "3PL PARTNER",
    accessorFn: (row) => row?.partnerOrderMapping?.partner?.name ?? "",
  },
  {
    id: "orderTypeName",
    header: "ORDER TYPE",
    accessorFn: (row) =>
      row?.partnerOrderMapping?.sfdcOrder?.orderType ??
      row?.serviceClassification?.orderType?.orderType ??
      "",
  },
  {
    id: "classificationName",
    header: "CLASSIFICATION",
    accessorFn: (row) => row?.serviceClassification?.classificationName ?? "",
    enableSorting: false,
  },
  {
    id: "active",
    header: "STATUS",
    accessorFn: (row) => row?.active ?? false,
    cell: (info) => {
      const value = info.getValue() as boolean;
      return (
        <span
          className={
            value
              ? "px-2 py-0.5 text-xs rounded bg-green-100 text-green-700"
              : "px-2 py-0.5 text-xs rounded bg-red-100 text-red-700"
          }
        >
          {value ? "● Active" : "● Inactive"}
        </span>
      );
    },
  },
];

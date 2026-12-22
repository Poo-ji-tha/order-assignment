/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  AlgorithmProfileDetails.tsx file - screen used to build and edit the scoring algorithm profiles
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Modal,
  Tabs,
  Input,
  Slider,
  Select,
  Checkbox,
  message,
  Spin,
} from "antd";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import {
  getProfiles,
  getProfileById,
  saveProfile,
  getUseConditions,
  saveUseConditions,
  deleteUseCondition,
  getProfileParameters,
  getParametersDropdown,
  saveProfileParameters,
  listPostalCodes,
} from "../services/algorithmProfileApi";
import { listOfOrderTypes } from "../services/orderTypeApi";
import { listCountries, listStates, listCities } from "../services/locationApi";
import { usePermissions } from "../utils/permissions";

/**
 * AlgorithmProfileDetails — manages assignment algorithm profiles.
 *
 * Two views in one page: a LIST of profile cards grouped by order type
 * (getProfiles), and a DETAIL view with tabs for Use Conditions and
 * Parameters & Weights. Fetches profile data, parameters/dropdowns, and
 * location lookups; supports saving profiles, use conditions, and parameter
 * weights.
 */

type Profile = {
  id: number;
  name: string;
  description?: string;
  active: boolean;
  isDefault?: boolean;
  default?: boolean; // API returns this field name
  runningVersion: number;
  createdBy?: string;
  createdAt?: string;
  modifiedBy?: string | null;
  modifiedAt?: string | null;
  orderType?: { id: number; orderType: string };

  parameters?: {
    parameterName: string;
    parameterKey: string;
    weight: number;
  }[];
};

/* How many cards fit visually in a single row — and therefore how many we show
 * per page. Responsive: 5 on large desktops (>= 1536px), 4 on laptops. Driving
 * pagination off the same number keeps every page a clean single row. */
const useCardsPerRow = () => {
  const getSize = () =>
    typeof window !== "undefined" && window.innerWidth >= 1536 ? 5 : 4;

  const [size, setSize] = useState(getSize);

  useEffect(() => {
    const onResize = () => setSize(getSize());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return size;
};

const AlgorithmProfileDetails = () => {
  const { canMutate } = usePermissions();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<"list" | "detail">("list");
  const [openForm, setOpenForm] = useState(false);
  /* null = create mode (id sent as null); a profile = edit mode (id sent). */
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [orderTypes, setOrderTypes] = useState<any[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  /* Per-order-type page index (0-based). Updated by the row's < / > arrows. */
  const [pageByGroup, setPageByGroup] = useState<Record<string, number>>({});
  /* Cards per row/page — 4 on laptop, 5 on large desktop. */
  const PAGE_SIZE = useCardsPerRow();

  /* ============ LOAD ============
   * Fetch all pages so client-side per-row pagination stays snappy.
   * The same API endpoint (showdata/{pageNo}/{pageSize}) is used for every
   * page; we walk until the response reports `last: true`.
   */
  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const collected: Profile[] = [];
      let page = 1;
      // Hard ceiling so a misbehaving API can't loop forever.
      for (let i = 0; i < 50; i++) {
        const res = await getProfiles({ pageNo: page, pageSize: 50 });
        // apiHandler returns the response body: { status, message, data }.
        // `data` may be a plain array (non-paginated) or a Spring page object
        // ({ content, last, ... }). Handle both.
        const payload = res?.data ?? res ?? {};
        const list: Profile[] = Array.isArray(payload)
          ? payload
          : payload?.content || payload?.data || [];
        const normalizedProfiles = list.map((item: any) => ({
        ...item.profile,
        parameters: item.parameters || [],
        useConditions: item.useConditions || [],
      }));

      collected.push(...normalizedProfiles);
        const isPaginated =
          !Array.isArray(payload) && payload != null && "last" in payload;
        if (!isPaginated || payload.last || list.length === 0) break;
        page += 1;
      }
      setProfiles(collected);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
    (async () => {
      try {
        const res = await listOfOrderTypes();
        const list = res?.data?.data || res?.data?.content || res?.data || [];
        setOrderTypes(
          list.map((o: any) => ({ label: o.orderType, value: o.id })),
        );
      } catch {
        /* silent */
      }
    })();
  }, []);

  /* Group dynamically by orderType.orderType. Any new order type returned by
   * the API will get its own row automatically — nothing hard-coded. */
  const grouped = useMemo(() => {
    const acc: Record<string, Profile[]> = {};
    for (const p of profiles) {
      const k = p.orderType?.orderType || "Other";
      (acc[k] ||= []).push(p);
    }
    return acc;
  }, [profiles]);

  /* Stable order: by total count desc, then alpha — keeps "Installation"
   * near the top when it has the most profiles. */
  const orderedGroupKeys = useMemo(
    () =>
      Object.keys(grouped).sort((a, b) => {
        const diff = grouped[b].length - grouped[a].length;
        return diff !== 0 ? diff : a.localeCompare(b);
      }),
    [grouped],
  );

  const setGroupPage = (key: string, next: number) =>
    setPageByGroup((cur) => ({ ...cur, [key]: next }));

  const groupIcon = (orderType: string) => {
    const k = orderType.toLowerCase();
    if (k.includes("install")) return "📋";
    if (k.includes("repair")) return "🔧";
    if (k.includes("reloc")) return "📦";
    if (k.includes("audit")) return "🧪";
    return "🗂️";
  };

  /* ============ DETAIL ============
   * Reuse the profile object already in the list — no need to refetch by id.
   */
  const openDetail = (profile: Profile) => {
    setActiveProfile(profile);
    setView("detail");
  };

  /* Pencil icon on a card: fetch the full profile by id (GET
   * /algorithmprofile/{id}) and open the form prefilled with those values.
   * Falls back to the card's profile if the fetch fails. */
  const openEdit = async (profile: Profile) => {
    setEditingProfile(profile);
    setOpenForm(true);
    try {
      const res = await getProfileById(profile.id);
      const fresh = res?.data ?? res;
      if (fresh?.id) setEditingProfile(fresh as Profile);
    } catch {
      /* keep the card's profile as the prefill source */
    }
  };

  /* After create/update: refresh the list, and if the edited profile is the
   * one currently open in detail view, reflect the new values in its header. */
  const handleFormSuccess = (saved?: any) => {
    fetchProfiles();
    if (saved?.id) {
      setActiveProfile((cur) =>
        cur && cur.id === saved.id
          ? {
              ...cur,
              name: saved.name,
              description: saved.description,
              active: saved.active,
            }
          : cur,
      );
    }
  };

  /* ============ RENDER ============ */
  return (
    <>
      {view === "list" ? (
        <>
          <div className="page-header">
          <div>
            <div className="page-title">Algorithm Profiles</div>
            <div className="page-sub">
              Routing strategies grouped by order type
            </div>
          </div>
          {canMutate && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingProfile(null);
                setOpenForm(true);
              }}
            >
              ➕ Create Profile
            </button>
          )}
        </div>

        {loading && (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        )}

        {!loading && orderedGroupKeys.length === 0 && (
          <div className="text-center text-sm text-gray-500 py-10 bg-white rounded-xl border border-gray-200">
            No algorithm profiles yet.
          </div>
        )}

        {orderedGroupKeys.map((orderType) => {
          const list = grouped[orderType];
          const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
          const page = Math.min(pageByGroup[orderType] ?? 0, totalPages - 1);
          const start = page * PAGE_SIZE;
          const slice = list.slice(start, start + PAGE_SIZE);
          const canPrev = page > 0;
          const canNext = page < totalPages - 1;

          return (
            <div key={orderType} className="section-card overflow-hidden">
              {/* Group header */}
              <div className="section-card-header">
                <div className="section-card-title flex items-center gap-2">
                  <span>{groupIcon(orderType)}</span>
                  <span>{orderType} Profiles</span>
                </div>
                <div className="flex items-center gap-3">
                  {totalPages > 1 && (
                    <span className="text-[11px] text-text3 font-mono">
                      Page {page + 1} / {totalPages}
                    </span>
                  )}
                  <span className="badge badge-blue">
                    {list.length} profile{list.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {/* Cards row with < / > controls */}
              <div className="relative section-card-body">
                {canPrev && (
                  <button
                    type="button"
                    aria-label="Previous"
                    onClick={() => setGroupPage(orderType, page - 1)}
                    className="absolute left-1 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white border border-gray-200 shadow-md hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 flex items-center justify-center"
                  >
                    <ChevronLeftIcon className="h-5 w-5" />
                  </button>
                )}
                {canNext && (
                  <button
                    type="button"
                    aria-label="Next"
                    onClick={() => setGroupPage(orderType, page + 1)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white border border-gray-200 shadow-md hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 flex items-center justify-center"
                  >
                    <ChevronRightIcon className="h-5 w-5" />
                  </button>
                )}

                <div
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns: `repeat(${PAGE_SIZE}, minmax(0, 1fr))`,
                  }}
                >
                  {slice.map((p) => {
                    const isDefault = p.default ?? p.isDefault ?? false;

                    return (
                      <div
                        key={p.id}
                        onClick={() => openDetail(p)}
                        className="candidate-card cursor-pointer min-h-[120px] flex flex-col justify-between hover:border-[var(--border2)]"
                      >
                        {/* TOP */}
                        <div className="flex items-start justify-between gap-3 mb-1.5">
                          <div className="min-w-0">
                            <strong
                              className="text-[13px] text-text block truncate"
                              title={p.name}
                            >
                              {p.name}
                            </strong>

                            <div className="text-[11px] text-text2 mt-1 leading-5 line-clamp-2">
                              {p.description || "No description"}
                            </div>
                          </div>
                          <span
                              className={`badge whitespace-nowrap ${
                                p.active ? "badge-green" : "badge-red"
                              }`}
                            >
                              {p.active ? "Active" : "Inactive"}
                            </span>
                          {/* BADGE */}
                          {isDefault ? (
                            <span className="badge badge-green whitespace-nowrap">
                              Default
                            </span>
                          ) : (
                            <span className="badge badge-blue whitespace-nowrap">
                              Region
                            </span>
                          )}
                        </div>

                        {/* BOTTOM TAGS + EDIT */}
                        <div className="flex items-end justify-between gap-2 mt-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {p.parameters?.length ? (
                              p.parameters.map((param) => (
                                <span
                                  key={`${param.parameterKey}-${param.parameterName}`}
                                  className="badge badge-gray whitespace-nowrap"
                                >
                                  {param.parameterName} {param.weight}%
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-text3">
                                No parameters configured
                              </span>
                            )}
                          </div>

                          {/* EDIT — stop propagation so the card's openDetail
                              doesn't also fire. */}
                          <button
                            type="button"
                            aria-label="Edit profile"
                            title="Edit profile"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(p);
                            }}
                            className="shrink-0 h-7 w-7 rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 flex items-center justify-center"
                          >
                            <PencilSquareIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Fill empty slots so a partial last page keeps card sizes
                      consistent rather than stretching */}
                  {slice.length < PAGE_SIZE &&
                    Array.from({ length: PAGE_SIZE - slice.length }).map(
                      (_, i) => <div key={`pad-${i}`} aria-hidden />,
                    )}
                </div>
              </div>
            </div>
          );
        })}

        </>
      ) : (
        <ProfileDetailView
          profile={activeProfile!}
          onBack={() => {
            setActiveProfile(null);
            setView("list");
          }}
          onSaved={fetchProfiles}
          onEdit={() => {
            setEditingProfile(activeProfile);
            setOpenForm(true);
          }}
        />
      )}

      <ProfileFormModal
        open={openForm}
        onClose={() => setOpenForm(false)}
        orderTypes={orderTypes}
        profile={editingProfile}
        onSuccess={handleFormSuccess}
      />
    </>
  );
};

/* ===================== Profile Form Modal (Create / Edit) ===================== */
const ProfileFormModal = ({
  open,
  onClose,
  orderTypes,
  onSuccess,
  profile,
}: {
  open: boolean;
  onClose: () => void;
  orderTypes: any[];
  onSuccess: (saved?: any) => void;
  /** null/undefined → create (id sent as null); a profile → edit (id sent). */
  profile?: Profile | null;
}) => {
  const isEdit = !!profile;

  const emptyForm = {
    name: "",
    description: "",
    active: true,
    orderTypeId: undefined as number | undefined,
  };

  const [form, setForm] = useState<any>(emptyForm);

  /* Prefill on open: edit pulls from the profile, create resets to defaults. */
  useEffect(() => {
    if (!open) return;
    if (profile) {
      setForm({
        name: profile.name ?? "",
        description: profile.description ?? "",
        active: profile.active ?? true,
        orderTypeId: profile.orderType?.id,
      });
    } else {
      setForm(emptyForm);
    }
  }, [open, profile]);

  const handleSubmit = async () => {
    if (!form.name || !form.orderTypeId) {
      message.error("Name and Order Type are required");
      return;
    }
    try {
      const payload = {
        id: profile?.id ?? null, // null = new record, id value = update
        name: form.name,
        description: form.description,
        active: form.active,
        orderType: { id: form.orderTypeId },
      };
      const res = await saveProfile(payload);
      if (res?.status === "BAD_REQUEST") {
        message.error(res.message);
        return;
      }
      message.success(isEdit ? "Profile updated" : "Profile created");
      onClose();
      onSuccess(payload);
    } catch {
      message.error(
        isEdit ? "Failed to update profile" : "Failed to create profile",
      );
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} centered width={560}>
      <h2 className="text-lg font-semibold border-b pb-3 mb-4">
        {isEdit ? "✏️ Edit Algorithm Profile" : "➕ Create Algorithm Profile"}
      </h2>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium">Profile Name *</label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Install-TX"
           maxLength={255}
          />
        </div>
        <div>
          <label className="text-sm font-medium">Order Type *</label>
          <Select
            className="w-full"
            value={form.orderTypeId}
            onChange={(v) => setForm({ ...form, orderTypeId: v })}
            options={orderTypes}
            placeholder="Select order type"
          />
        </div>
        <div>
          <label className="text-sm font-medium">Description</label>
          <Input.TextArea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            maxLength={255}
          />
        </div>
        <div>
          <Checkbox
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          >
            Active
          </Checkbox>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="primary" onClick={handleSubmit}>
          {isEdit ? "Save Changes" : "Create Profile"}
        </Button>
      </div>
    </Modal>
  );
};

/* ===================== Profile Detail View ===================== */

/* ===================== Profile Detail View ===================== */
const ProfileDetailView = ({
  profile,
  onBack,
  onSaved,
  onEdit,
}: {
  profile: Profile;
  onBack: () => void;
  onSaved: () => void;
  onEdit: () => void;
}) => {
  const { canMutate } = usePermissions();

  type ConditionRow = {
    id: number;
    countryId: { id: number; name: string; code?: string } | null;
    stateId: { id: number; name: string; code?: string } | null;
    cityId: { id: number; name: string } | null;
    postalCodeId:
      | { id: number; postalCode?: string; zipCode?: string }
      | string
      | null;
    createdBy?: string;
    createdAt?: string;
  };

  type LocationRow = {
    countryId?: number;
    stateId?: number;
    cityId?: number;
    postalCodeId?: number;
  };

  const [conditions, setConditions] = useState<ConditionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /* ===================== ADD CONDITION FORM ===================== */

  const [rows, setRows] = useState<LocationRow[]>([{}]);

  const [statesByCountry, setStatesByCountry] = useState<
    Record<number, { label: string; value: number }[]>
  >({});

  const [citiesByState, setCitiesByState] = useState<
    Record<number, { label: string; value: number }[]>
  >({});

  const [postalCodesByCity, setPostalCodesByCity] = useState<
    Record<number, { label: string; value: number }[]>
  >({});

  const [countryOpts, setCountryOpts] = useState<
    { label: string; value: number }[]
  >([]);

  /* ===================== HELPERS ===================== */

  const toRows = (res: any): any[] => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res?.data?.content)) return res.data.content;
    if (Array.isArray(res?.data?.data)) return res.data.data;
    return [];
  };

  /* ===================== LOAD CONDITIONS ===================== */

  const reloadConditions = async () => {
    try {
      setLoading(true);

      // apiHandler returns the body { status, message, data }, so the
      // conditions live at res.data — normalise via toRows.
      const list = toRows(await getUseConditions(profile.id));

      setConditions(list);
    } catch {
      message.error("Failed to load conditions");
    } finally {
      setLoading(false);
    }
  };

  /* ===================== INITIAL LOAD ===================== */

  useEffect(() => {
    reloadConditions();

    (async () => {
      try {
        const res = await listCountries();

        const list = toRows(res);

        setCountryOpts(
          list.map((c: any) => ({
            label: c.name,
            value: c.id,
          })),
        );
      } catch {
        /* silent */
      }
    })();
  }, []);

  /* ===================== LOAD STATES ===================== */

  const ensureStates = async (countryId: number) => {
    if (statesByCountry[countryId]) return;

    try {
      const list = toRows(await listStates(countryId));

      setStatesByCountry((cur) => ({
        ...cur,
        [countryId]: list.map((s: any) => ({
          label: s.name,
          value: s.id,
        })),
      }));
    } catch {
      /* silent */
    }
  };

  /* ===================== LOAD CITIES ===================== */

  const ensureCities = async (stateId: number) => {
    if (citiesByState[stateId]) return;

    try {
      const list = toRows(await listCities(stateId));

      setCitiesByState((cur) => ({
        ...cur,
        [stateId]: list.map((c: any) => ({
          label: c.name,
          value: c.id,
        })),
      }));
    } catch {
      /* silent */
    }
  };

  /* ===================== LOAD POSTAL CODES ===================== */

  const ensurePostalCodes = async (cityId: number) => {
    if (postalCodesByCity[cityId]) return;

    try {
      // apiHandler returns the body { status, message, data }, so the postal
      // codes live at res.data — normalise via toRows like the other dropdowns.
      const list = toRows(await listPostalCodes(cityId));

      setPostalCodesByCity((cur) => ({
        ...cur,
        [cityId]: list.map((p: any) => ({
          label: p.zipCode,
          value: p.id,
        })),
      }));
    } catch {
      /* silent */
    }
  };

  /* ===================== UPDATE ROW ===================== */

  const updateRow = (i: number, patch: Partial<LocationRow>) =>
    setRows((cur) => cur.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  /* ===================== COUNTRY CHANGE ===================== */

  const handleRowCountry = (i: number, countryId?: number) => {
    updateRow(i, {
      countryId,
      stateId: undefined,
      cityId: undefined,
      postalCodeId: undefined,
    });

    if (countryId) {
      ensureStates(countryId);
    }
  };

  /* ===================== STATE CHANGE ===================== */

  const handleRowState = (i: number, stateId?: number) => {
    updateRow(i, {
      stateId,
      cityId: undefined,
      postalCodeId: undefined,
    });

    if (stateId) {
      ensureCities(stateId);
    }
  };

  /* ===================== CITY CHANGE ===================== */

  const handleRowCity = async (i: number, cityId?: number) => {
    updateRow(i, {
      cityId,
      postalCodeId: undefined,
    });

    if (cityId) {
      await ensurePostalCodes(cityId);
    }
  };

  /* ===================== ROW ACTIONS ===================== */

  const addRow = () => setRows((cur) => [...cur, {}]);

  const removeRow = (i: number) =>
    setRows((cur) =>
      cur.length <= 1 ? [{}] : cur.filter((_, idx) => idx !== i),
    );

  /* ===================== DELETE CONDITION ===================== */

  const handleDeleteCondition = async (id: number) => {
    try {
      await deleteUseCondition(id);

      message.success("Condition deleted");

      reloadConditions();
    } catch {
      message.error("Failed to delete condition");
    }
  };

  /* ===================== SAVE CONDITIONS ===================== */

  const handleSaveAll = async () => {
    const payload = rows
      .map((r) => ({
        countryId: r.countryId ?? null,
        stateId: r.stateId ?? null,
        cityId: r.cityId ?? null,
        postalCodeId: r.postalCodeId ?? null,
      }))
      .filter(
        (r) =>
          r.countryId !== null ||
          r.stateId !== null ||
          r.cityId !== null ||
          r.postalCodeId !== null,
      );

    if (payload.length === 0) {
      message.error("Add at least one condition before saving");
      return;
    }

    try {
      setSaving(true);

      const res: any = await saveUseConditions(profile.id, payload);

      if (res?.message) {
        if (res.status === "OK") {
          message.success(res.message);
        } else {
          message.error(res.message);
        }
      } else {
        message.success("Conditions saved");
      }

      setRows([{}]);

      await reloadConditions();
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to save conditions";

      message.error(msg);
    } finally {
      setSaving(false);
    }
  };

  /* ===================== RENDER ===================== */

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <Button icon={<ArrowLeftIcon className="h-4 w-4" />} onClick={onBack}>
          Back
        </Button>

        <div>
          <div className="page-title">{profile.name}</div>

          <div className="page-sub">{profile.description}</div>
        </div>

        {canMutate && (
          <Button className="ml-auto" onClick={onEdit}>
            ✏️ Edit Profile
          </Button>
        )}
      </div>

      {/* TABS */}
      <Tabs
        defaultActiveKey="conditions"
        destroyInactiveTabPane
        items={[
          {
            key: "conditions",
            label: "Use Conditions",
            children: (
              <div className="space-y-5">
                {/* EXISTING CONDITIONS */}
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b bg-gray-50 font-semibold text-sm">
                    Existing Conditions
                  </div>

                  {loading ? (
                    <div className="p-6 flex justify-center">
                      <Spin />
                    </div>
                  ) : conditions.length === 0 ? (
                    <div className="p-6 text-sm text-gray-500">
                      No conditions found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            <th className="px-4 py-2.5">Country</th>
                            <th className="px-4 py-2.5">State</th>
                            <th className="px-4 py-2.5">City</th>
                            <th className="px-4 py-2.5">Postal Code</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {conditions.map((c) => {
                            const zip =
                              typeof c.postalCodeId === "object"
                                ? c.postalCodeId?.zipCode
                                : undefined;
                            return (
                              <tr key={c.id} className="hover:bg-gray-50">
                                <td className="px-4 py-2.5">
                                  {c.countryId?.name || "—"}
                                </td>
                                <td className="px-4 py-2.5">
                                  {c.stateId?.name || "—"}
                                </td>
                                <td className="px-4 py-2.5">
                                  {c.cityId?.name || "—"}
                                </td>
                                <td className="px-4 py-2.5 font-mono">
                                  {zip || "—"}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  {canMutate && (
                                    <Button
                                      danger
                                      size="small"
                                      onClick={() => handleDeleteCondition(c.id)}
                                    >
                                      Delete
                                    </Button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* ADD CONDITIONS */}
                <div className="rounded-lg border border-gray-200 bg-[#f8fafc] p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
                    Add Use Conditions
                  </div>

                  {rows.map((r, i) => {
                    const stateOpts = r.countryId
                      ? statesByCountry[r.countryId] || []
                      : [];

                    const cityOpts = r.stateId
                      ? citiesByState[r.stateId] || []
                      : [];

                    const postalOpts = r.cityId
                      ? postalCodesByCity[r.cityId] || []
                      : [];

                    return (
                      <div
                        key={i}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_80px] gap-3 mb-3 items-end"
                      >
                        {/* COUNTRY */}
                        <div>
                          {i === 0 && (
                            <label className="text-[11px] font-medium text-gray-600 block mb-1">
                              Country
                            </label>
                          )}

                          <Select
                            className="w-full"
                            placeholder="Select country"
                            value={r.countryId}
                            onChange={(v) => handleRowCountry(i, v)}
                            options={countryOpts}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                          />
                        </div>

                        {/* STATE */}
                        <div>
                          {i === 0 && (
                            <label className="text-[11px] font-medium text-gray-600 block mb-1">
                              State
                            </label>
                          )}

                          <Select
                            className="w-full"
                            placeholder="Select state"
                            value={r.stateId}
                            onChange={(v) => handleRowState(i, v)}
                            options={stateOpts}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            disabled={!r.countryId}
                          />
                        </div>

                        {/* CITY */}
                        <div>
                          {i === 0 && (
                            <label className="text-[11px] font-medium text-gray-600 block mb-1">
                              City
                            </label>
                          )}

                          <Select
                            className="w-full"
                            placeholder="Select city"
                            value={r.cityId}
                            onChange={(v) => handleRowCity(i, v)}
                            options={cityOpts}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            disabled={!r.stateId}
                          />
                        </div>

                        {/* POSTAL CODE */}
                        <div>
                          {i === 0 && (
                            <label className="text-[11px] font-medium text-gray-600 block mb-1">
                              Postal Code
                            </label>
                          )}

                          <Select
                            className="w-full"
                            placeholder="Select postal code"
                            value={r.postalCodeId}
                            onChange={(v) =>
                              updateRow(i, {
                                postalCodeId: v,
                              })
                            }
                            options={postalOpts}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            disabled={!r.cityId}
                          />
                        </div>

                        {/* REMOVE */}
                        <div className="flex justify-center">
                          {rows.length > 1 && (
                            <Button
                              danger
                              size="small"
                              onClick={() => removeRow(i)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {canMutate && (
                    <button
                      type="button"
                      onClick={addRow}
                      className="text-sm text-indigo-600 font-medium hover:text-indigo-800 hover:underline"
                    >
                      + Add another use condition
                    </button>
                  )}
                </div>

                {/* SAVE */}
                {canMutate && (
                  <div className="flex justify-end mt-5">
                    <Button
                      type="primary"
                      loading={saving}
                      onClick={handleSaveAll}
                      style={{
                        background:
                          "linear-gradient(90deg, #3b82f6 0%, #4f46e5 100%)",
                        borderColor: "transparent",
                        fontWeight: 600,
                        boxShadow: "0 2px 6px rgba(59,130,246,0.25)",
                      }}
                    >
                      💾 Save Conditions
                    </Button>
                  </div>
                )}
              </div>
            ),
          },

          {
            key: "weights",
            label: "Parameters & Weights",
            children: (
              <ParameterWeightsTab profileId={profile.id} onSaved={onSaved} />
            ),
          },
        ]}
      />
    </div>
  );
};

/* A single calculation model a parameter can be backed by. The dropdown
 * endpoint nests these under each parameter's `modules` array. The save payload
 * needs the `parameterModelId`; `moduleName`/`technology` drive the label. */
type ModuleOption = {
  parameterModelId: number;
  moduleName: string | null;
  technology: string | null;
};

type ParameterDropdownItem = {
  parameterDefinitionId: number;
  name: string;
  key: string;
  // useAsFilter=true → internal module (no module dropdown shown); false → external module (show module dropdown).
  useAsFilter: boolean;
  modules: ModuleOption[];
};

/* Human label for a module option. `moduleName` is usually null, so fall back
 * to technology, then the raw id — always suffixed with the id to disambiguate
 * the many same-technology entries. */
const moduleOptionLabel = (m: ModuleOption): string => {
  return m.moduleName || m.technology || "Unnamed Module";
};

/* Pull a numeric model id out of a saved-parameter record — a flat
 * `parameterModelId`, or a nested `parameterModel: { id }`. */
const extractModelId = (raw: Record<string, unknown>): number | undefined => {
  if (typeof raw.parameterModelId === "number") return raw.parameterModelId;
  const model = asRecord(raw.parameterModel);
  if (typeof model.id === "number") return model.id;
  if (typeof model.parameterModelId === "number") return model.parameterModelId;
  return undefined;
};

const normalizeModules = (raw: unknown): ModuleOption[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => asRecord(m))
    .filter((m) => typeof m.parameterModelId === "number")
    .map((m) => ({
      parameterModelId: m.parameterModelId as number,
      moduleName: typeof m.moduleName === "string" ? m.moduleName : null,
      technology: typeof m.technology === "string" ? m.technology : null,
    }));
};

/* The parameters dropdown returns one entry per parameter definition, each
 * carrying a `modules` array of the models that can supply it. Normalize
 * defensively to whichever id/name keys the API sends. */
const normalizeDropdownItem = (
  raw: Record<string, unknown>,
): ParameterDropdownItem | null => {
  const id = raw.parameterDefinitionId ?? raw.id;
  const name = raw.name ?? raw.parameterName ?? "";
  const key = raw.key ?? raw.parameterKey ?? "";

  if (typeof id !== "number" || !name) return null;

  return {
    parameterDefinitionId: id,
    name: String(name),
    key: String(key),
    useAsFilter: raw.useAsFilter === true || raw.useAsFilter === "true",
    modules: normalizeModules(raw.modules),
  };
};

type ProfileParameterItem = {
  id?: number;
  weight?: number;
  priority?: number;
  parameterModel?: unknown;
  parameterDefinition?: {
    id?: number;
    parameterDefinitionId?: number;
    name?: string;
    key?: string;
  };
};

type SelectedParameter = {
  id?: number;
  parameterDefinitionId: number;
  parameterModelId?: number;
  parameterName: string;
  parameterKey: string;
  weight: number;
  priority: number;
  parameterModel?: unknown;
  // useAsFilter=true → internal module (no module dropdown shown); false → external module (show module dropdown).
  useAsFilter: boolean;
  /* The models available for this parameter (from the dropdown), used to
   * populate the per-row module dropdown. */
  modules: ModuleOption[];
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

const toDataArray = <T,>(res: unknown): T[] => {
  if (Array.isArray(res)) return res as T[];

  const record = asRecord(res);
  if (Array.isArray(record.data)) return record.data as T[];

  const dataRecord = asRecord(record.data);
  if (Array.isArray(dataRecord.data)) return dataRecord.data as T[];
  if (Array.isArray(dataRecord.content)) return dataRecord.content as T[];

  return [];
};

const getProfileParameterId = (item: ProfileParameterItem) =>
  item.parameterDefinition?.id ??
  item.parameterDefinition?.parameterDefinitionId;

const ParameterWeightsTab = ({
  profileId,
  onSaved,
}: {
  profileId: number;
  onSaved: () => void;
}) => {
  const { canMutate } = usePermissions();
  const [allParameters, setAllParameters] = useState<ParameterDropdownItem[]>(
    [],
  );
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectedParams, setSelectedParams] = useState<SelectedParameter[]>([]);
  const [changeReason, setChangeReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchParameters = useCallback(async () => {
    try {
      setLoading(true);

      // Settle independently: a failure loading the profile's saved
      // parameters must not wipe out the dropdown options (and vice versa).
      const [profileResult, dropdownResult] = await Promise.allSettled([
        getProfileParameters(profileId),
        getParametersDropdown(),
      ]);

      if (dropdownResult.status === "rejected") throw dropdownResult.reason;

      const profileList =
        profileResult.status === "fulfilled"
          ? toDataArray<ProfileParameterItem>(profileResult.value)
          : [];

      const dropdownList = toDataArray<Record<string, unknown>>(
        dropdownResult.value,
      )
        .map(normalizeDropdownItem)
        .filter((item): item is ParameterDropdownItem => item !== null);

      setAllParameters(dropdownList);

      const itemByDefinition = new Map<number, ParameterDropdownItem>(
        dropdownList.map((item) => [item.parameterDefinitionId, item]),
      );

      // PRESELECT IDS
      const ids = profileList
        .map(getProfileParameterId)
        .filter((id): id is number => typeof id === "number");

      setSelectedIds(ids);

      // MAP SELECTED PARAMS — each parameter's model id is supplied by the
      // matching dropdown entry's `modules` list. Prefer the model already
      // saved on the profile; otherwise default to the first available model.
      const mappedSelectedParams: SelectedParameter[] = [];

      profileList.forEach((item) => {
        const parameterDefinitionId = getProfileParameterId(item);

        if (!parameterDefinitionId) return;

        const dropdownEntry = itemByDefinition.get(parameterDefinitionId);
        const modules = dropdownEntry?.modules ?? [];
        const useAsFilter = dropdownEntry?.useAsFilter ?? false;
        const savedModelId = extractModelId(asRecord(item));
        const parameterModelId = savedModelId ?? modules[0]?.parameterModelId;

        mappedSelectedParams.push({
          id: item.id,
          parameterDefinitionId,
          parameterModelId,
          parameterName: item.parameterDefinition?.name || "",
          parameterKey: item.parameterDefinition?.key || "",
          weight: Number(item.weight || 0),
          priority: item.priority || 1,
          parameterModel: item.parameterModel,
          useAsFilter,
          modules,
        });
      });

      setSelectedParams(mappedSelectedParams);
    } catch {
      message.error("Failed to load parameters");
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    fetchParameters();
  }, [fetchParameters]);

  const handleSelectChange = (values: number[]) => {
    setSelectedIds(values);

    const mapped = values.map((id) => {
      // EXISTING
      const existing = selectedParams.find(
        (p) => Number(p.parameterDefinitionId) === Number(id),
      );

      if (existing) return existing;

      // NEW PARAM — default the model to the first one this parameter offers.
      const apiParam = allParameters.find(
        (p) => Number(p.parameterDefinitionId) === Number(id),
      );
      const modules = apiParam?.modules ?? [];

      return {
        parameterDefinitionId: apiParam?.parameterDefinitionId ?? id,
        parameterModelId: modules[0]?.parameterModelId,
        parameterName: apiParam?.name || "",
        parameterKey: apiParam?.key || "",
        weight: 0,
        priority: 1,
        useAsFilter: apiParam?.useAsFilter ?? false,
        modules,
      };
    });

    setSelectedParams(mapped);
  };

  const updateWeight = (id: number, value: number) => {
    setSelectedParams((cur) =>
      cur.map((p) =>
        p.parameterDefinitionId === id ? { ...p, weight: value } : p,
      ),
    );
  };

  const updateModel = (id: number, modelId: number) => {
    setSelectedParams((cur) =>
      cur.map((p) =>
        p.parameterDefinitionId === id
          ? { ...p, parameterModelId: modelId }
          : p,
      ),
    );
  };

  // Internal modules (useAsFilter=true) are filters — they don't carry weight,
  // so only external modules count toward the 100% total and validation.
  const internalParams = selectedParams.filter((p) => p.useAsFilter);
  const externalParams = selectedParams.filter((p) => !p.useAsFilter);

  const totalWeight = externalParams.reduce(
    (sum, p) => sum + Number(p.weight || 0),
    0,
  );

  const handleSave = async () => {
  // Validate only if at least one external module exists
  if (externalParams.length > 0) {
    const zeroWeightParams = externalParams.filter(
      (p) => Number(p.weight) === 0
    );

    if (zeroWeightParams.length > 0) {
      message.error(
        `Weight cannot be 0% for: ${zeroWeightParams
          .map((p) => p.parameterName)
          .join(", ")}`
      );
      return;
    }

    if (totalWeight !== 100) {
      message.error("Total weight must equal 100%");
      return;
    }
  }

  // Backend requires a model id for all external parameters.
  const missingModel = externalParams.filter(
    (p) => p.parameterModelId == null
  );

  if (missingModel.length > 0) {
    const names = missingModel
      .map((p) => p.parameterName || `#${p.parameterDefinitionId}`)
      .join(", ");

    message.error(
      `No model is linked for: ${names}. Add a model in the Model Registry first.`
    );
    return;
  }

  try {
    setSaving(true);

    const res = await saveProfileParameters({
      algorithmProfileId: profileId,
      changeReason,
      parameters: selectedParams.map((p) => ({
        parameterDefinitionId: p.parameterDefinitionId,
        parameterModelId: p.parameterModelId,
        weight: Number(p.weight),
      })),
    });

    if (res?.status === "OK") {
      message.success(res?.message || "Parameters saved successfully");

      onSaved();

      // Refresh the multiselect + rows so they reflect what was just saved.
      await fetchParameters();
    } else {
      message.error(res?.message || "Failed to save parameters");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save parameters"
    );
  } finally {
    setSaving(false);
  }
};
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
      {/* INFO */}
      <div className="alert alert-info">
        ⚖️ Configure parameter weights. Total must equal 100%.
      </div>

      {/* MULTI SELECT */}
      <div className="mb-8">
        <label className="text-sm font-semibold block mb-2 text-gray-700">
          Select Parameters
        </label>

        <Select
          mode="multiple"
          className="w-full"
          placeholder="Select Parameters"
          value={selectedIds}
          onChange={handleSelectChange}
          loading={loading}
          showSearch
          optionFilterProp="label"
          style={{ minHeight: 48 }}
          options={
            Array.isArray(allParameters)
              ? allParameters
                  .filter((item) => item?.parameterDefinitionId)
                  .map((item) => ({
                    label: item.name,
                    value: item.parameterDefinitionId,
                  }))
              : []
          }
        />
      </div>

      {/* PARAMETER CARDS */}
      {selectedParams.length > 0 && (
        <>
          {/* INTERNAL MODULES — used as filters (useAsFilter=true). No module
              dropdown and no weight bar; they don't contribute to the 100%. */}
          {internalParams.length > 0 && (
            <div className="mb-6 bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-700">
                  <span>🔒</span>
                  <span>Internal Modules</span>
                </div>
                <span className="badge badge-gray whitespace-nowrap">
                  {internalParams.length} filter
                  {internalParams.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="p-4 space-y-3">
                {internalParams.map((p) => (
                  <div
                    key={p.parameterDefinitionId}
                    className="
                      flex items-center gap-4
                      bg-[#f8fafc]
                      border border-gray-200
                      rounded-xl
                      px-4 py-3
                      hover:border-indigo-300
                      hover:shadow-sm
                    "
                  >
                    {/* NAME / KEY */}
                    <div className="w-48 shrink-0 min-w-0">
                      <h3
                        className="text-sm font-semibold text-gray-800 truncate"
                        title={p.parameterName}
                      >
                        {p.parameterName}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate">
                        {p.parameterKey}
                      </p>
                    </div>

                    {/* TAG */}
                    <span className="ml-auto badge badge-blue whitespace-nowrap">
                      Used as filter
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EXTERNAL MODULES — each on its own line with module dropdown +
              inline weight bar. These are the parameters that carry weight. */}
          {externalParams.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-700">
                  <span>🌐</span>
                  <span>External Modules</span>
                </div>
                <span className="badge badge-blue whitespace-nowrap">
                  {externalParams.length} weighted
                </span>
              </div>
              <div className="p-4 space-y-3">
                {externalParams.map((p) => (
                  <div
                    key={p.parameterDefinitionId}
                    className="
                      flex items-center gap-4
                      bg-[#f8fafc]
                      border border-gray-200
                      rounded-xl
                      px-4 py-3
                      hover:border-indigo-300
                      hover:shadow-sm
                    "
                  >
                    {/* NAME / KEY */}
                    <div className="w-48 shrink-0 min-w-0">
                      <h3
                        className="text-sm font-semibold text-gray-800 truncate"
                        title={p.parameterName}
                      >
                        {p.parameterName}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate">
                        {p.parameterKey}
                      </p>
                    </div>

                    {/* MODULE */}
                    <div className="w-52 shrink-0">
                      <Select
                        className="w-full"
                        size="middle"
                        placeholder="Select module"
                        value={p.parameterModelId}
                        onChange={(v) =>
                          updateModel(p.parameterDefinitionId, v as number)
                        }
                        showSearch
                        optionFilterProp="label"
                        notFoundContent="No modules"
                        options={p.modules.map((m) => ({
                          label: moduleOptionLabel(m),
                          value: m.parameterModelId,
                        }))}
                      />
                    </div>

                    {/* WEIGHT BAR */}
                    <div className="flex-1 min-w-0">
                      <Slider
                        min={0}
                        max={100}
                        value={p.weight}
                        onChange={(v) =>
                          updateWeight(p.parameterDefinitionId, v as number)
                        }
                      />
                    </div>

                    {/* VALUE */}
                    <span className="w-12 shrink-0 text-right text-sm font-semibold text-[#2563EB]">
                      {p.weight}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOTAL */}
          <div className="mt-6 flex justify-end">
            <div
              className={`text-sm font-bold px-4 py-2 rounded-xl ${
                totalWeight === 100
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}
            >
              Total Weight: {totalWeight}%
            </div>
          </div>

          {/* CHANGE REASON */}
          <div className="mt-6">
            <label className="text-sm font-semibold block mb-2 text-gray-700">
              Change Reason
            </label>

            <Input.TextArea
              rows={4}
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="Why are you updating these weights?"
              className="rounded-xl"
            />
          </div>

          {/* SAVE */}
          {canMutate && (
            <div className="mt-6 flex justify-end">
              <Button
                type="primary"
                loading={saving}
                disabled={
                    externalParams.length > 0 && totalWeight !== 100
                }
                onClick={handleSave}
                size="large"
                className="px-8"
                style={{
                  background:
                    "linear-gradient(90deg, #2563eb 0%, #4f46e5 100%)",
                  border: "none",
                  borderRadius: 12,
                  fontWeight: 600,
                  height: 44,
                }}
              >
                Save Weights
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default AlgorithmProfileDetails;

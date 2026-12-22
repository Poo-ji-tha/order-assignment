/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  UserManagementDetails.tsx file - screen used to manage application users and their roles
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import {
  Tabs,
  Button,
  Modal,
  Input,
  Checkbox,
  Select,
  Transfer,
  message,
  Spin,
} from "antd";
import type { TransferDirection } from "antd/es/transfer";
import {
  UsersIcon,
  UserPlusIcon,
  ShieldCheckIcon,
  KeyIcon,
  BuildingOfficeIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import EditActionButton from "../components/table/EditActionButton";
import DataTable from "../components/table/DataTable";
import { useSelector } from "react-redux";
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  getUserRoles,
  addRolesToUser,
  removeRolesFromUser,
  getRoles,
  saveRole,
  getRegistrationForm,
} from "../services/userManagementApi";
import type { ColumnDef } from "@tanstack/react-table";

/**
 * UserManagementDetails — admin page for users and roles.
 *
 * Four tabs: Registered Users (paginated list via getUsers), User Registration
 * (createUser/updateUser), Create Roles (saveRole), and Existing Roles. Also
 * manages a user's role assignments (addRolesToUser / removeRolesFromUser) via
 * an antd Transfer.
 */

/**
 * Treats a response as successful only when it explicitly reports an OK/200
 * status. Anything else (BAD_REQUEST, error strings, missing status, etc.)
 * is treated as a failure so the UI can surface res.message via a toast.
 */
const isSuccessStatus = (res: any) =>
  res?.status === "OK" || res?.status === "200" || res?.status === 200;

const tabLabel = (
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>,
  label: string,
) => (
  <span className="inline-flex items-center gap-2">
    <Icon className="h-4 w-4" />
    {label}
  </span>
);
const UserManagementDetails = () => {
  const userRoles = useSelector((state: any) => state.auth.roles || []);
  const isSuperAdmin = userRoles.some(
    (role: any) => role === "SUPER_ADMIN" || role?.name === "SUPER_ADMIN"
  );

 
   const tabItems = [
  {
    key: "users",
    label: tabLabel(UsersIcon, "Registered Users"),
    children: <RegisteredUsersTab isSuperAdmin={isSuperAdmin} />,
  },
  {
    key: "register",
    label: tabLabel(UserPlusIcon, "User Registration"),
    children: <UserRegistrationTab />,
  },
];

if (isSuperAdmin) {
  tabItems.push(
    {
      key: "create-role",
      label: tabLabel(KeyIcon, "Create Roles"),
      children: <CreateRoleTab />,
    },
    {
      key: "existing-roles",
      label: tabLabel(ShieldCheckIcon, "Existing Roles"),
      children: <ExistingRolesTab isSuperAdmin={isSuperAdmin} />,
    }
  );
}


  return (
    <>
      {/* Light pastel hero header */}
      <div
        className="relative overflow-hidden rounded-2xl mb-6"
        style={{
          background:
            "linear-gradient(90deg, #e0e7ff 0%, #ede9fe 50%, #fce7f3 100%)",
          padding: "22px 26px",
          color: "#4338ca",
          border: "1px solid rgba(139,92,246,0.18)",
          boxShadow: "0 1px 3px rgba(99,102,241,0.08)",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -40,
            top: -40,
            height: 160,
            width: 160,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.55)",
            filter: "blur(36px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -24,
            bottom: -48,
            height: 128,
            width: 128,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.45)",
            filter: "blur(36px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 16,
            right: 22,
            color: "#a5b4fc",
          }}
        >
          <SparklesIcon style={{ width: 26, height: 26 }} />
        </div>
        <div className="flex items-center gap-3 relative">
          <div
            className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: "rgba(255,255,255,0.75)",
              backdropFilter: "blur(4px)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
            }}
          >
            <UsersIcon style={{ width: 24, height: 24, color: "#6366f1" }} />
          </div>
          <div>
            <h1
              style={{
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#4338ca",
                lineHeight: 1.1,
              }}
            >
              User Management
            </h1>
            <p
              style={{
                fontSize: 13,
                marginTop: 2,
                color: "#7c3aed",
              }}
            >
              Manage system users, registration, and role assignments
            </p>
          </div>
        </div>
      </div>
<Tabs size="large" items={tabItems} />
   
    </>
  );
};

/* ===================== Types ===================== */
type UserRole = {
  id: number;
  name: string;
  createdAt?: string;
  modifiedAt?: string | null;
};

type User = {
  id: number;
  username: string;
  name: string;
  companyName: string;
  enabled: boolean;
  createdAt?: string;
  modifiedAt?: string;
  roles?: UserRole[];
};

/* ============ visual helpers ============ */
const AVATAR_GRADIENTS = [
  "linear-gradient(135deg,#e0e7ff,#ede9fe)",
  "linear-gradient(135deg,#e0f2fe,#cffafe)",
  "linear-gradient(135deg,#fef3c7,#fee2e2)",
  "linear-gradient(135deg,#d1fae5,#ccfbf1)",
  "linear-gradient(135deg,#fce7f3,#ffe4e6)",
  "linear-gradient(135deg,#ede9fe,#fae8ff)",
  "linear-gradient(135deg,#dbeafe,#e0e7ff)",
];

const AVATAR_TEXT_COLORS = [
  "#6366f1",
  "#0891b2",
  "#d97706",
  "#059669",
  "#db2777",
  "#9333ea",
  "#2563eb",
];

const hashIndex = (str: string, len: number) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % len;
};

const Avatar = ({ name }: { name: string }) => {
  const initials =
    name
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";
  const idx = hashIndex(name, AVATAR_GRADIENTS.length);
  const bg = AVATAR_GRADIENTS[idx];
  const color = AVATAR_TEXT_COLORS[idx];
  return (
    <div
      className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
      style={{
        background: bg,
        color,
        boxShadow: "0 1px 4px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.6)",
      }}
    >
      {initials}
    </div>
  );
};

const ROLE_PALETTE = [
  "bg-blue-50 text-blue-700",
  "bg-purple-50 text-purple-700",
  "bg-pink-50 text-pink-700",
  "bg-amber-50 text-amber-700",
  "bg-emerald-50 text-emerald-700",
  "bg-cyan-50 text-cyan-700",
  "bg-indigo-50 text-indigo-700",
  "bg-rose-50 text-rose-700",
];

const roleColor = (name: string) => {
  // Strong colors for well-known roles, hashed colors for everything else.
  if (/SUPER_ADMIN/i.test(name)) return "bg-rose-100 text-rose-800 ring-1 ring-rose-200";
  if (/ADMIN/i.test(name)) return "bg-indigo-50 text-indigo-700";
  if (/EDITOR/i.test(name)) return "bg-amber-50 text-amber-700";
  if (/VIEWER/i.test(name)) return "bg-emerald-50 text-emerald-700";
  return ROLE_PALETTE[hashIndex(name, ROLE_PALETTE.length)];
};

const formatDateTime = (iso?: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/* ===================== Tab 1: Registered Users ===================== */
const RegisteredUsersTab = ({ isSuperAdmin }: { isSuperAdmin: boolean }) => {
  const [data, setData] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");

  // Edit user modal
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    username: string;
    companyName: string | undefined;
    enabled: boolean;
  }>({ name: "", username: "", companyName: undefined, enabled: true });
  const [companies, setCompanies] = useState<string[]>([]);

  // Edit roles modal — dual-list (Transfer) state
  const [rolesOpen, setRolesOpen] = useState(false);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [originalExistingRoles, setOriginalExistingRoles] = useState<string[]>(
    [],
  );
  // Transfer dataSource: union of all role names. targetKeys = user's current roles (right panel).
  const [allRoleNames, setAllRoleNames] = useState<string[]>([]);
  const [userRoleTargetKeys, setUserRoleTargetKeys] = useState<string[]>([]);
  const [transferSelectedKeys, setTransferSelectedKeys] = useState<string[]>(
    [],
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getUsers({
        pageNo,
        pageSize,
        searchValues: search,
      });
      const payload = res?.data ?? res;
      setData(payload?.users || []);
      setTotal(payload?.totalItems || 0);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, search]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getRegistrationForm();
        const payload = res?.data ?? res;
        setCompanies(payload?.companyNameList || []);
      } catch {
        /* silent */
      }
    })();
  }, []);

  const openEdit = async (user: User) => {
    try {
      setEditingId(user.id);
      setEditLoading(true);
      setEditOpen(true);
      const res = await getUserById(user.id);
      if (!isSuccessStatus(res)) {
        message.error(res.message);
        setEditOpen(false);
        return;
      }
      const u = res?.data?.user ?? res?.user ?? res?.data ?? user;
      setEditForm({
        name: u?.name || "",
        username: u?.username || "",
        companyName: u?.companyName || undefined,
        enabled: u?.enabled ?? true,
      });
    } catch (error) {
      message.error((error as any)?.message || "Failed to load user");
      setEditOpen(false);
    } finally {
      setEditLoading(false);
    }
  };

  const saveEdit = async () => {
    if (editingId == null) return;
    if (!editForm.name.trim()) {
      message.error("Name is required");
      return;
    }
    if (!editForm.companyName) {
      message.error("Company is required");
      return;
    }
    try {
      setEditSaving(true);
      const parts = editForm.name.trim().split(/\s+/);
      const firstName = parts[0];
      const lastName = parts.slice(1).join(" ");
      const res = await updateUser({
        id: editingId,
        username: editForm.username.trim(),
        email: editForm.username.trim(),
        firstName,
        lastName,
        name: editForm.name.trim(),
        companyName: editForm.companyName,
        enabled: editForm.enabled,
      });
      if (isSuccessStatus(res)) {
        message.success(res.message);
        setEditOpen(false);
        fetchData();
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error((error as any)?.message || "Failed to update user");
    } finally {
      setEditSaving(false);
    }
  };

  const openRoles = async (user: User) => {
    try {
      setActiveUser(user);
      setRolesLoading(true);
      setRolesOpen(true);
      setTransferSelectedKeys([]);
      const res = await getUserRoles(user.id);
      const payload = res?.data ?? res;
      const existing: string[] = payload?.existingRolesList || [];
      const nonExisting: string[] = payload?.nonExistingRolesList || [];
      const all = Array.from(new Set([...existing, ...nonExisting])).sort();
      setAllRoleNames(all);
      setOriginalExistingRoles(existing);
      setUserRoleTargetKeys(existing);
    } catch (error) {
      message.error((error as any)?.message || "Failed to load roles");
      setRolesOpen(false);
    } finally {
      setRolesLoading(false);
    }
  };

  const saveRoles = async () => {
    if (!activeUser) return;
    const toAdd = userRoleTargetKeys.filter(
      (n) => !originalExistingRoles.includes(n),
    );
    const toRemove = originalExistingRoles.filter(
      (n) => !userRoleTargetKeys.includes(n),
    );
    if (!toAdd.length && !toRemove.length) {
      message.info("No changes to save");
      setRolesOpen(false);
      return;
    }
    try {
      let allOk = true;
      let lastMessage = "";

      if (toAdd.length) {
        const addRes = await addRolesToUser(activeUser.id, toAdd.join(","));
        allOk = allOk && isSuccessStatus(addRes);
        lastMessage = addRes.message;
      }
      if (toRemove.length) {
        const removeRes = await removeRolesFromUser(
          activeUser.id,
          toRemove.join(","),
        );
        allOk = allOk && isSuccessStatus(removeRes);
        lastMessage = removeRes.message;
      }

      if (allOk) {
        message.success(lastMessage);
        setRolesOpen(false);
        fetchData();
      } else {
        message.error(lastMessage);
      }
    } catch (error) {
      message.error((error as any)?.message || "Failed to save roles");
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      header: "NAME",
      accessorKey: "name",
      cell: ({ row, getValue }) => {
        const name = (getValue() as string) || "—";
        const username = row.original.username || "";
        return (
          <div className="flex items-center gap-3">
            <Avatar name={name || username} />
            <div className="min-w-0">
              <div className="font-semibold text-gray-800 truncate">
                {name}
              </div>
              <div className="text-xs text-gray-500 truncate">{username}</div>
            </div>
          </div>
        );
      },
    },
    {
      header: "COMPANY",
      accessorKey: "companyName",
      cell: (info) => {
        const v = (info.getValue() as string) || "—";
        return (
          <span className="inline-flex items-center gap-1.5 text-gray-700">
            <BuildingOfficeIcon className="h-3.5 w-3.5 text-gray-400" />
            {v}
          </span>
        );
      },
    },
    {
      header: "ROLES",
      accessorKey: "roles",
      cell: ({ getValue }) => {
        const roles = (getValue() as UserRole[]) || [];
        if (!roles.length)
          return <span className="text-xs text-gray-400">—</span>;
        const shown = roles.slice(0, 2);
        const extra = roles.length - shown.length;
        return (
          <span className="inline-flex items-center gap-1 flex-wrap">
            {shown.map((r) => {
              const c = roleColor(r.name);
              return (
                <span
                  key={r.id}
                  className={`px-2 py-0.5 text-xs rounded-full font-medium ${c}`}
                >
                  {r.name}
                </span>
              );
            })}
            {extra > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600 font-medium">
                +{extra}
              </span>
            )}
          </span>
        );
      },
    },
    {
      header: "STATUS",
      accessorKey: "enabled",
      cell: (info) => {
        const v = info.getValue() as boolean;
        return v ? (
          <span className="px-2 py-0.5 text-xs rounded-full bg-green-50 text-green-700 font-medium">
            ● Active
          </span>
        ) : (
          <span className="px-2 py-0.5 text-xs rounded-full bg-red-50 text-red-700 font-medium">
            ● Inactive
          </span>
        );
      },
    },
    {
      header: "CREATED",
      accessorKey: "createdAt",
      cell: (info) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDateTime(info.getValue() as string)}
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable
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
        onSearch={(v) => {
          setPageNo(1);
          setSearch(v);
        }}
        searchValue={search}
        actions={(row) => (
          <div className="flex items-center gap-2">
  <EditActionButton onClick={() => openEdit(row)} />

  {isSuperAdmin && (
    <Button
      size="small"
      onClick={() => openRoles(row)}
    >
      🔐 Roles
    </Button>
  )}
</div>
        )}
      />

      {/* EDIT USER MODAL */}
      <Modal
        open={editOpen}
        onCancel={() => !editSaving && setEditOpen(false)}
        footer={null}
        title={null}
        width={560}
        centered
        destroyOnHidden
      >
        {/* Light pastel header */}
        <div
          className="mb-4 relative overflow-hidden rounded-md"
          style={{
            background:
              "linear-gradient(90deg, #e0e7ff 0%, #ede9fe 50%, #fce7f3 100%)",
            color: "#4338ca",
            padding: "18px 22px",
            border: "1px solid rgba(139,92,246,0.18)",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: -24,
              top: -24,
              height: 96,
              width: 96,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.55)",
              filter: "blur(28px)",
            }}
          />
          <div className="relative flex items-center gap-3">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: "rgba(255,255,255,0.75)",
                backdropFilter: "blur(4px)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
              }}
            >
              <UsersIcon style={{ width: 20, height: 20, color: "#6366f1" }} />
            </div>
            <div>
              <div
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  color: "#4338ca",
                }}
              >
                ✏️ Edit User
              </div>
              <div
                style={{
                  fontSize: 12,
                  marginTop: 2,
                  color: "#7c3aed",
                }}
              >
                Update the user&rsquo;s profile information
              </div>
            </div>
          </div>
        </div>

        {editLoading ? (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        ) : (
          <div className="flex flex-col gap-3 px-1">
            <FormField label="Name *">
              <Input
                value={editForm.name}
                placeholder="Full name"
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />
            </FormField>
            <FormField label="Username (Email)">
              <Input
                value={editForm.username}
                disabled
                placeholder="user@tonal.com"
              />
            </FormField>
            <FormField label="Company *">
              <Select
                value={editForm.companyName}
                onChange={(v) => setEditForm({ ...editForm, companyName: v })}
                placeholder="Select company"
                options={companies.map((c) => ({ label: c, value: c }))}
                className="w-full"
                showSearch
                allowClear
              />
            </FormField>
            <div>
              <Checkbox
                checked={editForm.enabled}
                onChange={(e) =>
                  setEditForm({ ...editForm, enabled: e.target.checked })
                }
              >
                Active
              </Checkbox>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-3 mt-5 px-1">
          <button
            onClick={saveEdit}
            disabled={editLoading || editSaving}
            className="flex-1 py-2.5 rounded-md font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background:
                "linear-gradient(90deg, #e0e7ff 0%, #ede9fe 100%)",
              color: "#4338ca",
              border: "1px solid rgba(99,102,241,0.30)",
              boxShadow: "0 1px 3px rgba(99,102,241,0.15)",
            }}
          >
            {editSaving ? "Saving..." : "💾 Save Changes"}
          </button>
          <button
            onClick={() => !editSaving && setEditOpen(false)}
            disabled={editSaving}
            className="flex-1 py-2.5 rounded-md font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* EDIT ROLES MODAL — dual-list (Transfer): existing on LEFT, available on RIGHT */}
      <Modal
        open={rolesOpen}
        onCancel={() => setRolesOpen(false)}
        footer={null}
        title={null}
        width={820}
        centered
        destroyOnHidden
      >
        {/* Header with subtle indigo accent */}
        <div
          className="mb-4 pb-3 relative"
          style={{ borderBottom: "1px solid #e5e7eb" }}
        >
          {/* indigo underline accent */}
          <span
            className="absolute -bottom-px left-0 h-[2px] rounded-full"
            style={{
              width: 56,
              background:
                "linear-gradient(90deg,#6366f1 0%,#8b5cf6 100%)",
            }}
          />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background:
                    "linear-gradient(135deg,#eef2ff 0%,#f5f3ff 100%)",
                  border: "1px solid #e0e7ff",
                }}
              >
                <KeyIcon style={{ width: 18, height: 18, color: "#6366f1" }} />
              </div>
              <div className="min-w-0">
                <div className="text-base font-semibold text-gray-900 leading-tight">
                  Edit User Roles
                </div>
                <div className="text-xs text-gray-500 mt-0.5 truncate">
                  {activeUser?.name || activeUser?.username || ""}
                  {activeUser?.username && activeUser?.name
                    ? ` · ${activeUser.username}`
                    : ""}
                </div>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md"
                style={{
                  background: "#eef2ff",
                  color: "#4338ca",
                  border: "1px solid #c7d2fe",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                {userRoleTargetKeys.length} assigned
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md"
                style={{
                  background: "#f0fdfa",
                  color: "#0f766e",
                  border: "1px solid #99f6e4",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                {allRoleNames.length - userRoleTargetKeys.length} available
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500 mb-3 px-1">
          Select roles on either side and use the arrow buttons to add or
          remove them. Click <span className="font-medium text-gray-700">Save Roles</span> to apply changes.
        </p>

        {rolesLoading ? (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        ) : (
          <div className="px-1">
            <Transfer
              dataSource={allRoleNames.map((name) => ({
                key: name,
                title: name,
              }))}
              titles={[
                <span
                  key="t1"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                  Current ({userRoleTargetKeys.length})
                </span>,
                <span
                  key="t2"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                  Available ({allRoleNames.length - userRoleTargetKeys.length})
                </span>,
              ]}
              targetKeys={allRoleNames.filter(
                (n) => !userRoleTargetKeys.includes(n),
              )}
              selectedKeys={transferSelectedKeys}
              onChange={(nextRightKeys, direction: TransferDirection) => {
                const nextAvailable = nextRightKeys.map(String);
                const nextCurrent = allRoleNames.filter(
                  (n) => !nextAvailable.includes(n),
                );
                setUserRoleTargetKeys(nextCurrent);
                setTransferSelectedKeys([]);
                void direction;
              }}
              onSelectChange={(leftKeys, rightKeys) => {
                setTransferSelectedKeys([
                  ...leftKeys.map(String),
                  ...rightKeys.map(String),
                ]);
              }}
              render={(item) => {
                const assigned = userRoleTargetKeys.includes(item.key as string);
                return (
                  <span
                    className="text-sm font-medium"
                    style={{ color: assigned ? "#4338ca" : "#0f766e" }}
                  >
                    {item.title}
                  </span>
                );
              }}
              listStyle={{ width: 340, height: 400 }}
              operations={["Remove", "Add"]}
            />
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-3 mt-5 px-1 justify-end">
          <button
            onClick={() => setRolesOpen(false)}
            className="px-5 py-2 rounded-md font-medium text-sm border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={saveRoles}
            disabled={rolesLoading}
            className="px-5 py-2 rounded-md font-semibold text-sm text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background:
                "linear-gradient(90deg,#6366f1 0%,#8b5cf6 100%)",
              boxShadow: "0 4px 12px -2px rgba(99,102,241,0.45)",
            }}
          >
            Save Roles
          </button>
        </div>
      </Modal>
    </>
  );
};

/* ===================== Tab 2: User Registration ===================== */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isTonalEmail = (email: string) =>
  email.trim().toLowerCase().includes("tonal.com");

const UserRegistrationTab = () => {
  const [companies, setCompanies] = useState<string[]>([]);
  const [form, setForm] = useState<any>({
    companyName: undefined,
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await getRegistrationForm();
        const payload = res?.data ?? res;
        setCompanies(payload?.companyNameList || []);
      } catch {
        /* silent */
      }
    })();
  }, []);

  const tonal = isTonalEmail(form.email);
  const emailValid = EMAIL_RE.test(form.email.trim());

  const handleSave = async () => {
    if (!form.companyName) {
      message.error("Company Name is required");
      return;
    }
    if (!form.name.trim()) {
      message.error("Name is required");
      return;
    }
    if (!form.email.trim()) {
      message.error("Email is required");
      return;
    }
    if (!emailValid) {
      message.error("Please enter a valid email address");
      return;
    }
    // Password required only for non-tonal accounts
    if (!tonal) {
      if (!form.password) {
        message.error("Password is required");
        return;
      }
      if (form.password !== form.confirmPassword) {
        message.error("Passwords do not match");
        return;
      }
    }
    try {
      setSaving(true);
      // Split full name into first/last for the adduser payload
      const parts = form.name.trim().split(/\s+/);
      const firstName = parts[0];
      const lastName = parts.slice(1).join(" ");

      const payload: Record<string, any> = {
        username: form.email.trim(),
        email: form.email.trim(),
        firstName,
        lastName,
        name: form.name.trim(),
        companyName: form.companyName,
        enabled: form.active,
      };
      if (!tonal) payload.password = form.password;

      const res = await createUser(payload);
      if (isSuccessStatus(res)) {
        message.success(res.message);
        setForm({
          companyName: undefined,
          name: "",
          email: "",
          password: "",
          confirmPassword: "",
          active: true,
        });
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error((error as any)?.message || "Failed to register user");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 max-w-[640px]">
      <h3 className="section-title border-b pb-2 mb-4">👤 User Registration</h3>
      <div className="flex flex-col gap-3">
        <FormField label="Company Name *">
          <Select
            value={form.companyName}
            onChange={(v) => setForm({ ...form, companyName: v })}
            placeholder="Select company"
            options={companies.map((c) => ({ label: c, value: c }))}
            className="w-full"
            showSearch
            allowClear
          />
        </FormField>
        <FormField label="Name *">
          <Input
            value={form.name}
            placeholder="Full name"
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </FormField>
        <FormField label="Username (Email) *">
          <Input
            type="email"
            value={form.email}
            placeholder="user@tonal.com"
            status={
              form.email && !emailValid ? ("error" as const) : undefined
            }
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          {form.email && !emailValid && (
            <div className="text-xs text-red-500 mt-1">
              Please enter a valid email address
            </div>
          )}
          {form.email && emailValid && tonal && (
            <div className="text-xs text-blue-600 mt-1">
              Tonal account detected — password is not required.
            </div>
          )}
        </FormField>

        {!tonal && (
          <>
            <FormField label="Password *">
              <Input.Password
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </FormField>
            <FormField label="Confirm Password *">
              <Input.Password
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
              />
            </FormField>
          </>
        )}

        <div>
          <Checkbox
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          >
            Active
          </Checkbox>
        </div>
      </div>
      <div className="mt-4">
        <Button type="primary" loading={saving} onClick={handleSave}>
          💾 Save
        </Button>
      </div>
    </div>
  );
};

const FormField = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className="block mb-1">{label}</label>
    {children}
  </div>
);

/* ===================== Tab 3: Create Role ===================== */
const CreateRoleTab = () => {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      message.error("Role name is required");
      return;
    }
    if (trimmed !== name) {
      message.info("Leading/trailing spaces stripped automatically");
    }
    try {
      setSaving(true);
      const res = await saveRole({ name: trimmed });

      if (isSuccessStatus(res)) {
        message.success(res.message);
        setName("");
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error((error as any)?.message || "Failed to create role");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 max-w-[500px]">
      <h3 className="section-title border-b pb-2 mb-4">🔐 Create Role</h3>
      <div className="bg-blue-50 border border-blue-200 text-blue-800 text-xs px-3 py-2 rounded mb-4">
        ℹ️ Do not include any spaces before or after the role name.
      </div>
      <label className="block mb-1">Role Name *</label>
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Warehouse Manager"
        className="mb-3"
      />
      <Button type="primary" loading={saving} onClick={submit}>
        💾 Save
      </Button>
    </div>
  );
};

/* ===================== Tab 4: Existing Roles ===================== */
type Role = {
  id: number;
  name: string;
  createdAt?: string;
  modifiedAt?: string;
};

const ExistingRolesTab = ({ isSuperAdmin }: { isSuperAdmin: boolean }) => {
  const [data, setData] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getRoles({ pageNo, pageSize });
      const list = res?.data?.content || res?.data?.data || res?.data || [];
      const totalCount =
        res?.data?.totalElements || res?.data?.total || list.length;
      setData(list);
      setTotal(totalCount);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize]);

  const submit = async () => {
    if (!editing) return;
    try {
      setEditSaving(true);
      const res = await saveRole({
        id: editing.id,
        name: editing.name,
      });
      if (isSuccessStatus(res)) {
        message.success(res.message);
        setEditOpen(false);
        fetchData();
      } else {
        message.error(res.message);
      }
    } catch (error) {
      message.error((error as any)?.message || "Failed to update role");
    } finally {
      setEditSaving(false);
    }
  };

  const columns: ColumnDef<Role>[] = [
    {
      header: "NAME",
      accessorKey: "name",
      cell: (info) => <strong>{info.getValue() as string}</strong>,
    },
    {
      header: "CREATED AT",
      accessorKey: "createdAt",
      cell: (info) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDateTime(info.getValue() as string)}
        </span>
      ),
    },
    {
      header: "MODIFIED AT",
      accessorKey: "modifiedAt",
      cell: (info) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDateTime(info.getValue() as string)}
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable
        data={data}
        columns={columns}
        loading={loading}
        pagination
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
       actions={(row) =>
  isSuperAdmin ? (
    <EditActionButton
      onClick={() => {
        setEditing(row);
        setEditOpen(true);
      }}
    />
  ) : null
}
      />

      <Modal
        open={editOpen}
        onCancel={() => !editSaving && setEditOpen(false)}
        onOk={submit}
        confirmLoading={editSaving}
        title="Edit Role"
      >
        {editing ? (
          <>
            <label className="block mb-1">Role Name</label>
            <Input
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="mb-3"
            />
          </>
        ) : (
          <Spin />
        )}
      </Modal>
    </>
  );
};

export default UserManagementDetails;
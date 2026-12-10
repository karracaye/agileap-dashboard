"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import ActionButton from "@/components/ActionButton";
import {
  INITIAL_TEMPLATES,
  TEMPLATE_MODULES,
  TemplateFileType,
  TemplateHeaderConfig,
  loadTemplates,
  saveTemplates,
} from "@/lib/templateHeaderData";
import styles from "./page.module.css";

const ALL_COLUMNS = [
  { key: "no", label: "No.", locked: true },
  { key: "name", label: "Name", locked: true },
  { key: "module", label: "Module", locked: false },
  { key: "type", label: "Type", locked: false },
  { key: "email", label: "Email", locked: false },
  { key: "status", label: "Status", locked: false },
  { key: "fields", label: "Fields", locked: false },
  { key: "sftp", label: "SFTP Input Path", locked: false },
  { key: "updated", label: "Last Updated", locked: false },
] as const;

type ColKey = (typeof ALL_COLUMNS)[number]["key"];

const DEFAULT_VISIBLE: ColKey[] = ["no", "name", "module", "type", "email"];

type SortKey = "no" | "name" | "module" | "type" | "email";

function ColumnPicker({
  visible,
  onChange,
  onClose,
}: {
  visible: ColKey[];
  onChange: (cols: ColKey[]) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const toggle = (key: ColKey, locked: boolean) => {
    if (locked) return;
    onChange(
      visible.includes(key) ? visible.filter((k) => k !== key) : [...visible, key]
    );
  };

  return (
    <div className={styles.pickerCard} ref={ref}>
      <div className={styles.pickerHeader}>
        <div>
          <div className={styles.pickerTitle}>Customize Columns</div>
          <div className={styles.pickerSub}>
            {visible.length} of {ALL_COLUMNS.length} visible
          </div>
        </div>
        <button
          type="button"
          className={styles.pickerReset}
          onClick={() => onChange([...DEFAULT_VISIBLE])}
        >
          Reset
        </button>
      </div>
      <div className={styles.pickerList}>
        {ALL_COLUMNS.map((col) => {
          const isOn = visible.includes(col.key);
          return (
            <label
              key={col.key}
              className={`${styles.pickerRow} ${col.locked ? styles.pickerRowLocked : ""}`}
            >
              <input
                type="checkbox"
                checked={isOn}
                disabled={col.locked}
                onChange={() => toggle(col.key, col.locked)}
                className={styles.pickerCb}
              />
              <span
                className={`${styles.pickerCheckBox} ${
                  isOn ? styles.pickerCheckBoxOn : ""
                }`}
              >
                {isOn && <Icon icon="lucide:check" width={10} style={{ color: "#fff" }} />}
              </span>
              <span>{col.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default function TemplateHeaderListPage() {
  const [templates, setTemplates] = useState<TemplateHeaderConfig[]>(INITIAL_TEMPLATES);
  const [typeFilter, setTypeFilter] = useState<"all" | TemplateFileType>("all");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [visibleCols, setVisibleCols] = useState<ColKey[]>([...DEFAULT_VISIBLE]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("no");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const closePicker = useCallback(() => setPickerOpen(false), []);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const indexedTemplates = useMemo(
    () => templates.map((t, idx) => ({ ...t, rowNo: t.no ?? idx + 1 })),
    [templates]
  );

  const filtered = useMemo(() => {
    const list = indexedTemplates.filter((t) => {
      if (typeFilter !== "all" && t.templateType !== typeFilter) return false;
      if (moduleFilter !== "all" && t.module !== moduleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          t.templateName.toLowerCase().includes(q) ||
          t.module.toLowerCase().includes(q) ||
          t.templateType.toLowerCase().includes(q) ||
          t.notificationEmail.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const mult = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "no") return (a.rowNo - b.rowNo) * mult;
      if (sortKey === "name") return a.templateName.localeCompare(b.templateName) * mult;
      if (sortKey === "module") return a.module.localeCompare(b.module) * mult;
      if (sortKey === "type") return a.templateType.localeCompare(b.templateType) * mult;
      return a.notificationEmail.localeCompare(b.notificationEmail) * mult;
    });
  }, [indexedTemplates, typeFilter, moduleFilter, search, sortKey, sortDir]);

  const excelCount = templates.filter((t) => t.templateType === "excel").length;
  const jsonCount = templates.filter((t) => t.templateType === "json").length;
  const csvCount = templates.filter((t) => t.templateType === "csv").length;
  const xmlCount = templates.filter((t) => t.templateType === "xml").length;

  const handleToggleActive = (id: string) => {
    const next = templates.map((t) => (t.id === id ? { ...t, active: !t.active } : t));
    setTemplates(next);
    saveTemplates(next);
  };

  const handleDuplicate = (tpl: TemplateHeaderConfig) => {
    const today = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const maxNo = templates.reduce((m, t, i) => Math.max(m, t.no ?? i + 1), 0);
    const copy: TemplateHeaderConfig = {
      ...tpl,
      id: `tpl-${Date.now()}`,
      no: maxNo + 1,
      templateName: `${tpl.templateName} (Copy)`,
      isDefault: false,
      lastUpdated: today,
      updatedBy: "Joshua Lee",
    };
    const next = [...templates, copy];
    setTemplates(next);
    saveTemplates(next);
    setExpandedId(copy.id);
  };

  const handleDelete = (tpl: TemplateHeaderConfig) => {
    if (!confirm(`Are you sure you want to delete "${tpl.templateName}"?`)) return;
    const next = templates.filter((t) => t.id !== tpl.id);
    setTemplates(next);
    saveTemplates(next);
    if (expandedId === tpl.id) setExpandedId(null);
  };

  const renderTypeBadge = (type: TemplateFileType) => {
    if (type === "excel") {
      return (
        <span className={styles.typeBadgeExcel}>
          <Icon icon="lucide:file-spreadsheet" width={13} />
          excel
        </span>
      );
    }
    if (type === "json") {
      return (
        <span className={styles.typeBadgeJson}>
          <Icon icon="lucide:braces" width={13} />
          json
        </span>
      );
    }
    return (
      <span className={styles.typeBadgeOther}>
        <Icon icon={type === "csv" ? "lucide:file-text" : "lucide:file-code-2"} width={13} />
        {type}
      </span>
    );
  };

  const renderSortIcon = (key: SortKey) => {
    const isActive = sortKey === key;
    return (
      <span className={`${styles.sortArrow} ${isActive ? styles.sortArrowActive : ""}`}>
        {isActive && sortDir === "desc" ? "↑" : "↓"}
      </span>
    );
  };

  const totalColSpan = visibleCols.length + 2;

  return (
    <div className={styles.appShell}>
      <Sidebar />
      <div className={styles.mainArea}>
        <Header />
        <main className={styles.content}>
          {/* Breadcrumbs */}
          <div className={styles.breadcrumbNav}>
            <Icon icon="lucide:home" width={14} />
            <Link href="/configuration" className={styles.breadcrumbLink}>
              Configuration
            </Link>
            <Icon icon="lucide:chevron-right" width={12} />
            <span className={styles.breadcrumbCurrent}>Template Header Configuration</span>
          </div>

          {/* Page Header */}
          <div className={styles.pageHeader}>
            <div className={styles.headerLeft}>
              <h1 className={styles.pageTitle}>Template Header Configuration</h1>
              <p className={styles.pageSub}>
                Configure and manage import template headers, file formats, SFTP paths, and notification emails.
              </p>
            </div>

            <div className={styles.headerActions}>
              <Link href="/configuration/template-header/new" className={styles.btnCreate}>
                <Icon icon="lucide:plus-circle" width={17} />
                Create New Template
              </Link>
            </div>
          </div>

          {/* Main Table Card */}
          <div className={styles.tableCard}>
            {/* Integrated Filter + Columns + Search Bar */}
            <div className={styles.cardToolbar}>
              <div className={styles.toolbarLeft}>
                <button
                  type="button"
                  className={`${styles.pillBtn} ${typeFilter === "all" ? styles.pillBtnActive : ""}`}
                  onClick={() => setTypeFilter("all")}
                >
                  All ({templates.length})
                </button>
                <button
                  type="button"
                  className={`${styles.pillBtn} ${typeFilter === "excel" ? styles.pillBtnActive : ""}`}
                  onClick={() => setTypeFilter("excel")}
                >
                  Excel ({excelCount})
                </button>
                <button
                  type="button"
                  className={`${styles.pillBtn} ${typeFilter === "json" ? styles.pillBtnActive : ""}`}
                  onClick={() => setTypeFilter("json")}
                >
                  JSON ({jsonCount})
                </button>
                {csvCount > 0 && (
                  <button
                    type="button"
                    className={`${styles.pillBtn} ${typeFilter === "csv" ? styles.pillBtnActive : ""}`}
                    onClick={() => setTypeFilter("csv")}
                  >
                    CSV ({csvCount})
                  </button>
                )}
                {xmlCount > 0 && (
                  <button
                    type="button"
                    className={`${styles.pillBtn} ${typeFilter === "xml" ? styles.pillBtnActive : ""}`}
                    onClick={() => setTypeFilter("xml")}
                  >
                    XML ({xmlCount})
                  </button>
                )}
              </div>

              <div className={styles.toolbarRight}>
                <select
                  className={styles.selectFilter}
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  aria-label="Filter by module"
                >
                  <option value="all">All Modules</option>
                  {TEMPLATE_MODULES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <div className={styles.pickerWrap}>
                  <button
                    type="button"
                    className={`${styles.colBtn} ${pickerOpen ? styles.colBtnActive : ""}`}
                    onClick={() => setPickerOpen((o) => !o)}
                  >
                    <Icon icon="lucide:columns-2" width={14} />
                    Columns
                    <span className={styles.colBadge}>{visibleCols.length}</span>
                    <Icon icon="lucide:chevron-down" width={12} />
                  </button>

                  {pickerOpen && (
                    <ColumnPicker
                      visible={visibleCols}
                      onChange={setVisibleCols}
                      onClose={closePicker}
                    />
                  )}
                </div>

                <div className={styles.searchBox}>
                  <input
                    type="text"
                    className={styles.searchInput}
                    placeholder="Search by keywords"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <Icon icon="lucide:search" width={15} style={{ color: "#94a3b8" }} />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: 108 }}>Action</th>
                    {visibleCols.includes("no") && (
                      <th
                        className={styles.thSortable}
                        style={{ width: 80 }}
                        onClick={() => handleSort("no")}
                      >
                        <span className={styles.thInner}>
                          No. {renderSortIcon("no")}
                        </span>
                      </th>
                    )}
                    {visibleCols.includes("name") && (
                      <th className={styles.thSortable} onClick={() => handleSort("name")}>
                        <span className={styles.thInner}>
                          Name {renderSortIcon("name")}
                        </span>
                      </th>
                    )}
                    {visibleCols.includes("module") && (
                      <th className={styles.thSortable} onClick={() => handleSort("module")}>
                        <span className={styles.thInner}>
                          Module {renderSortIcon("module")}
                        </span>
                      </th>
                    )}
                    {visibleCols.includes("type") && (
                      <th className={styles.thSortable} onClick={() => handleSort("type")}>
                        <span className={styles.thInner}>
                          Type {renderSortIcon("type")}
                        </span>
                      </th>
                    )}
                    {visibleCols.includes("email") && (
                      <th className={styles.thSortable} onClick={() => handleSort("email")}>
                        <span className={styles.thInner}>
                          Email {renderSortIcon("email")}
                        </span>
                      </th>
                    )}
                    {visibleCols.includes("status") && <th>Status</th>}
                    {visibleCols.includes("fields") && <th>Fields</th>}
                    {visibleCols.includes("sftp") && <th>SFTP Input Path</th>}
                    {visibleCols.includes("updated") && <th>Last Updated</th>}
                    <th style={{ width: 38 }} />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((tpl) => {
                    const isExp = expandedId === tpl.id;
                    return (
                      <React.Fragment key={tpl.id}>
                        <tr
                          className={`${styles.row} ${isExp ? styles.rowExpanded : ""}`}
                          onClick={() => setExpandedId(isExp ? null : tpl.id)}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <div className={styles.actionGroup}>
                              <ActionButton
                                type="edit"
                                href={`/configuration/template-header/new?edit=${tpl.id}`}
                                tooltip="Edit Template"
                                size={30}
                              />
                              <ActionButton
                                type="delete"
                                onClick={() => handleDelete(tpl)}
                                tooltip="Delete Template"
                                size={30}
                              />
                            </div>
                          </td>

                          {visibleCols.includes("no") && (
                            <td className={styles.noCell}>{tpl.rowNo}</td>
                          )}

                          {visibleCols.includes("name") && (
                            <td>
                              <div className={styles.nameCell}>
                                <Link
                                  href={`/configuration/template-header/new?edit=${tpl.id}`}
                                  className={styles.nameLink}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {tpl.templateName}
                                </Link>
                                {tpl.isDefault && (
                                  <span className={styles.defaultBadge}>Default</span>
                                )}
                              </div>
                            </td>
                          )}

                          {visibleCols.includes("module") && (
                            <td>
                              <span className={styles.moduleBadge}>{tpl.module}</span>
                            </td>
                          )}

                          {visibleCols.includes("type") && (
                            <td>{renderTypeBadge(tpl.templateType)}</td>
                          )}

                          {visibleCols.includes("email") && (
                            <td className={styles.emailCell}>{tpl.notificationEmail}</td>
                          )}

                          {visibleCols.includes("status") && (
                            <td onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className={tpl.active ? styles.statusActive : styles.statusInactive}
                                onClick={() => handleToggleActive(tpl.id)}
                              >
                                <span className={styles.statusDot} />
                                {tpl.active ? "Active" : "Inactive"}
                              </button>
                            </td>
                          )}

                          {visibleCols.includes("fields") && (
                            <td>{tpl.fields.length} cols</td>
                          )}

                          {visibleCols.includes("sftp") && (
                            <td className={styles.monoText}>{tpl.sftpInputPath}</td>
                          )}

                          {visibleCols.includes("updated") && <td>{tpl.lastUpdated}</td>}

                          <td>
                            <Icon
                              icon="lucide:chevron-down"
                              width={15}
                              style={{
                                color: "#94a3b8",
                                transform: isExp ? "rotate(180deg)" : "none",
                                transition: "transform 0.2s",
                              }}
                            />
                          </td>
                        </tr>

                        {isExp && (
                          <tr className={styles.expandRow}>
                            <td colSpan={totalColSpan}>
                              <div className={styles.expandPanel}>
                                <div className={styles.expandMetaGrid}>
                                  <div className={styles.metaChip}>
                                    <span className={styles.metaLabel}>SFTP Input → Output</span>
                                    <span className={`${styles.metaValue} ${styles.monoText}`}>
                                      {tpl.sftpInputPath} → {tpl.sftpOutputPath}
                                    </span>
                                  </div>
                                  <div className={styles.metaChip}>
                                    <span className={styles.metaLabel}>Description</span>
                                    <span className={styles.metaValue}>{tpl.description}</span>
                                  </div>
                                  <div className={styles.metaChip}>
                                    <span className={styles.metaLabel}>Status &amp; Last Updated</span>
                                    <span className={styles.metaValue}>
                                      {tpl.active ? "Active" : "Inactive"} · {tpl.updatedBy} ({tpl.lastUpdated})
                                    </span>
                                  </div>
                                </div>

                                <div>
                                  <div className={styles.metaLabel} style={{ marginBottom: 6 }}>
                                    Configured Header Fields ({tpl.fields.length})
                                  </div>
                                  <div className={styles.fieldChipsRow}>
                                    {tpl.fields.slice(0, 10).map((f) => (
                                      <span
                                        key={f.id}
                                        className={`${styles.fieldTag} ${
                                          f.mandatory ? styles.fieldTagReq : ""
                                        }`}
                                      >
                                        {f.columnName}
                                        {f.mandatory ? " *" : ""}
                                      </span>
                                    ))}
                                    {tpl.fields.length > 10 && (
                                      <span className={styles.fieldTag}>
                                        +{tpl.fields.length - 10} more
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className={styles.expandFooter}>
                                  <div className={styles.rulePillsRow}>
                                    {tpl.useTransNoAsDocNo && (
                                      <span className={styles.ruleChipOn}>
                                        <Icon icon="lucide:check" width={12} />
                                        Use Trans. No. as Document No.
                                      </span>
                                    )}
                                    {tpl.updateTransactionByTransNo && (
                                      <span className={styles.ruleChipOn}>
                                        <Icon icon="lucide:check" width={12} />
                                        Update Transaction by Trans. No.
                                      </span>
                                    )}
                                    {tpl.ignoreColumnsNotInTemplate && (
                                      <span className={styles.ruleChipOn}>
                                        <Icon icon="lucide:check" width={12} />
                                        Ignore columns not in template
                                      </span>
                                    )}
                                  </div>

                                  <div className={styles.expandActions}>
                                    <button
                                      type="button"
                                      className={styles.btnSecondary}
                                      onClick={() => handleDuplicate(tpl)}
                                    >
                                      <Icon icon="lucide:copy" width={14} />
                                      Duplicate
                                    </button>
                                    <Link
                                      href={`/configuration/template-header/new?edit=${tpl.id}`}
                                      className={styles.btnSecondary}
                                    >
                                      <Icon icon="lucide:square-pen" width={14} />
                                      Edit Template &amp; Fields
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filtered.length === 0 && (
              <div className={styles.emptyState}>
                <Icon icon="lucide:file-x-2" width={28} style={{ color: "#94a3b8" }} />
                <div>No templates match your search or filter criteria.</div>
                <Link href="/configuration/template-header/new" className={styles.btnCreate}>
                  <Icon icon="lucide:plus-circle" width={15} />
                  Create New Template
                </Link>
              </div>
            )}

            {/* Footer */}
            <div className={styles.tableFooter}>
              <div>
                Showing {filtered.length > 0 ? `1-${filtered.length}` : "0"} of {templates.length} templates
              </div>
              <div className={styles.pagination}>
                <button type="button" className={styles.pageBtn} title="Previous page">
                  ‹
                </button>
                <button type="button" className={`${styles.pageBtn} ${styles.pageBtnActive}`}>
                  1
                </button>
                <button type="button" className={styles.pageBtn} title="Next page">
                  ›
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

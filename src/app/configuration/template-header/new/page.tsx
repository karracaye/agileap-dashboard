"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@iconify/react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import {
  TEMPLATE_MODULES,
  TEMPLATE_TYPES,
  TemplateFieldRow,
  TemplateFileType,
  TemplateHeaderConfig,
  TemplateModule,
  getDefaultFieldsForModule,
  getModuleDocLabel,
  loadTemplates,
  saveTemplates,
} from "@/lib/templateHeaderData";
import styles from "./page.module.css";

interface ValidationErrors {
  module?: string;
  templateName?: string;
  description?: string;
  notificationEmail?: string;
  sftpInputPath?: string;
  sftpOutputPath?: string;
}

function isValidEmail(val: string): boolean {
  const emails = val
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  if (emails.length === 0) return false;
  return emails.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

function AddTemplatePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [isEditing, setIsEditing] = useState(false);

  // Upper Part: Template Information state
  const [moduleVal, setModuleVal] = useState<TemplateModule>("Purchase Requisition");
  const [templateName, setTemplateName] = useState("");
  const [description, setDescription] = useState("");
  const [templateType, setTemplateType] = useState<TemplateFileType>("excel");
  const [notificationEmail, setNotificationEmail] = useState("");
  const [sftpInputPath, setSftpInputPath] = useState("");
  const [sftpOutputPath, setSftpOutputPath] = useState("");

  // 5 switches from original Template Information
  const [active, setActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [useTransNoAsDocNo, setUseTransNoAsDocNo] = useState(false);
  const [updateTransactionByTransNo, setUpdateTransactionByTransNo] = useState(false);
  const [ignoreColumnsNotInTemplate, setIgnoreColumnsNotInTemplate] = useState(false);

  // Lower Part: Fields state (faithful to previous UI)
  const [fields, setFields] = useState<TemplateFieldRow[]>(() =>
    getDefaultFieldsForModule("Purchase Requisition")
  );
  const [fieldFilter, setFieldFilter] = useState<"all" | "from_file" | "not_in_file">("all");

  // Collapsible card states
  const [infoOpen, setInfoOpen] = useState(true);
  const [fieldsOpen, setFieldsOpen] = useState(true);

  // Validation, Test modal, Toast
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touchedSubmit, setTouchedSubmit] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [toast, setToast] = useState<{
    type: "error" | "success";
    title: string;
    message: string;
  } | null>(null);

  // Load template when editing
  useEffect(() => {
    if (!editId) return;
    const all = loadTemplates();
    const found = all.find((t) => t.id === editId);
    if (found) {
      setIsEditing(true);
      setModuleVal(found.module);
      setTemplateName(found.templateName);
      setDescription(found.description);
      setTemplateType(found.templateType);
      setNotificationEmail(found.notificationEmail);
      setSftpInputPath(found.sftpInputPath);
      setSftpOutputPath(found.sftpOutputPath);
      setActive(found.active);
      setIsDefault(found.isDefault);
      setUseTransNoAsDocNo(found.useTransNoAsDocNo);
      setUpdateTransactionByTransNo(found.updateTransactionByTransNo);
      setIgnoreColumnsNotInTemplate(found.ignoreColumnsNotInTemplate);
      setFields(found.fields.length > 0 ? found.fields : getDefaultFieldsForModule(found.module));
    }
  }, [editId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    const docNoLabel = getModuleDocLabel(moduleVal);

  return () => clearTimeout(timer);
  }, [toast]);

  const validateAll = (): ValidationErrors => {
    const next: ValidationErrors = {};
    if (!moduleVal) next.module = "Select a module.";
    if (!templateName.trim()) next.templateName = "Template name is required.";
    if (!description.trim()) next.description = "Description is required.";
    if (!notificationEmail.trim()) {
      next.notificationEmail = "Email for notification is required.";
    } else if (!isValidEmail(notificationEmail)) {
      next.notificationEmail = "Enter a valid email address.";
    }
    if (!sftpInputPath.trim()) {
      next.sftpInputPath = "SFTP Input Path is required.";
    } else if (!sftpInputPath.trim().startsWith("/")) {
      next.sftpInputPath = "Must start with / (e.g. /sftp/inbound/pr).";
    }
    if (!sftpOutputPath.trim()) {
      next.sftpOutputPath = "SFTP Output Path is required.";
    } else if (!sftpOutputPath.trim().startsWith("/")) {
      next.sftpOutputPath = "Must start with / (e.g. /sftp/processed/pr).";
    } else if (
      sftpInputPath.trim() &&
      sftpInputPath.trim().toLowerCase() === sftpOutputPath.trim().toLowerCase()
    ) {
      next.sftpOutputPath = "Must be different from SFTP Input Path.";
    }
    return next;
  };

  useEffect(() => {
    if (touchedSubmit) {
      setErrors(validateAll());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    touchedSubmit,
    moduleVal,
    templateName,
    description,
    notificationEmail,
    sftpInputPath,
    sftpOutputPath,
  ]);

  const handleModuleChange = (nextMod: TemplateModule) => {
    setModuleVal(nextMod);
    if (!isEditing) {
      setFields(getDefaultFieldsForModule(nextMod));
    }
  };

  const handleFieldChange = (id: string, patch: Partial<TemplateFieldRow>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const fromSupplierCount = fields.filter((f) => f.useSourceFieldLabel).length;
  const notInSupplierCount = fields.length - fromSupplierCount;

  const visibleFields = useMemo(() => {
    if (fieldFilter === "from_file") return fields.filter((f) => f.useSourceFieldLabel);
    if (fieldFilter === "not_in_file") return fields.filter((f) => !f.useSourceFieldLabel);
    return fields;
  }, [fields, fieldFilter]);

  const groupedVisibleFields = useMemo(() => {
    const map = new Map<string, TemplateFieldRow[]>();
    for (const row of visibleFields) {
      const existing = map.get(row.group);
      if (existing) existing.push(row);
      else map.set(row.group, [row]);
    }
    return Array.from(map.entries());
  }, [visibleFields]);

  const handleSave = () => {
    setTouchedSubmit(true);
    const nextErrors = validateAll();
    setErrors(nextErrors);

    const errCount = Object.keys(nextErrors).length;
    if (errCount > 0) {
      setInfoOpen(true);
      setToast({
        type: "error",
        title: `Please fill up all required fields (${errCount} missing)`,
        message: "Review the highlighted fields in Template Information before saving.",
      });
      return;
    }

    const today = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const existing = loadTemplates();
    const existingRecord = existing.find((item) => item.id === editId);
    const maxNo = existing.reduce((m, item, i) => Math.max(m, item.no ?? i + 1), 0);
    const recordId = isEditing && editId ? editId : `tpl-${Date.now()}`;

    const nextRecord: TemplateHeaderConfig = {
      id: recordId,
      no: existingRecord?.no ?? maxNo + 1,
      module: moduleVal,
      templateName: templateName.trim(),
      description: description.trim(),
      templateType,
      notificationEmail: notificationEmail.trim(),
      sftpInputPath: sftpInputPath.trim(),
      sftpOutputPath: sftpOutputPath.trim(),
      active,
      isDefault,
      useTransNoAsDocNo,
      updateTransactionByTransNo,
      ignoreColumnsNotInTemplate,
      fields,
      lastUpdated: today,
      updatedBy: "Joshua Lee",
    };

    const updated = existing.map((item) => {
      if (item.id === recordId) return nextRecord;
      if (isDefault && item.module === moduleVal) return { ...item, isDefault: false };
      return item;
    });

    const finalList = existing.some((item) => item.id === recordId)
      ? updated
      : [...updated, nextRecord];

    saveTemplates(finalList);

    setToast({
      type: "success",
      title: isEditing ? "Template Updated" : "Template Saved",
      message: `"${nextRecord.templateName}" saved for ${nextRecord.module}. Returning to list…`,
    });

    setTimeout(() => {
      router.push("/configuration/template-header");
    }, 850);
  };

  const docNoLabel = getModuleDocLabel(moduleVal);

  return (
    <div className={styles.appShell}>
      <Sidebar />
      <div className={styles.mainArea}>
        <Header />
        <main className={styles.content}>
          {/* Breadcrumb */}
          <div className={styles.breadcrumbRow}>
            <Icon icon="lucide:home" width={14} height={14} className={styles.breadcrumbIcon} />
            <Link href="/configuration" className={styles.breadcrumbLink}>
              Configuration
            </Link>
            <Icon icon="lucide:chevron-right" width={12} height={12} />
            <Link href="/configuration/template-header" className={styles.breadcrumbLink}>
              Template Header Configuration
            </Link>
            <Icon icon="lucide:chevron-right" width={12} height={12} />
            <span className={styles.breadcrumbCurrent}>
              {isEditing ? "Edit" : "New"}
            </span>
          </div>

          {/* Top Action Bar */}
          <div className={styles.pageHeaderBar}>
            <div className={styles.headerLeft}>
              <div className={styles.titleRow}>
                <h1 className={styles.pageTitle}>
                  {isEditing ? "Edit Template" : "Add Template"}
                </h1>
                {isDefault && (
                  <span className={styles.defaultPill}>
                    Default · {moduleVal}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.actionBar}>
              <button type="button" className={styles.btnPrimary} onClick={handleSave}>
                Save
              </button>
              <button
                type="button"
                className={styles.btnTest}
                onClick={() => setTestModalOpen(true)}
              >
                Test
              </button>
              <Link href="/configuration/template-header" className={styles.btnSecondary}>
                Back
              </Link>
            </div>
          </div>

          {/* =========================================================
              UPPER PART (OPTIMIZED): TEMPLATE INFORMATION
             ========================================================= */}
          <section className={styles.infoCard}>
            <div className={styles.cardHeader} onClick={() => setInfoOpen((o) => !o)}>
              <h2 className={styles.sectionTitle}>Template Information</h2>
              <Icon
                icon="lucide:chevron-up"
                width={18}
                className={`${styles.collapseChevron} ${
                  !infoOpen ? styles.collapseChevronClosed : ""
                }`}
              />
            </div>

            {infoOpen && (
              <div className={styles.infoBody}>
                {/* Row 1: Module & Template Name */}
                <div className={styles.formGrid2}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-module">
                      Module<span className={styles.reqStar}>*</span>
                    </label>
                    <div className={styles.selectWrap}>
                      <select
                        id="tpl-module"
                        className={`${styles.fieldSelect} ${errors.module ? styles.inputError : ""}`}
                        value={moduleVal}
                        onChange={(e) => handleModuleChange(e.target.value as TemplateModule)}
                      >
                        <optgroup label="Accounts Payable">
                          {TEMPLATE_MODULES.filter((m) => m.group === "Accounts Payable").map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Accounts Receivable">
                          {TEMPLATE_MODULES.filter((m) => m.group === "Accounts Receivable").map(
                            (m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            )
                          )}
                        </optgroup>
                      </select>
                      <span className={styles.selectChevron} aria-hidden="true">
                        <Icon icon="lucide:chevron-down" width={15} />
                      </span>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-name">
                      Template Name<span className={styles.reqStar}>*</span>
                    </label>
                    <input
                      id="tpl-name"
                      type="text"
                      className={`${styles.fieldInput} ${
                        errors.templateName ? styles.inputError : ""
                      }`}
                      placeholder="Enter template name"
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                    />
                    {errors.templateName && (
                      <span className={styles.errorText}>
                        <Icon icon="lucide:alert-circle" width={13} />
                        {errors.templateName}
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 2: Template Type (Dropdown) & Email for Notification */}
                <div className={styles.formGrid2}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-type">
                      Template Type<span className={styles.reqStar}>*</span>
                    </label>
                    <div className={styles.selectWrap}>
                      <select
                        id="tpl-type"
                        className={styles.fieldSelect}
                        value={templateType}
                        onChange={(e) => setTemplateType(e.target.value as TemplateFileType)}
                      >
                        {TEMPLATE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.value}
                          </option>
                        ))}
                      </select>
                      <span className={styles.selectChevron} aria-hidden="true">
                        <Icon icon="lucide:chevron-down" width={15} />
                      </span>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-email">
                      Email for Notification<span className={styles.reqStar}>*</span>
                    </label>
                    <input
                      id="tpl-email"
                      type="text"
                      className={`${styles.fieldInput} ${
                        errors.notificationEmail ? styles.inputError : ""
                      }`}
                      placeholder="Enter a valid email address"
                      value={notificationEmail}
                      onChange={(e) => setNotificationEmail(e.target.value)}
                    />
                    {errors.notificationEmail && (
                      <span className={styles.errorText}>
                        <Icon icon="lucide:alert-circle" width={13} />
                        {errors.notificationEmail}
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 3: Description (Full Width) */}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="tpl-desc">
                    Description<span className={styles.reqStar}>*</span>
                  </label>
                  <input
                    id="tpl-desc"
                    type="text"
                    className={`${styles.fieldInput} ${
                      errors.description ? styles.inputError : ""
                    }`}
                    placeholder="Enter a description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  {errors.description && (
                    <span className={styles.errorText}>
                      <Icon icon="lucide:alert-circle" width={13} />
                      {errors.description}
                    </span>
                  )}
                </div>

                {/* Row 4: SFTP Input & Output Paths (Aligned Side-by-Side) */}
                <div className={styles.formGrid2}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-sftp-in">
                      SFTP Input Path<span className={styles.reqStar}>*</span>
                    </label>
                    <input
                      id="tpl-sftp-in"
                      type="text"
                      className={`${styles.fieldInput} ${
                        errors.sftpInputPath ? styles.inputError : ""
                      }`}
                      placeholder="/sftp/inbound/folder"
                      value={sftpInputPath}
                      onChange={(e) => setSftpInputPath(e.target.value)}
                    />
                    {errors.sftpInputPath && (
                      <span className={styles.errorText}>
                        <Icon icon="lucide:alert-circle" width={13} />
                        {errors.sftpInputPath}
                      </span>
                    )}
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="tpl-sftp-out">
                      SFTP Output Path<span className={styles.reqStar}>*</span>
                    </label>
                    <input
                      id="tpl-sftp-out"
                      type="text"
                      className={`${styles.fieldInput} ${
                        errors.sftpOutputPath ? styles.inputError : ""
                      }`}
                      placeholder="/sftp/processed/folder"
                      value={sftpOutputPath}
                      onChange={(e) => setSftpOutputPath(e.target.value)}
                    />
                    {errors.sftpOutputPath && (
                      <span className={styles.errorText}>
                        <Icon icon="lucide:alert-circle" width={13} />
                        {errors.sftpOutputPath}
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 5: Minimalist 2-Column Settings (Status | Import Behavior) */}
                <div className={styles.minSettingsGrid}>
                  <div className={styles.minSettingsCol}>
                    <div className={styles.minColHeading}>Status</div>

                    <label className={styles.minToggleRow}>
                      <span className={styles.minToggleLabel}>Activation</span>
                      <span className={styles.toggleControl}>
                        <span
                          className={active ? styles.toggleStateOn : styles.toggleStateOff}
                        >
                          {active ? "On" : "Off"}
                        </span>
                        <span className={styles.miniSwitch}>
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => setActive(e.target.checked)}
                            aria-label="Activation"
                          />
                          <span className={styles.miniSlider} />
                        </span>
                      </span>
                    </label>

                    <label className={styles.minToggleRow}>
                      <span className={styles.minToggleLabel}>Is Default</span>
                      <span className={styles.toggleControl}>
                        <span
                          className={isDefault ? styles.toggleStateOn : styles.toggleStateOff}
                        >
                          {isDefault ? "On" : "Off"}
                        </span>
                        <span className={styles.miniSwitch}>
                          <input
                            type="checkbox"
                            checked={isDefault}
                            onChange={(e) => setIsDefault(e.target.checked)}
                            aria-label="Is Default"
                          />
                          <span className={styles.miniSlider} />
                        </span>
                      </span>
                    </label>
                  </div>

                  <div className={styles.minSettingsCol}>
                    <div className={styles.minColHeading}>Import Behavior</div>

                    <label className={styles.minToggleRow}>
                      <span className={styles.minToggleLabel}>
                        Use Trans. No. as {docNoLabel}
                      </span>
                      <span className={styles.toggleControl}>
                        <span
                          className={
                            useTransNoAsDocNo ? styles.toggleStateOn : styles.toggleStateOff
                          }
                        >
                          {useTransNoAsDocNo ? "On" : "Off"}
                        </span>
                        <span className={styles.miniSwitch}>
                          <input
                            type="checkbox"
                            checked={useTransNoAsDocNo}
                            onChange={(e) => setUseTransNoAsDocNo(e.target.checked)}
                            aria-label={`Use Trans. No. as ${docNoLabel}`}
                          />
                          <span className={styles.miniSlider} />
                        </span>
                      </span>
                    </label>

                    <label className={styles.minToggleRow}>
                      <span className={styles.minToggleLabel}>
                        Update Transaction by Trans. No.
                      </span>
                      <span className={styles.toggleControl}>
                        <span
                          className={
                            updateTransactionByTransNo
                              ? styles.toggleStateOn
                              : styles.toggleStateOff
                          }
                        >
                          {updateTransactionByTransNo ? "On" : "Off"}
                        </span>
                        <span className={styles.miniSwitch}>
                          <input
                            type="checkbox"
                            checked={updateTransactionByTransNo}
                            onChange={(e) => setUpdateTransactionByTransNo(e.target.checked)}
                            aria-label="Update Transaction by Trans. No."
                          />
                          <span className={styles.miniSlider} />
                        </span>
                      </span>
                    </label>

                    <label className={styles.minToggleRow}>
                      <span className={styles.minToggleLabel}>
                        Ignore columns not in template
                      </span>
                      <span className={styles.toggleControl}>
                        <span
                          className={
                            ignoreColumnsNotInTemplate
                              ? styles.toggleStateOn
                              : styles.toggleStateOff
                          }
                        >
                          {ignoreColumnsNotInTemplate ? "On" : "Off"}
                        </span>
                        <span className={styles.miniSwitch}>
                          <input
                            type="checkbox"
                            checked={ignoreColumnsNotInTemplate}
                            onChange={(e) => setIgnoreColumnsNotInTemplate(e.target.checked)}
                            aria-label="Ignore columns not in template"
                          />
                          <span className={styles.miniSlider} />
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* =========================================================
              LOWER PART (FAITHFUL TO PREVIOUS UI): FIELDS
             ========================================================= */}
          <section className={styles.fieldsCard}>
            <div
              className={styles.fieldsCardHeader}
              onClick={() => setFieldsOpen((o) => !o)}
            >
              <h2 className={styles.fieldsCardTitle}>Fields</h2>
              <Icon
                icon="lucide:chevron-up"
                width={18}
                className={`${styles.collapseChevron} ${
                  !fieldsOpen ? styles.collapseChevronClosed : ""
                }`}
              />
            </div>

            {fieldsOpen && (
              <div className={styles.fieldsBody}>
                {/* Filter Pill Tabs (Exact match to Screenshot 3) */}
                <div className={styles.fieldsFilterTabs}>
                  <button
                    type="button"
                    className={`${styles.filterPill} ${
                      fieldFilter === "all" ? styles.filterPillActive : ""
                    }`}
                    onClick={() => setFieldFilter("all")}
                  >
                    All fields ({fields.length})
                  </button>
                  <button
                    type="button"
                    className={`${styles.filterPill} ${
                      fieldFilter === "from_file" ? styles.filterPillActive : ""
                    }`}
                    onClick={() => setFieldFilter("from_file")}
                  >
                    From supplier&apos;s file ({fromSupplierCount})
                  </button>
                  <button
                    type="button"
                    className={`${styles.filterPill} ${
                      fieldFilter === "not_in_file" ? styles.filterPillActive : ""
                    }`}
                    onClick={() => setFieldFilter("not_in_file")}
                  >
                    Not in supplier&apos;s file ({notInSupplierCount})
                  </button>
                </div>

                {/* Fields Mapping Table (Exact 7 columns & grouped rows from Screenshots 3-6) */}
                <div className={styles.fieldsTableWrap}>
                  <table className={styles.fieldsTable}>
                    <thead>
                      <tr>
                        <th style={{ width: "20%" }}>Column Name</th>
                        <th style={{ width: "13%" }}>
                          Use Source Field
                          <br />
                          Label
                        </th>
                        <th style={{ width: "17%" }}>System Fields</th>
                        <th style={{ width: "9%", textAlign: "center" }}>Mandatory</th>
                        <th style={{ width: "11%" }}>Field Type</th>
                        <th style={{ width: "16%" }}>Default Value / Rule</th>
                        <th style={{ width: "14%" }}>Result on every invoice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedVisibleFields.map(([groupName, groupRows]) => (
                        <React.Fragment key={groupName}>
                          <tr className={styles.groupHeaderRow}>
                            <td colSpan={7}>{groupName}</td>
                          </tr>
                          {groupRows.map((row) => {
                            const hasHighlightSelect =
                              row.controlType === "select" &&
                              row.defaultValue &&
                              row.defaultValue !== "No default";
                            const hasHighlightInput =
                              row.controlType === "input" && row.defaultValue.trim().length > 0;

                            const docNoLabel = getModuleDocLabel(moduleVal);

  return (
                              <tr key={row.id} className={styles.fieldRow}>
                                {/* 1. Column Name */}
                                <td>
                                  <input
                                    type="text"
                                    className={styles.colNameInput}
                                    value={row.columnName}
                                    onChange={(e) =>
                                      handleFieldChange(row.id, { columnName: e.target.value })
                                    }
                                  />
                                </td>

                                {/* 2. Use Source Field Label */}
                                <td>
                                  <label className={styles.switch}>
                                    <input
                                      type="checkbox"
                                      checked={row.useSourceFieldLabel}
                                      onChange={(e) =>
                                        handleFieldChange(row.id, {
                                          useSourceFieldLabel: e.target.checked,
                                        })
                                      }
                                      aria-label={`Use source field label for ${row.systemField}`}
                                    />
                                    <span className={styles.slider} />
                                  </label>
                                </td>

                                {/* 3. System Fields */}
                                <td>{row.systemField}</td>

                                {/* 4. Mandatory */}
                                <td style={{ textAlign: "center" }}>
                                  {row.mandatory ? (
                                    <span className={styles.mandatoryCheck} title="Mandatory">
                                      <Icon icon="lucide:check" width={15} />
                                    </span>
                                  ) : (
                                    <span className={styles.dashMuted}>-</span>
                                  )}
                                </td>

                                {/* 5. Field Type */}
                                <td className={styles.fieldTypeText}>{row.fieldType}</td>

                                {/* 6. Default Value / Rule */}
                                <td>
                                  {row.controlType === "none" && (
                                    <span className={styles.dashMuted}>-</span>
                                  )}

                                  {row.controlType === "select" && (
                                    <select
                                      className={`${styles.defaultSelect} ${
                                        hasHighlightSelect ? styles.defaultHighlight : ""
                                      }`}
                                      value={row.defaultValue}
                                      onChange={(e) =>
                                        handleFieldChange(row.id, {
                                          defaultValue: e.target.value,
                                        })
                                      }
                                    >
                                      {(row.options || ["No default"]).map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt}
                                        </option>
                                      ))}
                                    </select>
                                  )}

                                  {row.controlType === "input" && (
                                    <input
                                      type="text"
                                      className={`${styles.defaultInput} ${
                                        hasHighlightInput ? styles.defaultHighlight : ""
                                      }`}
                                      value={row.defaultValue}
                                      onChange={(e) =>
                                        handleFieldChange(row.id, {
                                          defaultValue: e.target.value,
                                        })
                                      }
                                    />
                                  )}

                                  {row.controlType === "rule" && (
                                    <span className={styles.ruleBadge} title={row.ruleLabel}>
                                      {row.ruleIcon === "sum" ? (
                                        <span className={styles.ruleBadgeIcon}>Σ</span>
                                      ) : (
                                        <Icon
                                          icon="lucide:list-ordered"
                                          width={14}
                                          className={styles.ruleBadgeIcon}
                                        />
                                      )}
                                      <span>{row.ruleLabel}</span>
                                    </span>
                                  )}
                                </td>

                                {/* 7. Result on every invoice */}
                                <td className={styles.resultText}>{row.resultOnInvoice}</td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Test Template Diagnostics Modal */}
          {testModalOpen && (
            <div className={styles.modalOverlay} onClick={() => setTestModalOpen(false)}>
              <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                  <h3 className={styles.modalTitle}>
                    <Icon icon="lucide:flask-conical" width={18} style={{ color: "#e8692a" }} />
                    Template Configuration Test
                  </h3>
                  <button
                    type="button"
                    className={styles.modalClose}
                    onClick={() => setTestModalOpen(false)}
                    aria-label="Close"
                  >
                    <Icon icon="lucide:x" width={18} />
                  </button>
                </div>

                <div className={styles.modalBody}>
                  <div
                    className={`${styles.diagItem} ${
                      templateName.trim() && description.trim() ? styles.diagPass : styles.diagFail
                    }`}
                  >
                    <Icon
                      icon={
                        templateName.trim() && description.trim()
                          ? "lucide:check-circle-2"
                          : "lucide:x-circle"
                      }
                      width={18}
                      style={{
                        color: templateName.trim() && description.trim() ? "#059669" : "#dc2626",
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div className={styles.diagTitle}>1. Template Identity &amp; Format</div>
                      <div className={styles.diagDesc}>
                        {templateName.trim() && description.trim()
                          ? `${moduleVal} · "${templateName.trim()}" (${templateType.toUpperCase()})`
                          : "Fill in Template Name and Description in Template Information."}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`${styles.diagItem} ${
                      sftpInputPath.trim().startsWith("/") &&
                      sftpOutputPath.trim().startsWith("/") &&
                      isValidEmail(notificationEmail)
                        ? styles.diagPass
                        : styles.diagFail
                    }`}
                  >
                    <Icon
                      icon={
                        sftpInputPath.trim().startsWith("/") &&
                        sftpOutputPath.trim().startsWith("/") &&
                        isValidEmail(notificationEmail)
                          ? "lucide:check-circle-2"
                          : "lucide:x-circle"
                      }
                      width={18}
                      style={{
                        color:
                          sftpInputPath.trim().startsWith("/") &&
                          sftpOutputPath.trim().startsWith("/") &&
                          isValidEmail(notificationEmail)
                            ? "#059669"
                            : "#dc2626",
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div className={styles.diagTitle}>2. SFTP Directories &amp; Alert Email</div>
                      <div className={styles.diagDesc}>
                        {sftpInputPath.trim().startsWith("/") &&
                        sftpOutputPath.trim().startsWith("/") &&
                        isValidEmail(notificationEmail)
                          ? `${sftpInputPath} → ${sftpOutputPath} (${notificationEmail})`
                          : "Provide valid SFTP Input/Output paths starting with / and a valid notification email."}
                      </div>
                    </div>
                  </div>

                  <div className={`${styles.diagItem} ${styles.diagPass}`}>
                    <Icon
                      icon="lucide:check-circle-2"
                      width={18}
                      style={{ color: "#059669", flexShrink: 0 }}
                    />
                    <div>
                      <div className={styles.diagTitle}>3. Field Mapping Summary</div>
                      <div className={styles.diagDesc}>
                        {fields.length} total fields configured · {fromSupplierCount} from
                        supplier&apos;s file · {notInSupplierCount} not in supplier&apos;s file.
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.modalFooter}>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => setTestModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Toast */}
          {toast && (
            <div
              className={`${styles.toast} ${
                toast.type === "error" ? styles.toastError : styles.toastSuccess
              }`}
              role="status"
            >
              <Icon
                icon={toast.type === "error" ? "lucide:alert-circle" : "lucide:check-circle-2"}
                width={18}
                style={{
                  color: toast.type === "error" ? "#ef4444" : "#10b981",
                  flexShrink: 0,
                  marginTop: 1,
                }}
              />
              <div>
                <div className={styles.toastTitle}>{toast.title}</div>
                <div className={styles.toastMsg}>{toast.message}</div>
              </div>
              <button
                type="button"
                className={styles.toastClose}
                onClick={() => setToast(null)}
                aria-label="Dismiss"
              >
                <Icon icon="lucide:x" width={15} />
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function AddTemplateHeaderPage() {
  return (
    <Suspense fallback={<div style={{ padding: 32 }}>Loading template configuration…</div>}>
      <AddTemplatePageInner />
    </Suspense>
  );
}

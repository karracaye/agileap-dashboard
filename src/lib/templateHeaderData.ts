export type TemplateModule =
  | "Purchase Requisition"
  | "Invoice"
  | "PO Received"
  | "Credit Note"
  | "Debit Note"
  | "Bills To Pay"
  | "Purchase Order"
  | "Goods Receipt"
  | "Vendor Credit Note"
  | "Payment";

export type TemplateFileType = "excel" | "json" | "csv" | "xml";

export type FieldControlType = "none" | "select" | "input" | "rule";

export interface TemplateFieldRow {
  id: string;
  group: string;
  columnName: string;
  useSourceFieldLabel: boolean;
  systemField: string;
  mandatory: boolean;
  fieldType: string;
  controlType: FieldControlType;
  options?: string[];
  defaultValue: string;
  ruleLabel?: string;
  ruleIcon?: "list" | "sum";
  resultOnInvoice: string;
}

export interface TemplateHeaderConfig {
  id: string;
  no?: number;
  module: TemplateModule;
  templateName: string;
  description: string;
  templateType: TemplateFileType;
  notificationEmail: string;
  sftpInputPath: string;
  sftpOutputPath: string;
  active: boolean;
  isDefault: boolean;
  useTransNoAsDocNo: boolean;
  updateTransactionByTransNo: boolean;
  ignoreColumnsNotInTemplate: boolean;
  fields: TemplateFieldRow[];
  lastUpdated: string;
  updatedBy: string;
}

export const TEMPLATE_MODULES: { value: TemplateModule; label: string; group: string }[] = [
  { value: "Purchase Requisition", label: "Purchase Requisition", group: "Accounts Payable" },
  { value: "Purchase Order", label: "Purchase Order", group: "Accounts Payable" },
  { value: "Goods Receipt", label: "Goods Receipt", group: "Accounts Payable" },
  { value: "Bills To Pay", label: "Bills To Pay", group: "Accounts Payable" },
  { value: "Vendor Credit Note", label: "Vendor Credit Note", group: "Accounts Payable" },
  { value: "Payment", label: "Payment", group: "Accounts Payable" },
  { value: "Invoice", label: "Invoice", group: "Accounts Receivable" },
  { value: "PO Received", label: "PO Received", group: "Accounts Receivable" },
  { value: "Credit Note", label: "Credit Note", group: "Accounts Receivable" },
  { value: "Debit Note", label: "Debit Note", group: "Accounts Receivable" },
];

export const TEMPLATE_TYPES: {
  value: TemplateFileType;
  label: string;
  ext: string;
  icon: string;
}[] = [
  { value: "excel", label: "Excel", ext: ".xlsx / .xls", icon: "lucide:file-spreadsheet" },
  { value: "json", label: "JSON", ext: ".json", icon: "lucide:braces" },
  { value: "csv", label: "CSV", ext: ".csv", icon: "lucide:file-text" },
  { value: "xml", label: "XML", ext: ".xml", icon: "lucide:file-code-2" },
];

export function getModuleDocLabel(mod: TemplateModule): string {
  switch (mod) {
    case "Purchase Requisition":
      return "Purchase Requisition No.";
    case "Purchase Order":
      return "Purchase Order No.";
    case "PO Received":
      return "PO Received No.";
    case "Goods Receipt":
      return "Goods Receipt No.";
    case "Credit Note":
      return "Credit Note No.";
    case "Debit Note":
      return "Debit Note No.";
    case "Vendor Credit Note":
      return "Vendor Credit Note No.";
    case "Payment":
      return "Payment Ref No.";
    case "Bills To Pay":
      return "Bill No.";
    default:
      return "Invoice No.";
  }
}

export function getDefaultFieldsForModule(mod: TemplateModule): TemplateFieldRow[] {
  const infoGroupTitle =
    mod === "Purchase Requisition"
      ? "PR Information"
      : mod === "Purchase Order" || mod === "PO Received"
      ? "PO Information"
      : mod === "Credit Note" || mod === "Vendor Credit Note"
      ? "Credit Note Information"
      : "Invoice Information";

  const partyGroupTitle =
    mod === "Invoice" || mod === "Credit Note" || mod === "Debit Note"
      ? "Customer Information"
      : "Vendor Information";

  const partyFieldLabel =
    mod === "Invoice" || mod === "Credit Note" || mod === "Debit Note"
      ? "Customer"
      : "Vendor";

  return [
    // 1. Transaction (1)
    {
      id: "fld-1",
      group: "Transaction",
      columnName: "Transaction Number",
      useSourceFieldLabel: true,
      systemField: "Transaction Number",
      mandatory: true,
      fieldType: "Text",
      controlType: "none",
      defaultValue: "",
      resultOnInvoice: "Invoice number and grouping of rows",
    },
    // 2. Vendor / Customer Information (2)
    {
      id: "fld-2",
      group: partyGroupTitle,
      columnName: partyFieldLabel,
      useSourceFieldLabel: false,
      systemField: partyFieldLabel,
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "Activants Pte Ltd", "Taster Food Pte Ltd", "BTG Vendor Co."],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-3",
      group: partyGroupTitle,
      columnName: "Contact Person",
      useSourceFieldLabel: false,
      systemField: "Contact Person",
      mandatory: false,
      fieldType: "Option",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    // 3. PR / Document Information (9)
    {
      id: "fld-4",
      group: infoGroupTitle,
      columnName: "Requestor Name",
      useSourceFieldLabel: false,
      systemField: "Requestor Name",
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "Joshua Lee", "Rachel Lim", "Daniel Tan"],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-5",
      group: infoGroupTitle,
      columnName: "Requestor Department",
      useSourceFieldLabel: false,
      systemField: "Requestor Department",
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "Finance", "Operations", "Procurement", "IT"],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-6",
      group: infoGroupTitle,
      columnName: "Date Required",
      useSourceFieldLabel: false,
      systemField: "Date Required",
      mandatory: true,
      fieldType: "Date (yyyy-MM-dd)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-7",
      group: infoGroupTitle,
      columnName: "Location",
      useSourceFieldLabel: false,
      systemField: "Location",
      mandatory: false,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "Singapore HQ", "Midview City", "Jurong Warehouse"],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-8",
      group: infoGroupTitle,
      columnName: "Budget",
      useSourceFieldLabel: false,
      systemField: "Budget",
      mandatory: false,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "FY2026 OPEX", "FY2026 CAPEX", "IT Infrastructure"],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-9",
      group: infoGroupTitle,
      columnName: "Notes / Terms",
      useSourceFieldLabel: false,
      systemField: "Notes / Terms",
      mandatory: false,
      fieldType: "Text",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-10",
      group: infoGroupTitle,
      columnName: "Currency",
      useSourceFieldLabel: false,
      systemField: "Currency",
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "SGD", "USD", "AUD", "EUR", "MYR"],
      defaultValue: "SGD",
      resultOnInvoice: "-",
    },
    {
      id: "fld-11",
      group: infoGroupTitle,
      columnName: "Exchange Rate",
      useSourceFieldLabel: false,
      systemField: "Exchange Rate",
      mandatory: false,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "1.00000",
      resultOnInvoice: "-",
    },
    {
      id: "fld-12",
      group: infoGroupTitle,
      columnName: "Reason for Expenditure",
      useSourceFieldLabel: false,
      systemField: "Reason for Expenditure",
      mandatory: false,
      fieldType: "Text",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    // 4. Line Item (11)
    {
      id: "fld-13",
      group: "Line Item",
      columnName: "S/No.",
      useSourceFieldLabel: false,
      systemField: "S/No.",
      mandatory: false,
      fieldType: "Text",
      controlType: "rule",
      defaultValue: "",
      ruleLabel: "Rule: running number",
      ruleIcon: "list",
      resultOnInvoice: "-",
    },
    {
      id: "fld-14",
      group: "Line Item",
      columnName: "Product Code",
      useSourceFieldLabel: false,
      systemField: "Product Code",
      mandatory: false,
      fieldType: "Text",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-15",
      group: "Line Item",
      columnName: "Description",
      useSourceFieldLabel: false,
      systemField: "Description",
      mandatory: true,
      fieldType: "Text",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-16",
      group: "Line Item",
      columnName: "Long Description",
      useSourceFieldLabel: false,
      systemField: "Long Description",
      mandatory: false,
      fieldType: "Text",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-17",
      group: "Line Item",
      columnName: "Quantity",
      useSourceFieldLabel: false,
      systemField: "Quantity",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-18",
      group: "Line Item",
      columnName: "UOM",
      useSourceFieldLabel: false,
      systemField: "UOM",
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "Unit", "Box", "Kg", "Hour", "Lot"],
      defaultValue: "No default",
      resultOnInvoice: "-",
    },
    {
      id: "fld-19",
      group: "Line Item",
      columnName: "Unit Price",
      useSourceFieldLabel: false,
      systemField: "Unit Price",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-20",
      group: "Line Item",
      columnName: "Taxes",
      useSourceFieldLabel: false,
      systemField: "Taxes",
      mandatory: true,
      fieldType: "Option",
      controlType: "select",
      options: ["No default", "GST Sales 9%", "GST Purchase 9%", "Zero Rated 0%", "Exempt"],
      defaultValue: "GST Sales 9%",
      resultOnInvoice: "-",
    },
    {
      id: "fld-21",
      group: "Line Item",
      columnName: "Tax Amount",
      useSourceFieldLabel: false,
      systemField: "Tax Amount",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-22",
      group: "Line Item",
      columnName: "Total (Excl. Tax)",
      useSourceFieldLabel: false,
      systemField: "Total (Excl. Tax)",
      mandatory: false,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    {
      id: "fld-23",
      group: "Line Item",
      columnName: "Total (Incl. Tax)",
      useSourceFieldLabel: false,
      systemField: "Total (Incl. Tax)",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "input",
      defaultValue: "",
      resultOnInvoice: "-",
    },
    // 5. Amount Info (3)
    {
      id: "fld-24",
      group: "Amount Info",
      columnName: "Sub Total (excl. tax)",
      useSourceFieldLabel: false,
      systemField: "Sub Total (excl. tax)",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "rule",
      defaultValue: "",
      ruleLabel: "Rule: sum of lines",
      ruleIcon: "sum",
      resultOnInvoice: "-",
    },
    {
      id: "fld-25",
      group: "Amount Info",
      columnName: "Total Tax",
      useSourceFieldLabel: false,
      systemField: "Total Tax",
      mandatory: false,
      fieldType: "Number (0.00)",
      controlType: "rule",
      defaultValue: "",
      ruleLabel: "Rule: sum of tax",
      ruleIcon: "sum",
      resultOnInvoice: "-",
    },
    {
      id: "fld-26",
      group: "Amount Info",
      columnName: "Total Amount",
      useSourceFieldLabel: false,
      systemField: "Total Amount",
      mandatory: true,
      fieldType: "Number (0.00)",
      controlType: "rule",
      defaultValue: "",
      ruleLabel: "Rule: sum of total",
      ruleIcon: "sum",
      resultOnInvoice: "-",
    },
  ];
}

export const INITIAL_TEMPLATES: TemplateHeaderConfig[] = [
  {
    id: "tpl-inv-testing",
    no: 1,
    module: "Invoice",
    templateName: "Inv Testing",
    description: "Excel invoice batch upload template for UAT and QA verification.",
    templateType: "excel",
    notificationEmail: "zinmar@activants.com",
    sftpInputPath: "/sftp/inbound/invoice/inv-testing",
    sftpOutputPath: "/sftp/processed/invoice/inv-testing",
    active: true,
    isDefault: true,
    useTransNoAsDocNo: false,
    updateTransactionByTransNo: true,
    ignoreColumnsNotInTemplate: true,
    fields: getDefaultFieldsForModule("Invoice"),
    lastUpdated: "08-Dec-2026",
    updatedBy: "Zin Mar",
  },
  {
    id: "tpl-tsyt-excel",
    no: 2,
    module: "PO Received",
    templateName: "tsyt excel",
    description: "Purchase order received Excel schema for automated buyer sync.",
    templateType: "excel",
    notificationEmail: "saiyong@activants.com",
    sftpInputPath: "/sftp/inbound/po-received/tsyt",
    sftpOutputPath: "/sftp/processed/po-received/tsyt",
    active: true,
    isDefault: true,
    useTransNoAsDocNo: false,
    updateTransactionByTransNo: false,
    ignoreColumnsNotInTemplate: true,
    fields: getDefaultFieldsForModule("PO Received"),
    lastUpdated: "05-Dec-2026",
    updatedBy: "Sai Yong",
  },
  {
    id: "tpl-json-po",
    no: 3,
    module: "PO Received",
    templateName: "Json template",
    description: "JSON payload header mapping for API-based PO Received ingestion.",
    templateType: "json",
    notificationEmail: "zinmar+paidacc1@activants.com",
    sftpInputPath: "/sftp/inbound/po-received/json",
    sftpOutputPath: "/sftp/processed/po-received/json",
    active: true,
    isDefault: false,
    useTransNoAsDocNo: false,
    updateTransactionByTransNo: true,
    ignoreColumnsNotInTemplate: false,
    fields: getDefaultFieldsForModule("PO Received"),
    lastUpdated: "01-Dec-2026",
    updatedBy: "Zin Mar",
  },
  {
    id: "tpl-json-cn",
    no: 4,
    module: "Credit Note",
    templateName: "JSON Test",
    description: "Credit Note JSON integration mapping for automated AR adjustments.",
    templateType: "json",
    notificationEmail: "joshua+1@activants.com",
    sftpInputPath: "/sftp/inbound/credit-note/json-test",
    sftpOutputPath: "/sftp/processed/credit-note/json-test",
    active: true,
    isDefault: false,
    useTransNoAsDocNo: true,
    updateTransactionByTransNo: false,
    ignoreColumnsNotInTemplate: false,
    fields: getDefaultFieldsForModule("Credit Note"),
    lastUpdated: "27-Nov-2026",
    updatedBy: "Joshua Lee",
  },
  {
    id: "tpl-json-inv",
    no: 5,
    module: "Invoice",
    templateName: "JSON Test",
    description: "JSON invoice schema for real-time ERP connector testing.",
    templateType: "json",
    notificationEmail: "joshua+1@activants.com",
    sftpInputPath: "/sftp/inbound/invoice/json-test",
    sftpOutputPath: "/sftp/processed/invoice/json-test",
    active: true,
    isDefault: false,
    useTransNoAsDocNo: false,
    updateTransactionByTransNo: true,
    ignoreColumnsNotInTemplate: true,
    fields: getDefaultFieldsForModule("Invoice"),
    lastUpdated: "22-Nov-2026",
    updatedBy: "Joshua Lee",
  },
];

const STORAGE_KEY = "agileap_template_header_configs_v3";

export function loadTemplates(): TemplateHeaderConfig[] {
  if (typeof window === "undefined") return INITIAL_TEMPLATES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TEMPLATES;
    const parsed = JSON.parse(raw) as TemplateHeaderConfig[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TEMPLATES;
  } catch {
    return INITIAL_TEMPLATES;
  }
}

export function saveTemplates(list: TemplateHeaderConfig[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

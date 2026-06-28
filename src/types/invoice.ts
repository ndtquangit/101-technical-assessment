import type {
  CurrencyCode,
  InvoiceOrdering,
  InvoiceSortBy,
  InvoiceStatusFilter,
} from "@/config/constants";

export type InvoiceStatusTone = "neutral" | "success" | "warning" | "danger";

export interface InvoiceQueryState {
  keyword: string;
  status: InvoiceStatusFilter;
  sortBy: InvoiceSortBy;
  ordering: InvoiceOrdering;
  pageNum: number;
  pageSize: number;
  fromDate: string;
  toDate: string;
}

export interface InvoicePaging {
  pageNumber: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface InvoiceSummary {
  id: string;
  invoiceNumber: string;
  invoiceReference: string;
  customerName: string;
  description: string;
  currency: CurrencyCode | string;
  totalAmount: number;
  balanceAmount: number;
  invoiceDate: string;
  dueDate: string;
  createdAt: string;
  status: string;
  statusTone: InvoiceStatusTone;
}

export interface InvoiceListResponse {
  invoices: InvoiceSummary[];
  paging: InvoicePaging;
}

export interface CreateInvoiceResponse {
  invoiceNumber: string;
  invoiceReference: string;
  message: string;
}

export interface UpstreamInvoiceCreateRequest {
  invoices: [UpstreamInvoiceCreateBody];
}

export interface UpstreamInvoiceCreateBody {
  bankAccount: UpstreamBankAccount;
  customer: UpstreamInvoiceCustomer;
  documents: UpstreamInvoiceDocument[];
  invoiceReference: string;
  invoiceNumber: string;
  currency: CurrencyCode;
  invoiceDate: string;
  dueDate: string;
  description: string;
  customFields: UpstreamCustomField[];
  extensions: UpstreamInvoiceExtension[];
  items: [UpstreamInvoiceLineItem];
}

export interface UpstreamBankAccount {
  bankId: string;
  sortCode: string;
  accountNumber: string;
  accountName: string;
}

export interface UpstreamInvoiceCustomer {
  firstName: string;
  lastName: string;
  contact: {
    email: string;
    mobileNumber: string;
  };
  addresses: [UpstreamBillingAddress];
}

export interface UpstreamBillingAddress {
  premise: string;
  countryCode: string;
  postcode: string;
  county: string;
  city: string;
  addressType: string;
}

export interface UpstreamInvoiceDocument {
  documentId: string;
  documentName: string;
  documentUrl: string;
}

export interface UpstreamCustomField {
  key: string;
  value: string;
}

export interface UpstreamInvoiceExtension {
  addDeduct: string;
  value: number;
  type: string;
  name: string;
}

export interface UpstreamInvoiceLineItem {
  itemReference: string;
  description: string;
  quantity: number;
  rate: number;
  itemName: string;
  itemUOM: string;
  customFields: UpstreamCustomField[];
  extensions: UpstreamInvoiceExtension[];
}

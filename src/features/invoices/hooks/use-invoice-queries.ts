"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { INTERNAL_API_ROUTES, QUERY_KEYS } from "@/config/constants";
import { requestJson } from "@/lib/api-client";
import type { CreateInvoiceInput } from "@/lib/validations/invoice";
import type {
  CreateInvoiceResponse,
  InvoiceListResponse,
  InvoiceQueryState,
} from "@/types/invoice";

interface UseCreateInvoiceMutationOptions {
  onCreated: (response: CreateInvoiceResponse) => void;
}

export function useInvoicesQuery(query: InvoiceQueryState) {
  return useQuery({
    queryKey: [QUERY_KEYS.INVOICES, query],
    queryFn: ({ signal }) => fetchInvoices(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useCreateInvoiceMutation({
  onCreated,
}: UseCreateInvoiceMutationOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createInvoice,
    onSuccess: (response) => {
      onCreated(response);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.INVOICES] });
    },
  });
}

function fetchInvoices(
  query: InvoiceQueryState,
  signal?: AbortSignal
): Promise<InvoiceListResponse> {
  const params = new URLSearchParams({
    keyword: query.keyword,
    status: query.status,
    sortBy: query.sortBy,
    ordering: query.ordering,
    pageNum: String(query.pageNum),
    pageSize: String(query.pageSize),
    fromDate: query.fromDate,
    toDate: query.toDate,
  });

  return requestJson<InvoiceListResponse>(
    `${INTERNAL_API_ROUTES.INVOICES}?${params.toString()}`,
    {
      method: "GET",
      signal,
    }
  );
}

function createInvoice(
  values: CreateInvoiceInput
): Promise<CreateInvoiceResponse> {
  return requestJson(INTERNAL_API_ROUTES.INVOICES, {
    method: "POST",
    body: values,
  });
}

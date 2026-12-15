/**
 * Manual USD/LBP exchange rates shared by the API and the admin web app.
 *
 * Rates are effective-dated (one per date). Past transactions snapshot the
 * rate they used; changing a rate never rewrites history. Dates cross the wire
 * as YYYY-MM-DD strings and timestamps as ISO strings.
 */

export interface ExchangeRateSummary {
  id: string;
  lbpPerUsd: number;
  /** Effective date in YYYY-MM-DD format. */
  effectiveDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExchangeRateInput {
  lbpPerUsd: number;
  /** Effective date in YYYY-MM-DD format. */
  effectiveDate: string;
}

export interface ExchangeRateListResponse {
  rates: ExchangeRateSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ExchangeRateDetailResponse {
  rate: ExchangeRateSummary;
}

/** Bounds mirrored by the API DTOs and the form inputs. */
export const EXCHANGE_RATE_FIELD_LIMITS = {
  lbpPerUsdMin: 1,
  lbpPerUsdMax: 999_999_999.99,
} as const;

export const EXCHANGE_RATE_DEFAULT_PAGE_SIZE = 20;
export const EXCHANGE_RATE_MAX_PAGE_SIZE = 100;

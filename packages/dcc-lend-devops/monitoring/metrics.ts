/**
 * DCC Lending Protocol — Monitoring Configuration
 *
 * Prometheus-compatible metrics definitions for all services.
 */

/** Metric definitions for the indexer service */
export const INDEXER_METRICS = {
  // Block processing
  blocks_processed_total: {
    type: 'counter',
    help: 'Total number of blocks processed by the indexer',
  },
  transactions_processed_total: {
    type: 'counter',
    help: 'Total number of protocol transactions processed',
    labels: ['event_type'],
  },
  last_processed_block: {
    type: 'gauge',
    help: 'Height of the last processed block',
  },
  ingestion_cycle_duration_seconds: {
    type: 'histogram',
    help: 'Duration of each ingestion cycle',
    buckets: [0.1, 0.5, 1, 2, 5, 10, 30],
  },

  // API
  api_request_total: {
    type: 'counter',
    help: 'Total API requests',
    labels: ['method', 'path', 'status'],
  },
  api_request_duration_seconds: {
    type: 'histogram',
    help: 'API request duration',
    labels: ['method', 'path'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  },

  // Database
  db_query_duration_seconds: {
    type: 'histogram',
    help: 'Database query duration',
    labels: ['operation'],
  },
} as const;

/** Metric definitions for the oracle service */
export const ORACLE_METRICS = {
  price_updates_total: {
    type: 'counter',
    help: 'Total price updates published on-chain',
    labels: ['asset'],
  },
  price_update_skipped_total: {
    type: 'counter',
    help: 'Price updates skipped (below deviation threshold)',
    labels: ['asset', 'reason'],
  },
  price_fetch_errors_total: {
    type: 'counter',
    help: 'Price source fetch errors',
    labels: ['source', 'asset'],
  },
  current_price: {
    type: 'gauge',
    help: 'Current fetched price',
    labels: ['asset', 'source'],
  },
  price_deviation_bps: {
    type: 'gauge',
    help: 'Current price deviation from on-chain in BPS',
    labels: ['asset'],
  },
  oracle_cycle_duration_seconds: {
    type: 'histogram',
    help: 'Duration of each oracle update cycle',
  },
} as const;

/** Metric definitions for the liquidator service */
export const LIQUIDATOR_METRICS = {
  positions_scanned_total: {
    type: 'counter',
    help: 'Total positions scanned',
    labels: ['market'],
  },
  liquidatable_positions_found: {
    type: 'gauge',
    help: 'Number of liquidatable positions found in last cycle',
    labels: ['market'],
  },
  liquidations_executed_total: {
    type: 'counter',
    help: 'Total liquidations executed',
    labels: ['market', 'status'],
  },
  liquidation_profit_usd: {
    type: 'counter',
    help: 'Total estimated profit from liquidations (USD)',
  },
  liquidation_cycle_duration_seconds: {
    type: 'histogram',
    help: 'Duration of each liquidation scan cycle',
  },
} as const;

/** Metric definitions for protocol health */
export const PROTOCOL_METRICS = {
  total_value_supplied: {
    type: 'gauge',
    help: 'Total value supplied across all markets',
    labels: ['market'],
  },
  total_value_borrowed: {
    type: 'gauge',
    help: 'Total value borrowed across all markets',
    labels: ['market'],
  },
  utilization_bps: {
    type: 'gauge',
    help: 'Current utilization rate in BPS',
    labels: ['market'],
  },
  borrow_rate_bps: {
    type: 'gauge',
    help: 'Current borrow rate in BPS per year',
    labels: ['market'],
  },
  supply_rate_bps: {
    type: 'gauge',
    help: 'Current supply rate in BPS per year',
    labels: ['market'],
  },
  health_factor_distribution: {
    type: 'histogram',
    help: 'Distribution of health factors across positions',
    labels: ['market'],
    buckets: [5000, 8000, 10000, 12000, 15000, 20000, 50000],
  },
} as const;

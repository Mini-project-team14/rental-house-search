/**
 * Shared Engine Integration Contracts (E2 <-> E3 <-> E4 <-> E1).
 */

export const ENGINE_NAMES = {
  E1: 'E1_Persistent_Index_Management',
  E2: 'E2_Web_Communication',
  E3: 'E3_Multiprocess_Search',
  E4: 'E4_Search_and_Ranking'
};

export const IPC_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  ENGINE_UNAVAILABLE: 'ENGINE_UNAVAILABLE',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  DATABASE_UNAVAILABLE: 'DATABASE_UNAVAILABLE',
  DATA_PROVIDER_ERROR: 'DATA_PROVIDER_ERROR'
};

export const WORKER_OPERATIONS = {
  PING: 'ping',
  GET_IDS: 'get_ids',
  SEARCH_SHARD: 'search_shard',
  COMBINE: 'combine',
  SHUTDOWN: 'shutdown'
};

export const HISTORY_FAMILIES = [
  'convert',
  'audio-extract',
  'image-compress',
  'video-cut',
  'remux',
  'demux',
  'batch',
  'workflow',
  'mcp',
] as const;

export const HISTORY_CONVERSION_FAMILIES = ['convert', 'audio-extract', 'image-compress', 'video-cut', 'remux', 'demux', 'mcp'] as const;

export const HISTORY_SOURCES = ['gui', 'mcp', 'workflow'] as const;

export const HISTORY_STATUSES = ['succeeded', 'failed', 'cancelled'] as const;

export const HISTORY_MIME_TYPES = ['image/png', 'image/jpeg'] as const;

/** Category of operation recorded in the history store. */
export type HistoryFamily = (typeof HISTORY_FAMILIES)[number];

/** Conversion-like history family that can be associated with a recording context. */
export type HistoryConversionFamily = (typeof HISTORY_CONVERSION_FAMILIES)[number];

/** Origin that initiated the recorded operation. */
export type HistorySource = (typeof HISTORY_SOURCES)[number];

/** Terminal outcome recorded for a history entry. */
export type HistoryStatus = (typeof HISTORY_STATUSES)[number];

/** Supported MIME type for persisted history thumbnails. */
export type HistoryMimeType = (typeof HISTORY_MIME_TYPES)[number];

/** Structured error details captured for a failed or interrupted history entry. */
export interface HistoryError {
  /** Optional machine-readable error code. */
  code?: string;
  /** Human-readable error summary. */
  message: string;
  /** Optional extended diagnostic detail. */
  detail?: string;
}

/** Reference to a persisted thumbnail image for a history entry. */
export interface HistoryThumbnail {
  /** Absolute or store-managed path to the thumbnail file. */
  path: string;
  /** MIME type of the thumbnail payload on disk. */
  mimeType: HistoryMimeType;
}

/** Immutable record describing one completed, failed, or cancelled operation. */
export interface HistoryEntry {
  /** Stable unique identifier for the entry. */
  id: string;
  /** Operation category the entry belongs to. */
  family: HistoryFamily;
  /** Origin that triggered the operation. */
  source: HistorySource;
  /** Final outcome of the operation. */
  status: HistoryStatus;
  /** Unix timestamp (ms) when the operation started. */
  startedAt: number;
  /** Unix timestamp (ms) when the operation finished. */
  finishedAt: number;
  /** Elapsed duration in milliseconds; expected to match `finishedAt - startedAt`. */
  durationMs: number;
  /** Input paths associated with the operation, in source order. */
  inputs: string[];
  /** Output paths produced by the operation, in output order. */
  outputs: string[];
  /** Transcoder/backend identifier used for the operation, when applicable. */
  transcoder?: string;
  /** Originating job identifier, when the operation came from a job. */
  jobId?: string;
  /** Originating workflow run identifier, when applicable. */
  runId?: string;
  /** Error details when the operation did not succeed. */
  error?: HistoryError;
  /** Bounded primitive metadata attached to the entry for filtering/display. */
  metadata: Record<string, string | number | boolean>;
  /** Thumbnail reference, or `null`/omitted when no thumbnail is available. */
  thumbnail?: HistoryThumbnail | null;
}

/** On-disk JSON shape for the persisted history store. */
export interface HistoryStoreData {
  /** Schema version for the persisted history payload. */
  version: 1;
  /** Stored history entries, newest-or-oldest ordering as maintained by the store. */
  entries: HistoryEntry[];
}

/** Context supplied when recording a conversion-like history entry. */
export interface HistoryContext {
  /** Conversion family the recorded operation belongs to. */
  family: HistoryConversionFamily;
  /** Surface that initiated the operation (`gui` or `mcp`). */
  source: 'gui' | 'mcp';
  /** Optional bounded metadata to attach to the resulting entry. */
  metadata?: Record<string, string | number | boolean>;
}

/** Input payload used to create and persist a new history entry. */
export interface HistoryRecordInput {
  /** Operation category to record. */
  family: HistoryFamily;
  /** Origin that triggered the operation. */
  source: HistorySource;
  /** Final outcome of the operation. */
  status: HistoryStatus;
  /** Unix timestamp (ms) when the operation started. */
  startedAt: number;
  /** Unix timestamp (ms) when the operation finished; defaults to "now" when omitted. */
  finishedAt?: number;
  /** Input paths associated with the operation. */
  inputs?: string[];
  /** Output paths produced by the operation. */
  outputs?: string[];
  /** Transcoder/backend identifier used for the operation, when applicable. */
  transcoder?: string;
  /** Originating job identifier, when applicable. */
  jobId?: string;
  /** Originating workflow run identifier, when applicable. */
  runId?: string;
  /** Error details to persist for non-success outcomes. */
  error?: HistoryError;
  /** Bounded primitive metadata to attach to the entry. */
  metadata?: Record<string, string | number | boolean>;
  /** Optional source media path used to generate a thumbnail for the entry. */
  thumbnailSource?: string;
}

/** In-memory thumbnail payload produced before it is written to the store. */
export interface HistoryThumbnailData {
  /** Raw encoded image bytes. */
  data: Uint8Array;
  /** MIME type describing the encoded image bytes. */
  mimeType: HistoryMimeType;
}

/** Sink capable of accepting a finalized history entry. */
export interface HistoryEntrySink {
  /**
   * Persists or registers a history entry.
   *
   * @returns The stored entry (which may be normalized by the sink).
   */
  add(entry: HistoryEntry): HistoryEntry;
}

/** Sink capable of persisting thumbnail bytes for a history entry. */
export interface HistoryThumbnailSink {
  /**
   * Saves a thumbnail image for a history entry.
   *
   * @param id - History entry identifier the thumbnail belongs to.
   * @param data - Encoded image bytes to persist.
   * @param mimeType - MIME type of the encoded image.
   * @returns A reference to the stored thumbnail.
   */
  saveThumbnail(id: string, data: Uint8Array, mimeType: HistoryMimeType): HistoryThumbnail;
}

/** Minimal recorder contract for components that only need to record history. */
export interface HistoryRecorderLike {
  /**
   * Records a history entry from the provided input.
   *
   * @returns The finalized entry that was recorded.
   */
  record(input: HistoryRecordInput): Promise<HistoryEntry>;
}

/** Dependencies and hooks used to construct a history recorder. */
export interface HistoryRecorderOptions {
  /** Target store that receives entries and, optionally, thumbnail data. */
  store: HistoryEntrySink & Partial<HistoryThumbnailSink>;
  /** Optional generator that derives thumbnail bytes from a source media path. */
  generateThumbnail?: (sourcePath: string) => Promise<HistoryThumbnailData | null>;
  /** Optional callback invoked after an entry has been recorded. */
  onEntry?: (entry: HistoryEntry) => void;
}

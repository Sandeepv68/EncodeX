/**
 * @fileoverview Shared log message constants extracted from source files.
 * Centralizes the hardcoded strings passed to log.*() calls across main and
 * renderer, so log output stays consistent and typos are caught at compile time.
 * Each constant is the literal message text used when the corresponding event
 * is logged, often followed by the interpolated value(s) from the call site.
 */

/** @const {string} Logged when an 'activate' event fires while the main window is null. */
export const LOG_ACTIVATE_EVENT_MAIN_WINDOW_NULL = 'Activate event, mainWindow null:';
/** @const {string} Prefix when an external file is added as an extra input (remux). */
export const LOG_ADDITIONAL_INPUT = 'Additional input:';
/** @const {string} Logged when a batch queue job is added (addJob). */
export const LOG_ADD_JOB = 'addJob:';
/** @const {string} Logged with the current platform when all windows have closed. */
export const LOG_ALL_WINDOWS_CLOSED_PLATFORM = 'All windows closed, platform:';
/** @const {string} Logged when the app is ready and splash/main windows are being created. */
export const LOG_APP_READY_CREATING_SPLASH_AND_MAIN_WINDOWS = 'App ready, creating splash and main windows';
/** @const {string} Logged before applying hardware acceleration flags for a given encoder. */
export const LOG_APPLYING_HARDWARE_ACCELERATION_FLAGS_FOR = 'Applying hardware acceleration flags for';
/** @const {string} Arrow separator used in log messages. */
export const LOG_ARROW = '->';
/** @const {string} Prefix when a cover image is attached with -attach (MKV/WebM). */
export const LOG_ATTACH_COVER = 'Attach cover:';
/** @const {string} Prefix when logging an audio value. */
export const LOG_AUDIO = 'audio:';
/** @const {string} Prefix when logging an audio bitrate value. */
export const LOG_AUDIO_BITRATE = 'Audio bitrate:';
/** @const {string} Prefix when logging an audio codec value. */
export const LOG_AUDIO_CODEC = 'Audio codec:';
/** @const {string} Prefix when logging the merged audio filter chain (-af). */
export const LOG_AUDIO_FILTERS = 'Audio filters:';
/** @const {string} Logged when the player audio context is created. */
export const LOG_AUDIO_CONTEXT_CREATED = 'Audio context created';
/** @const {string} Logged when audio output is disabled and the output will have no audio stream. */
export const LOG_AUDIO_DISABLED_OUTPUT_WILL_HAVE_NO_AUDIO_STREAM = 'Audio disabled, output will have no audio stream';
export const LOG_VIDEO_DISABLED_OUTPUT_WILL_HAVE_NO_VIDEO_STREAM = 'Video disabled, output will have no video stream';
/** @const {string} Prefix when auto-suggesting an output file path. */
export const LOG_AUTO_SUGGESTING_OUTPUT_FILE = 'Auto-suggesting output file:';
/** @const {string} Prefix when logging a BMF CLI command. */
export const LOG_BMF_COMMAND = 'BMF command:';
/** @const {string} Prefix when a BMF process exits with a non-zero code. */
export const LOG_BMF_EXITED_WITH_CODE = 'BMF exited with code:';
/** @const {string} Prefix when logging a BMF ffprobe command. */
export const LOG_BMF_FFPROBE_COMMAND = 'BMF ffprobe command:';
/** @const {string} Logged when a BMF process is cancelled. */
export const LOG_BMF_PROCESS_CANCELLED = 'BMF process cancelled';
/** @const {string} Logged when a BMF process completes successfully. */
export const LOG_BMF_PROCESS_COMPLETED_SUCCESSFULLY = 'BMF process completed successfully';
/** @const {string} Prefix when a BMF process reports an error. */
export const LOG_BMF_PROCESS_ERROR = 'BMF process error:';
/** @const {string} Prefix when a BMF process fails with a given code. */
export const LOG_BMF_PROCESS_FAILED_WITH_CODE = 'BMF process failed with code:';
/** @const {string} Logged when a BMF process is killed. */
export const LOG_BMF_PROCESS_KILLED = 'BMF process killed';
/** @const {string} Prefix when spawning a BMF process throws. */
export const LOG_BMF_SPAWN_ERROR = 'BMF spawn error:';
/** @const {string} Logged when the queue is being cleared by cancelAll. */
export const LOG_CANCEL_ALL_CLEARING = 'cancelAll - clearing';
/** @const {string} Logged when an automation IPC handler rejects. */
export const LOG_AUTOMATION_HANDLER_FAILED = 'automation IPC handler failed:';
/** @const {string} Logged when the persisted automation file is invalid. */
export const LOG_AUTOMATION_STORE_CORRUPT = 'automation definitions file is invalid:';
/** @const {string} Logged when automation definitions are recovered from backup. */
export const LOG_AUTOMATION_STORE_RECOVERED = 'automation definitions recovered from backup';
/** @const {string} Logged when cancelConversion is invoked. */
export const LOG_CANCEL_CONVERSION_CALLED = 'cancelConversion called';
/** @const {string} Logged when an extraction (waveform/thumbnail) is cancelled. */
export const LOG_CANCEL_EXTRACT = 'cancelExtract';
/** @const {string} Prefix when cancelling a specific queue job. */
export const LOG_CANCEL_JOB = 'cancelJob:';
/** @const {string} Logged when the active job is being cancelled. */
export const LOG_CANCELLING_ACTIVE_JOB = 'Cancelling active job';
/** @const {string} Logged when the current BMF process is being cancelled. */
export const LOG_CANCELLING_CURRENT_BMF_PROCESS = 'Cancelling current BMF process';
/** @const {string} Logged when the current FFmpeg process is being cancelled. */
export const LOG_CANCELLING_CURRENT_FFMPEG_PROCESS = 'Cancelling current FFmpeg process';
/** @const {string} Logged when a video cut job is being cancelled. */
export const LOG_CANCELLING_CUT_JOB = 'Cancelling cut job';
/** @const {string} Logged when the target container cannot store chapters. */
export const LOG_CHAPTERS_COPY_UNSUPPORTED = 'Chapters not supported by target container, skipping';
/** @const {string} Prefix when importing chapters from an FFMETADATA file. */
export const LOG_CHAPTERS_FILE = 'Chapters file:';
/** @const {string} Logged when the job list is cleared (clearJobs). */
export const LOG_CLEAR_JOBS = 'clearJobs';
/** @const {string} Logged when the current selection is cleared (clearSelection). */
export const LOG_CLEAR_SELECTION = 'clearSelection';
/** @const {string} Logged when the video cut form is cleared. */
export const LOG_CLEARING_VIDEO_CUT_FORM = 'Clearing video cut form';
/** @const {string} Logged when a CLI process completes successfully. */
export const LOG_CLI_COMPLETED_SUCCESSFULLY = 'CLI completed successfully';
/** @const {string} Logged when a CLI conversion completes successfully. */
export const LOG_CLI_CONVERSION_COMPLETED_SUCCESSFULLY = 'CLI conversion completed successfully';
/** @const {string} Prefix when a CLI conversion fails. */
export const LOG_CLI_CONVERSION_FAILED = 'CLI conversion failed:';
/** @const {string} Prefix when a CLI process fails. */
export const LOG_CLI_FAILED = 'CLI failed:';
/** @const {string} Value logged when a window 'close' event fires. */
export const LOG_CLOSE = 'close';
/** @const {string} Logged when the player is being closed. */
export const LOG_CLOSING_PLAYER = 'Closing player';
/** @const {string} Prefix when logging a codec value. */
export const LOG_CODEC = 'codec:';
/** @const {string} Prefix when compressing an image file. */
export const LOG_COMPRESSING_IMAGE = 'Compressing image:';
/** @const {string} Logged when a conversion is cancelled. */
export const LOG_CONVERSION_CANCELLED = 'Conversion cancelled';
/** @const {string} Logged when a conversion completes successfully. */
export const LOG_CONVERSION_COMPLETED_SUCCESSFULLY = 'Conversion completed successfully';
/** @const {string} Prefix when a conversion fails. */
export const LOG_CONVERSION_FAILED = 'Conversion failed:';
/** @const {string} Logged when a conversion times out after 300 seconds. */
export const LOG_CONVERSION_TIMED_OUT_AFTER_300S = 'Conversion timed out after 300s';
/** @const {string} Prefix when a conversion is started (convert). */
export const LOG_CONVERT = 'convert:';
/** @const {string} Prefix when convertFile is invoked. */
export const LOG_CONVERT_FILE = 'convertFile:';
/** @const {string} Prefix when logging a stream copy value. */
export const LOG_COPY = 'copy:';
/** @const {string} Logged when source chapters are copied to the output (map_chapters 0). */
export const LOG_COPY_CHAPTERS = 'Copy chapters from source';
/** @const {string} Logged when source chapters are skipped because the output is trimmed. */
export const LOG_SKIP_CHAPTERS_TRIMMED =
  'Source chapters skipped: the output is a trimmed excerpt, and the source chapter timeline would stretch it back to the full source length';
/** @const {string} Logged when source chapters are dropped because copying them was turned off. */
export const LOG_SKIP_CHAPTERS = 'Source chapters skipped: chapter copying is disabled';
/** @const {string} Prefix when logging a copy mode value. */
export const LOG_COPY_MODE = 'copyMode:';
/** @const {string} Logged when the main window is being created. */
export const LOG_CREATING_MAIN_WINDOW = 'Creating main window';
/** @const {string} Logged when the splash window is being created. */
export const LOG_CREATING_SPLASH_WINDOW = 'Creating splash window';
/** @const {string} Prefix when a transcoder instance is created. */
export const LOG_CREATING_TRANSCODER = 'Creating transcoder:';
/** @const {string} Prefix when cutting a video. */
export const LOG_CUTTING_VIDEO = 'Cutting video:';
/** @const {string} Logged after the Dashboard renders. */
export const LOG_DASHBOARD_RENDERED = 'Dashboard rendered';
/** @const {string} Prefix when a decoder exits with a non-zero code. */
export const LOG_DECODER_EXITED_WITH_NON_ZERO_CODE = 'Decoder exited with non-zero code:';
/** @const {string} Prefix when a decoder process reports an error. */
export const LOG_DECODER_PROCESS_ERROR = 'Decoder process error:';
/** @const {string} Prefix when a decoder process exits with a code. */
export const LOG_DECODER_PROCESS_EXITED_WITH_CODE = 'Decoder process exited with code:';
/** @const {string} Logged when a decoder process is killed. */
export const LOG_DECODER_PROCESS_KILLED = 'Decoder process killed';
/** @const {string} Prefix when FFmpeg capabilities have been detected. */
export const LOG_DETECTED_FFMPEG_CAPABILITIES = 'Detected ffmpeg capabilities:';
/** @const {string} Prefix when a stream disposition is set (e.g. attached_pic), keyed by stream. */
export const LOG_DISPOSITION_KEYED = 'Disposition:';
/** @const {string} Prefix when a demux operation completes successfully. */
export const LOG_DEMUX_COMPLETE = 'Demux complete:';
/** @const {string} Prefix when a demux target is re-encoded vs stream-copied. */
export const LOG_DEMUX_CONVERT_KIND = 'Demux convert:';
/** @const {string} Prefix when a demux target fails. */
export const LOG_DEMUX_FAILED = 'Demux failed:';
/** @const {string} Prefix when a demux stream is being extracted. */
export const LOG_DEMUX_STREAM = 'Demux stream:';
/** @const {string} Prefix when logging a duration value. */
export const LOG_DURATION = 'duration:';
/** @const {string} Prefix when logging a capitalized Duration value. */
export const LOG_DURATION_CAPITALIZED = 'Duration:';
/** @const {string} Prefix when an encoder capability probe fails. */
export const LOG_ENCODER_CAPABILITY_PROBE_FAILED = 'Encoder capability probe failed:';
/** @const {string} Prefix when logging an end time value. */
export const LOG_END_TIME = 'End time:';
/** @const {string} Prefix when the ErrorBoundary catches an error. */
export const LOG_ERROR_BOUNDARY_CAUGHT = 'ErrorBoundary caught:';
/** @const {string} Logged when an error is cleared. */
export const LOG_ERROR_CLEARED = 'Error cleared';
/** @const {string} Logged when the error history is cleared. */
export const LOG_ERROR_HISTORY_CLEARED = 'Error history cleared';
/** @const {string} Prefix when an error message is shown. */
export const LOG_ERROR_MESSAGE_SHOWN = 'Error message shown:';
/** @const {string} Prefix when an error is shown. */
export const LOG_ERROR_SHOWN = 'Error shown:';
/** @const {string} Prefix when EXIF parsing fails. */
export const LOG_EXIF_PARSE_FAILED = 'EXIF parse failed:';
/** @const {string} Prefix when extractThumbnails is invoked. */
export const LOG_EXTRACT_THUMBNAILS = 'extractThumbnails:';
/** @const {string} Prefix when extractWaveform is invoked. */
export const LOG_EXTRACT_WAVEFORM = 'extractWaveform:';
/** @const {string} Prefix when extracting audio from a file. */
export const LOG_EXTRACTING_AUDIO = 'Extracting audio:';
/** @const {string} Logged when an audio extraction completes successfully. */
export const LOG_EXTRACTION_COMPLETED_SUCCESSFULLY = 'Extraction completed successfully';
/** @const {string} Prefix when an audio extraction fails. */
export const LOG_EXTRACTION_FAILED = 'Extraction failed:';
/** @const {string} Prefix when cleaning up a partial output file fails. */
export const LOG_FAILED_TO_CLEAN_UP_PARTIAL_OUTPUT = 'Failed to clean up partial output:';
/** @const {string} Prefix when clearing transient storage fails. */
export const LOG_FAILED_TO_CLEAR_TRANSIENT_STORAGE = 'Failed to clear transient storage:';
/** @const {string} Prefix when thumbnail extraction fails. */
export const LOG_FAILED_TO_EXTRACT_THUMBNAILS = 'Failed to extract thumbnails:';
/** @const {string} Prefix when waveform extraction fails. */
export const LOG_FAILED_TO_EXTRACT_WAVEFORM = 'Failed to extract waveform:';
/** @const {string} Prefix when getting media info fails. */
export const LOG_FAILED_TO_GET_MEDIA_INFO = 'Failed to get media info:';
/** @const {string} Prefix when loading media info fails. */
export const LOG_FAILED_TO_LOAD_MEDIA_INFO = 'Failed to load media info:';
/** @const {string} Prefix when loading media info for a preview fails. */
export const LOG_FAILED_TO_LOAD_MEDIA_INFO_FOR_PREVIEW = 'Failed to load media info for preview:';
/** @const {string} Prefix when persisting the always-on-top setting fails. */
export const LOG_FAILED_TO_PERSIST_ALWAYS_ON_TOP_SETTING = 'Failed to persist always-on-top setting:';
/** @const {string} Prefix when persisting the drawer condensed preference fails. */
export const LOG_FAILED_TO_PERSIST_DRAWER_CONDENSED = 'Failed to persist drawer condensed preference:';
/** @const {string} Prefix when persisting the launch-at-login setting fails. */
export const LOG_FAILED_TO_PERSIST_LAUNCH_AT_LOGIN_SETTING = 'Failed to persist launch-at-login setting:';
/** @const {string} Prefix when persisting the batch queue concurrency fails. */
export const LOG_FAILED_TO_PERSIST_QUEUE_CONCURRENCY = 'Failed to persist queue concurrency:';
/** @const {string} Prefix when persisting the when-done config fails. */
export const LOG_FAILED_TO_PERSIST_WHEN_DONE_CONFIG = 'Failed to persist when-done config:';
/** @const {string} Prefix when persisting hardware acceleration settings fails. */
export const LOG_FAILED_TO_PERSIST_HARDWARE_ACCELERATION_SETTINGS = 'Failed to persist hardware acceleration settings:';
/** @const {string} Prefix when persisting the video cut draft fails. */
export const LOG_FAILED_TO_PERSIST_VIDEO_CUT_DRAFT = 'Failed to persist video cut draft:';

export const LOG_FAILED_TO_PERSIST_BATCH_CONFIG = 'Failed to persist batch config:';
/** @const {string} Prefix when reading image dimensions fails. */
export const LOG_FAILED_TO_READ_IMAGE_DIMENSIONS = 'Failed to read image dimensions:';
/** @const {string} Prefix when reading an image preview fails. */
export const LOG_FAILED_TO_READ_IMAGE_PREVIEW = 'Failed to read image preview:';
/** @const {string} Prefix when reading the stored always-on-top setting fails. */
export const LOG_FAILED_TO_READ_STORED_ALWAYS_ON_TOP_SETTING = 'Failed to read stored always-on-top setting:';
/** @const {string} Prefix when reading the stored drawer condensed preference fails. */
export const LOG_FAILED_TO_READ_STORED_DRAWER_CONDENSED = 'Failed to read stored drawer condensed preference:';
/** @const {string} Prefix when reading the stored launch-at-login setting fails. */
export const LOG_FAILED_TO_READ_STORED_LAUNCH_AT_LOGIN_SETTING = 'Failed to read stored launch-at-login setting:';
/** @const {string} Prefix when reading the stored queue concurrency fails. */
export const LOG_FAILED_TO_READ_STORED_QUEUE_CONCURRENCY = 'Failed to read stored queue concurrency:';
/** @const {string} Prefix when reading the stored when-done config fails. */
export const LOG_FAILED_TO_READ_STORED_WHEN_DONE_CONFIG = 'Failed to read stored when-done config:';
/** @const {string} Prefix when reading stored hardware acceleration settings fails. */
export const LOG_FAILED_TO_READ_STORED_HARDWARE_ACCELERATION_SETTINGS = 'Failed to read stored hardware acceleration settings:';
/** @const {string} Prefix when reading the stored video cut draft fails. */
export const LOG_FAILED_TO_READ_STORED_VIDEO_CUT_DRAFT = 'Failed to read stored video cut draft:';

export const LOG_FAILED_TO_READ_STORED_BATCH_CONFIG = 'Failed to read stored batch config:';
/** @const {string} Prefix when resuming a process fails. */
export const LOG_FAILED_TO_RESUME_PROCESS = 'Failed to resume process:';
/** @const {string} Prefix when statting an image file fails. */
export const LOG_FAILED_TO_STAT_IMAGE_FILE = 'Failed to stat image file:';
/** @const {string} Prefix when suspending a process fails. */
export const LOG_FAILED_TO_SUSPEND_PROCESS = 'Failed to suspend process:';
/** @const {string} Prefix when logging an FFmpeg command. */
export const LOG_FFMPEG_COMMAND = 'FFmpeg command:';
/** @const {string} Prefix when logging FFmpeg decoder arguments. */
export const LOG_FFMPEG_DECODER_ARGS = 'FFmpeg decoder args:';
/** @const {string} Prefix when the frame decoder clamps a requested resolution. */
export const LOG_FFMPEG_DECODER_RESOLUTION_CLAMPED = 'FFmpeg decoder resolution clamped:';
/** @const {string} Prefix when an FFmpeg process exits with a code. */
export const LOG_FFMPEG_EXITED_WITH_CODE = 'FFmpeg exited with code:';
/** @const {string} Prefix when the FFmpeg path is set. */
export const LOG_FFMPEG_PATH_SET_TO = 'FFmpeg path set to:';
/** @const {string} Logged when an FFmpeg process is cancelled. */
export const LOG_FFMPEG_PROCESS_CANCELLED = 'FFmpeg process cancelled';
/** @const {string} Logged when an FFmpeg process completes successfully. */
export const LOG_FFMPEG_PROCESS_COMPLETED_SUCCESSFULLY = 'FFmpeg process completed successfully';
/** @const {string} Logged when an FFmpeg process ends successfully. */
export const LOG_FFMPEG_PROCESS_ENDED_SUCCESSFULLY = 'FFmpeg process ended successfully';
/** @const {string} Prefix when an FFmpeg process reports an error. */
export const LOG_FFMPEG_PROCESS_ERROR = 'FFmpeg process error:';
/** @const {string} Prefix when an FFmpeg process fails with a code. */
export const LOG_FFMPEG_PROCESS_FAILED_WITH_CODE = 'FFmpeg process failed with code:';
/** @const {string} Logged when an FFmpeg process is killed. */
export const LOG_FFMPEG_PROCESS_KILLED = 'FFmpeg process killed';
/** @const {string} Prefix when an FFmpeg process is started. */
export const LOG_FFMPEG_PROCESS_STARTED = 'FFmpeg process started:';
/** @const {string} Prefix when spawning FFmpeg throws. */
export const LOG_FFMPEG_SPAWN_ERROR = 'ffmpeg spawn error:';
/** @const {string} Logged when ffmpeg-static is missing and the app falls back to system ffmpeg. */
export const LOG_FFMPEG_STATIC_NOT_FOUND_FALLING_BACK_TO_SYSTEM_FFMPEG = 'ffmpeg-static not found, falling back to system ffmpeg';
/** @const {string} Prefix when logging ffprobe arguments. */
export const LOG_FFPROBE_ARGS = 'ffprobe args:';
/** @const {string} Prefix when ffprobe exits with a code. */
export const LOG_FFPROBE_EXITED_WITH_CODE = 'ffprobe exited with code:';
/** @const {string} Prefix when the FFprobe path is set. */
export const LOG_FFPROBE_PATH_SET_TO = 'FFprobe path set to:';
/** @const {string} Logged when ffprobe-static is missing and the app falls back to system ffprobe. */
export const LOG_FFPROBE_STATIC_NOT_FOUND_FALLING_BACK_TO_SYSTEM_FFPROBE = 'ffprobe-static not found, falling back to system ffprobe';
/** @const {string} Prefix when a file is dropped onto the window. */
export const LOG_FILE_DROPPED = 'File dropped:';
/** @const {string} Prefix when a file is selected. */
export const LOG_FILE_SELECTED = 'File selected:';
/** @const {string} Prefix when a stalled frame is force-drawn at a timestamp. */
export const LOG_FORCE_DREW_STALLED_FRAME_AT = 'Force-drew stalled frame at';
/** @const {string} Logged when full-range color is forced for MJPEG output. */
export const LOG_FORCING_FULL_RANGE_COLOR_FOR_MJPEG_OUTPUT = 'Forcing full-range color for MJPEG output';
/** @const {string} Prefix when logging a format value. */
export const LOG_FORMAT = 'format:';
/** @const {string} Logged when getCapabilities is invoked. */
export const LOG_GET_CAPABILITIES_CALLED = 'getCapabilities called';
/** @const {string} Prefix when getImageFileInfo is invoked. */
export const LOG_GET_IMAGE_FILE_INFO = 'getImageFileInfo:';
/** @const {string} Prefix when getImageInfo is invoked. */
export const LOG_GET_IMAGE_INFO = 'getImageInfo:';
/** @const {string} Prefix when getImagePreview is invoked. */
export const LOG_GET_IMAGE_PREVIEW = 'getImagePreview:';
/** @const {string} Prefix when getInfo is invoked. */
export const LOG_GET_INFO = 'getInfo:';
/** @const {string} Prefix when getInfo completes. */
export const LOG_GET_INFO_COMPLETED = 'getInfo completed:';
/** @const {string} Prefix when getInfo fails because BMF is not available. */
export const LOG_GET_INFO_FAILED_BMF_NOT_AVAILABLE = 'getInfo failed - BMF not available:';
/** @const {string} Prefix when the ffprobe run in getInfo fails. */
export const LOG_GET_INFO_FFPROBE_FAILED = 'getInfo ffprobe failed:';
/** @const {string} Prefix when the ffprobe spawn in getInfo throws. */
export const LOG_GET_INFO_FFPROBE_SPAWN_ERROR = 'getInfo ffprobe spawn error:';
/** @const {string} Prefix when parsing getInfo JSON output fails. */
export const LOG_GET_INFO_JSON_PARSE_ERROR = 'getInfo JSON parse error:';
/** @const {string} Prefix when getMediaInfo is invoked. */
export const LOG_GET_MEDIA_INFO = 'getMediaInfo:';
/** @const {string} Prefix when getVideoPreview is invoked. */
export const LOG_GET_VIDEO_PREVIEW = 'getVideoPreview:';
/** @const {string} Prefix when media info is being fetched for a file. */
export const LOG_GETTING_MEDIA_INFO_FOR = 'Getting media info for:';
/** @const {string} Prefix when handleError is invoked. */
export const LOG_HANDLE_ERROR = 'handleError:';
/** @const {string} Prefix when handleErrorMessage is invoked. */
export const LOG_HANDLE_ERROR_MESSAGE = 'handleErrorMessage:';
/** @const {string} Prefix when logging hardware acceleration input options. */
export const LOG_HARDWARE_ACCELERATION_INPUT_OPTIONS = 'Hardware acceleration input options:';
/** @const {string} Prefix when logging a histogram value. */
export const LOG_HISTOGRAM = 'histogram:';
/** @const {string} Prefix when histogram decoding fails. */
export const LOG_HISTOGRAM_DECODE_FAILED = 'Histogram decode failed:';
/** @const {string} Prefix when histogram decoding fails with stderr output. */
export const LOG_HISTOGRAM_DECODE_FAILED_STDERR = 'Histogram decode failed, stderr:';
/** @const {string} Prefix when the histogram ffmpeg run errors. */
export const LOG_HISTOGRAM_FFMPEG_ERROR = 'Histogram ffmpeg error:';
/** @const {string} Prefix when a hotkey fires (matched chord, enabled binding). */
export const LOG_HOTKEY_MATCHED = 'Hotkey matched:';
/** @const {string} Prefix when a hotkey is skipped because the binding is disabled. */
export const LOG_HOTKEY_SKIPPED_DISABLED = 'Hotkey skipped (disabled):';
/** @const {string} Prefix when a hotkey is skipped because the target is interactive. */
export const LOG_HOTKEY_SKIPPED_INTERACTIVE = 'Hotkey skipped (interactive target):';
/** @const {string} Prefix when a hotkey is skipped because the key is auto-repeating. */
export const LOG_HOTKEY_SKIPPED_REPEAT = 'Hotkey skipped (auto-repeat):';
/** @const {string} Prefix when a binding id has no matching shortcut spec in the registry. */
export const LOG_HOTKEY_UNKNOWN_ID = 'Hotkey unknown id:';
/** @const {string} Prefix when image info has been retrieved. */
export const LOG_IMAGE_INFO_RETRIEVED = 'Image info retrieved:';
/** @const {string} Logged when '--info' is used without an input file. */
export const LOG_INFO_REQUIRES_AN_INPUT_FILE = '--info requires an input file';
/** @const {string} Logged when AUTOMATION_DELETE is invoked. */
export const LOG_IPC_AUTOMATION_DELETE = 'AUTOMATION_DELETE called';
/** @const {string} Logged when AUTOMATION_DUPLICATE is invoked. */
export const LOG_IPC_AUTOMATION_DUPLICATE = 'AUTOMATION_DUPLICATE called';
/** @const {string} Logged when AUTOMATION_EXPORT is invoked. */
export const LOG_IPC_AUTOMATION_EXPORT = 'AUTOMATION_EXPORT called';
/** @const {string} Logged when AUTOMATION_GET is invoked. */
export const LOG_IPC_AUTOMATION_GET = 'AUTOMATION_GET called';
/** @const {string} Logged when AUTOMATION_IMPORT is invoked. */
export const LOG_IPC_AUTOMATION_IMPORT = 'AUTOMATION_IMPORT called';
/** @const {string} Logged when AUTOMATION_LIST is invoked. */
export const LOG_IPC_AUTOMATION_LIST = 'AUTOMATION_LIST called';
/** @const {string} Logged when AUTOMATION_SAVE is invoked. */
export const LOG_IPC_AUTOMATION_SAVE = 'AUTOMATION_SAVE called';
/** @const {string} Logged when AUTOMATION_START is invoked. */
export const LOG_IPC_AUTOMATION_START = 'AUTOMATION_START called';
/** @const {string} Logged when AUTOMATION_CANCEL is invoked. */
export const LOG_IPC_AUTOMATION_CANCEL = 'AUTOMATION_CANCEL called';
/** @const {string} Logged when the CANCEL_CONVERSION IPC message is received. */
export const LOG_IPC_CANCEL_CONVERSION_CALLED = 'CANCEL_CONVERSION called';
/** @const {string} Prefix when the CONVERT_FILE IPC message is received. */
export const LOG_IPC_CONVERT_FILE = 'CONVERT_FILE:';
/** @const {string} Logged when the CONVERT_FILE IPC handler completes successfully. */
export const LOG_IPC_CONVERT_FILE_COMPLETED_SUCCESSFULLY = 'CONVERT_FILE completed successfully';
/** @const {string} Prefix when the CONVERT_FILE IPC handler fails. */
export const LOG_IPC_CONVERT_FILE_FAILED = 'CONVERT_FILE failed:';
/** @const {string} Prefix when the CONVERT_FILE IPC handler throws. */
export const LOG_IPC_CONVERT_FILE_THREW = 'CONVERT_FILE threw:';
/** @const {string} Prefix when the EXTRACT_THUMBNAILS IPC message is received. */
export const LOG_IPC_EXTRACT_THUMBNAILS = 'EXTRACT_THUMBNAILS:';
/** @const {string} Prefix when the EXTRACT_THUMBNAILS IPC handler fails. */
export const LOG_IPC_EXTRACT_THUMBNAILS_FAILED = 'EXTRACT_THUMBNAILS failed:';
/** @const {string} Prefix when the EXTRACT_WAVEFORM IPC message is received. */
export const LOG_IPC_EXTRACT_WAVEFORM = 'EXTRACT_WAVEFORM:';
/** @const {string} Prefix when the EXTRACT_WAVEFORM IPC handler fails. */
export const LOG_IPC_EXTRACT_WAVEFORM_FAILED = 'EXTRACT_WAVEFORM failed:';
/** @const {string} Logged when the GET_CAPABILITIES IPC message is received. */
export const LOG_IPC_GET_CAPABILITIES_CALLED = 'GET_CAPABILITIES called';
/** @const {string} Prefix when the GET_IMAGE_FILE_INFO IPC message is received. */
export const LOG_IPC_GET_IMAGE_FILE_INFO = 'GET_IMAGE_FILE_INFO:';
/** @const {string} Prefix when the GET_IMAGE_FILE_INFO IPC handler fails. */
export const LOG_IPC_GET_IMAGE_FILE_INFO_FAILED = 'GET_IMAGE_FILE_INFO failed:';
/** @const {string} Prefix when the GET_IMAGE_INFO IPC message is received. */
export const LOG_IPC_GET_IMAGE_INFO = 'GET_IMAGE_INFO:';
/** @const {string} Prefix when the GET_IMAGE_INFO IPC handler fails. */
export const LOG_IPC_GET_IMAGE_INFO_FAILED = 'GET_IMAGE_INFO failed:';
/** @const {string} Prefix when the GET_IMAGE_PREVIEW IPC message is received. */
export const LOG_IPC_GET_IMAGE_PREVIEW = 'GET_IMAGE_PREVIEW:';
/** @const {string} Prefix when the GET_IMAGE_PREVIEW IPC handler fails. */
export const LOG_IPC_GET_IMAGE_PREVIEW_FAILED = 'GET_IMAGE_PREVIEW failed:';
/** @const {string} Prefix when the GET_MEDIA_INFO IPC message is received. */
export const LOG_IPC_GET_MEDIA_INFO = 'GET_MEDIA_INFO:';
/** @const {string} Prefix when the GET_MEDIA_INFO IPC handler completes. */
export const LOG_IPC_GET_MEDIA_INFO_COMPLETED = 'GET_MEDIA_INFO completed:';
/** @const {string} Prefix when the GET_MEDIA_INFO IPC handler fails. */
export const LOG_IPC_GET_MEDIA_INFO_FAILED = 'GET_MEDIA_INFO failed:';
/** @const {string} Prefix when the GET_VIDEO_PREVIEW IPC message is received. */
export const LOG_IPC_GET_VIDEO_PREVIEW = 'GET_VIDEO_PREVIEW:';
/** @const {string} Prefix when the GET_VIDEO_PREVIEW IPC handler fails. */
export const LOG_IPC_GET_VIDEO_PREVIEW_FAILED = 'GET_VIDEO_PREVIEW failed:';
/** @const {string} Logged when the PAUSE_CONVERSION IPC message is received. */
export const LOG_IPC_PAUSE_CONVERSION_CALLED = 'PAUSE_CONVERSION called';
/** @const {string} Logged when the PLAYER_CLOSE IPC message is received. */
export const LOG_IPC_PLAYER_CLOSE = 'PLAYER_CLOSE';
/** @const {string} Prefix when the PLAYER_OPEN IPC message is received. */
export const LOG_IPC_PLAYER_OPEN = 'PLAYER_OPEN:';
/** @const {string} Prefix when PLAYER_OPEN fails and falls back to the default resolution. */
export const LOG_IPC_PLAYER_OPEN_FAILED_FALLING_BACK_TO_DEFAULT_RESOLUTION = 'PLAYER_OPEN failed, falling back to default resolution:';
/** @const {string} Prefix when the PLAYER_SEEK IPC message is received. */
export const LOG_IPC_PLAYER_SEEK = 'PLAYER_SEEK:';
/** @const {string} Prefix when the QUEUE_ADD IPC message is received. */
export const LOG_IPC_QUEUE_ADD = 'QUEUE_ADD:';
/** @const {string} Logged when the QUEUE_CANCEL_ALL IPC message is received. */
export const LOG_IPC_QUEUE_CANCEL_ALL_CALLED = 'QUEUE_CANCEL_ALL called';
/** @const {string} Logged when the QUEUE_CLEAR_COMPLETED IPC message is received. */
export const LOG_IPC_QUEUE_CLEAR_COMPLETED_CALLED = 'QUEUE_CLEAR_COMPLETED called';
/** @const {string} Logged when the QUEUE_EXPORT IPC message is received. */
export const LOG_IPC_QUEUE_EXPORT_CALLED = 'QUEUE_EXPORT called';
/** @const {string} Logged when the QUEUE_IMPORT IPC message is received. */
export const LOG_IPC_QUEUE_IMPORT_CALLED = 'QUEUE_IMPORT called';
/** @const {string} Prefix when the QUEUE_SET_CONCURRENCY IPC message is received. */
export const LOG_IPC_QUEUE_SET_CONCURRENCY = 'QUEUE_SET_CONCURRENCY:';
/** @const {string} Prefix when the QUEUE_SET_WHEN_DONE IPC message is received. */
export const LOG_IPC_QUEUE_SET_WHEN_DONE = 'QUEUE_SET_WHEN_DONE:';
/** @const {string} Prefix when the QUEUE_MOVE_TO IPC message is received. */
export const LOG_IPC_QUEUE_MOVE_TO = 'QUEUE_MOVE_TO:';
/** @const {string} Prefix when the QUEUE_UPDATE_OPTIONS IPC message is received. */
export const LOG_IPC_QUEUE_UPDATE_OPTIONS = 'QUEUE_UPDATE_OPTIONS:';
/** @const {string} Logged when the QUEUE_PAUSE IPC message is received. */
export const LOG_IPC_QUEUE_PAUSE_CALLED = 'QUEUE_PAUSE called';
/** @const {string} Logged when the QUEUE_RESUME IPC message is received. */
export const LOG_IPC_QUEUE_RESUME_CALLED = 'QUEUE_RESUME called';
/** @const {string} Prefix when the QUEUE_LIST IPC message is received. */
export const LOG_IPC_QUEUE_LIST = 'QUEUE_LIST:';
/** @const {string} Logged when the QUEUE_GET_STATE IPC message is received. */
export const LOG_IPC_QUEUE_GET_STATE = 'QUEUE_GET_STATE called';
/** @const {string} Prefix when the QUEUE_REMOVE IPC message is received. */
export const LOG_IPC_QUEUE_REMOVE = 'QUEUE_REMOVE:';
/** @const {string} Prefix when the REVEAL_FILE IPC message is received. */
export const LOG_IPC_REVEAL_FILE = 'REVEAL_FILE:';
/** @const {string} Prefix when the SET_LAUNCH_AT_LOGIN IPC message is received. */
export const LOG_IPC_SET_LAUNCH_AT_LOGIN = 'SET_LAUNCH_AT_LOGIN:';
/** @const {string} Logged when the RESUME_CONVERSION IPC message is received. */
export const LOG_IPC_RESUME_CONVERSION_CALLED = 'RESUME_CONVERSION called';
/** @const {string} Logged when the SELECT_FILE IPC message is received. */
export const LOG_IPC_SELECT_FILE_CALLED = 'SELECT_FILE called';
/** @const {string} Prefix when logging the SELECT_FILE result. */
export const LOG_IPC_SELECT_FILE_RESULT = 'SELECT_FILE result:';
/** @const {string} Logged when the SELECT_FILES IPC message is received. */
export const LOG_IPC_SELECT_FILES_CALLED = 'SELECT_FILES called';
/** @const {string} Prefix when logging the SELECT_FILES result. */
export const LOG_IPC_SELECT_FILES_RESULT = 'SELECT_FILES result:';
/** @const {string} Logged when the SELECT_FOLDER_FILES IPC message is received. */
export const LOG_IPC_SELECT_FOLDER_FILES_CALLED = 'SELECT_FOLDER_FILES called';
/** @const {string} Prefix when logging the SELECT_FOLDER_FILES result. */
export const LOG_IPC_SELECT_FOLDER_FILES_RESULT = 'SELECT_FOLDER_FILES result:';
/** @const {string} Logged when the EXPAND_PATHS IPC message is received. */
export const LOG_IPC_EXPAND_PATHS_CALLED = 'EXPAND_PATHS called';
/** @const {string} Prefix when logging the EXPAND_PATHS result. */
export const LOG_IPC_EXPAND_PATHS_RESULT = 'EXPAND_PATHS result:';
/** @const {string} Logged when the SELECT_OUTPUT IPC message is received. */
export const LOG_IPC_SELECT_OUTPUT_CALLED = 'SELECT_OUTPUT called';
/** @const {string} Prefix when logging the SELECT_OUTPUT result. */
export const LOG_IPC_SELECT_OUTPUT_RESULT = 'SELECT_OUTPUT result:';
/** @const {string} Logged when the SELECT_DIRECTORY IPC message is received. */
export const LOG_IPC_SELECT_DIRECTORY_CALLED = 'SELECT_DIRECTORY called';
/** @const {string} Prefix when logging the SELECT_DIRECTORY result. */
export const LOG_IPC_SELECT_DIRECTORY_RESULT = 'SELECT_DIRECTORY result:';
/** @const {string} Logged when the WINDOW_CLOSE IPC message is received. */
export const LOG_IPC_WINDOW_CLOSE = 'WINDOW_CLOSE';
/** @const {string} Logged when the WINDOW_CONFIRM_CLOSE IPC message is received. */
export const LOG_IPC_WINDOW_CONFIRM_CLOSE = 'WINDOW_CONFIRM_CLOSE';
/** @const {string} Logged when the WINDOW_CLOSE_REQUESTED message is sent to the renderer. */
export const LOG_IPC_WINDOW_CLOSE_REQUESTED = 'WINDOW_CLOSE_REQUESTED';
/** @const {string} Logged when the WINDOW_MAXIMIZE_TOGGLE IPC message is received. */
export const LOG_IPC_WINDOW_MAXIMIZE_TOGGLE = 'WINDOW_MAXIMIZE_TOGGLE';
/** @const {string} Logged when the WINDOW_MINIMIZE IPC message is received. */
export const LOG_IPC_WINDOW_MINIMIZE = 'WINDOW_MINIMIZE';
/** @const {string} Logged when the WINDOW_SET_ALWAYS_ON_TOP IPC message is received. */
export const LOG_IPC_WINDOW_SET_ALWAYS_ON_TOP = 'WINDOW_SET_ALWAYS_ON_TOP';
/** @const {string} Logged when the TERMS_REJECT IPC message is received. */
export const LOG_IPC_TERMS_REJECT = 'TERMS_REJECT';
/** @const {string} Prefix when a queue job completes. */
export const LOG_JOB_COMPLETED = 'Job completed:';
/** @const {string} Prefix when a queue job fails. */
export const LOG_JOB_FAILED = 'Job failed:';
/** @const {string} Prefix when a queue job throws while starting. */
export const LOG_JOB_THREW_ON_START = 'Job threw on start:';
/** @const {string} Prefix when loading the dev server URL. */
export const LOG_LOADING_DEV_SERVER_URL = 'Loading dev server URL:';
/** @const {string} Prefix when loading a video into the player. */
export const LOG_LOADING_PLAYER_FOR = 'Loading player for:';
/** @const {string} Logged when the production renderer is loaded. */
export const LOG_LOADING_PRODUCTION_RENDERER = 'Loading production renderer';
/** @const {string} Logged when the main window is closed. */
export const LOG_MAIN_WINDOW_CLOSED = 'Main window closed';
/** @const {string} Logged when the main window is ready and being shown. */
export const LOG_MAIN_WINDOW_READY_SHOWING = 'Main window ready, showing';
/** @const {string} Prefix when a stream-mapping spec (-map) is emitted. */
export const LOG_MAP = 'Map:';
/** @const {string} Prefix when media info has been retrieved. */
export const LOG_MEDIA_INFO_RETRIEVED = 'Media info retrieved:';
/** @const {string} Logged when the React app is mounted. */
export const LOG_MOUNTING_REACT_APP = 'Mounting React app';
/** @const {string} Prefix warning that no frames were received for 3 seconds (decode may be stalled). */
export const LOG_NO_FRAMES_RECEIVED_FOR_3S_DECODE_MAY_BE_STALLED_GENERATION =
  'No frames received for 3s - decode may be stalled (generation';
/** @const {string} Logged when no input file has been selected. */
export const LOG_NO_INPUT_FILE_SELECTED = 'No input file selected';
/** @const {string} Prefix when a path is not a readable image file. */
export const LOG_NOT_A_READABLE_IMAGE_FILE = 'Not a readable image file:';
/** @const {string} Prefix when a path is not a readable video file. */
export const LOG_NOT_A_READABLE_VIDEO_FILE = 'Not a readable video file:';
/** @const {string} Prefix when a path cannot be used for thumbnail extraction. */
export const LOG_NOT_A_THUMBNAIL_ABLE_FILE = 'Not a thumbnail-able file:';
/** @const {string} Prefix when a path cannot be used for waveform extraction. */
export const LOG_NOT_A_WAVEFORM_ABLE_FILE = 'Not a waveform-able file:';
/** @const {string} Prefix when conversion progress is received. */
export const LOG_ON_CONVERSION_PROGRESS = 'onConversionProgress:';
/** @const {string} Prefix when a queue-added event is received. */
export const LOG_ON_QUEUE_ADDED = 'onQueueAdded:';
/** @const {string} Logged when a queue-cancelled event is received. */
export const LOG_ON_QUEUE_CANCELLED = 'onQueueCancelled';
/** @const {string} Prefix when a queue-moved event is received. */
export const LOG_ON_QUEUE_MOVED = 'onQueueMoved:';
/** @const {string} Prefix when a queue-removed event is received. */
export const LOG_ON_QUEUE_REMOVED = 'onQueueRemoved:';
/** @const {string} Prefix when a queue status-change event is received. */
export const LOG_ON_QUEUE_STATUS_CHANGE = 'onQueueStatusChange:';
/** @const {string} Prefix when a window-maximized-change event is received. */
export const LOG_ON_WINDOW_MAXIMIZED_CHANGE = 'onWindowMaximizedChange:';
/** @const {string} Prefix when an automation status event is received. */
export const LOG_ON_AUTOMATION_STATUS = 'onAutomationStatus:';
/** @const {string} Prefix when an automation progress event is received. */
export const LOG_ON_AUTOMATION_PROGRESS = 'onAutomationProgress:';
/** @const {string} Prefix when an automation event is received. */
export const LOG_ON_AUTOMATION_EVENT = 'onAutomationEvent:';
/** @const {string} Prefix when opening a file. */
export const LOG_OPEN = 'open:';
/**
 * Logged when an `on*` (push) channel delivers a payload that fails its shape guard. The
 * event is dropped rather than forwarded - see `guardEvent` in `src/preload/index.ts`.
 */
export const LOG_EVENT_PAYLOAD_INVALID = 'event payload dropped, does not match the declared channel shape:';
/**
 * @const {string} Throttled summary of malformed payloads that were not reported individually.
 *
 * Args are `(dropCount, channelCount)`. Reporting every drop on its own line turns a
 * rejected-payload defence into a log-flooding amplifier, because the drop rate is controlled by the
 * sender - see `logDroppedPayload` in `src/preload/event-drop-log.ts`.
 */
export const LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED = 'event payloads dropped, reported as a summary:';
/** @const {string} Prefix when opening a file dialog with the given accept filter. */
export const LOG_OPENING_FILE_DIALOG_ACCEPT = 'Opening file dialog, accept:';
/** @const {string} Prefix when logging an options value. */
export const LOG_OPTIONS = 'options:';
/** @const {string} Prefix when parsing CLI arguments. */
export const LOG_PARSING_CLI_ARGS = 'Parsing CLI args:';
/** @const {string} Logged when pauseConversion is invoked. */
export const LOG_PAUSE_CONVERSION_CALLED = 'pauseConversion called';
/** @const {string} Logged when an extraction is paused. */
export const LOG_PAUSE_EXTRACT = 'pauseExtract';
/** @const {string} Logged when the BMF process is being paused. */
export const LOG_PAUSING_BMF_PROCESS = 'Pausing BMF process';
/** @const {string} Logged when a cut job is being paused. */
export const LOG_PAUSING_CUT_JOB = 'Pausing cut job';
/** @const {string} Logged when the FFmpeg process is being paused. */
export const LOG_PAUSING_FFMPEG_PROCESS = 'Pausing FFmpeg process';
/** @const {string} Prefix when logging a pixel format value. */
export const LOG_PIXEL_FORMAT = 'Pixel format:';
/** @const {string} Logged when playerClose is invoked. */
export const LOG_PLAYER_CLOSE_CALLED = 'playerClose called';
/** @const {string} Prefix when the player encounters a decode error. */
export const LOG_PLAYER_DECODE_ERROR = 'Player decode error:';
/** @const {string} Prefix when the player decoder reports an error. */
export const LOG_PLAYER_DECODER_ERROR = 'Player decoder error:';
/** @const {string} Prefix when playerOpen is invoked. */
export const LOG_PLAYER_OPEN = 'playerOpen:';
/** @const {string} Prefix when playerSeek is invoked. */
export const LOG_PLAYER_SEEK = 'playerSeek:';
/** @const {string} Prefix when the preview cache is served from disk. */
export const LOG_PREVIEW_CACHE_HIT = 'preview cache hit:';
/** @const {string} Prefix when the preview cache misses and generates a preview. */
export const LOG_PREVIEW_CACHE_MISS = 'preview cache miss:';
/** @const {string} Prefix when a cached preview is rejected because the source file changed. */
export const LOG_PREVIEW_CACHE_STAT_MISMATCH = 'preview cache source changed:';
/** @const {string} Prefix when persisting a generated preview to disk fails. */
export const LOG_PREVIEW_CACHE_WRITE_FAILED = 'preview cache write failed:';
/** @const {string} Logged when processNext is called while already running. */
export const LOG_PROCESS_NEXT_ALREADY_RUNNING = 'processNext: already running';
/** @const {string} Logged when processNext finds no queued jobs. */
export const LOG_PROCESS_NEXT_NO_QUEUED_JOBS = 'processNext: no queued jobs';
/** @const {string} Logged when processNext starts a job. */
export const LOG_PROCESS_NEXT_STARTING_JOB = 'processNext: starting job';
/** @const {string} Prefix when a process has been resumed. */
export const LOG_PROCESS_RESUMED = 'Process resumed:';
/** @const {string} Prefix when a process has been suspended. */
export const LOG_PROCESS_SUSPENDED = 'Process suspended:';
/** @const {string} Prefix when logging a qscale value. */
export const LOG_QSCALE = 'Qscale:';
/** @const {string} Prefix when logging a quality value. */
export const LOG_QUALITY = 'quality:';
/** @const {string} Prefix when queueAdd is invoked. */
export const LOG_QUEUE_ADD = 'queueAdd:';
/** @const {string} Prefix when queueing an audio chunk fails. */
export const LOG_QUEUE_AUDIO_CHUNK_ERROR = 'queueAudioChunk error:';
/** @const {string} Logged when queueCancelAll is invoked. */
export const LOG_QUEUE_CANCEL_ALL_CALLED = 'queueCancelAll called';
/** @const {string} Logged when the queue is cancelled. */
export const LOG_QUEUE_CANCELLED = 'Queue cancelled';
/** @const {string} Logged when the queue fully drains after at least one completion. */
export const LOG_QUEUE_DRAINED = 'Queue drained';
/** @const {string} Prefix when completed jobs are cleared. */
export const LOG_QUEUE_CLEAR_COMPLETED = 'queueClearCompleted:';
/** @const {string} Prefix when the queue concurrency is set. */
export const LOG_QUEUE_SET_CONCURRENCY = 'setConcurrency:';
/** @const {string} Prefix when the when-done config is set. */
export const LOG_QUEUE_SET_WHEN_DONE = 'setWhenDone:';
/** @const {string} Prefix when the queue is paused. */
export const LOG_QUEUE_PAUSE = 'pause:';
/** @const {string} Prefix when the queue is resumed. */
export const LOG_QUEUE_RESUME = 'resume:';
/** @const {string} Prefix when the queue is started. */
export const LOG_QUEUE_START = 'start:';
/** @const {string} Logged when queuePause is invoked. */
export const LOG_QUEUE_PAUSE_CALLED = 'queuePause called';
/** @const {string} Logged when queueResume is invoked. */
export const LOG_QUEUE_RESUME_CALLED = 'queueResume called';
/** @const {string} Logged when queueStart is invoked. */
export const LOG_QUEUE_START_CALLED = 'queueStart called';
/** @const {string} Prefix when a queued job is reordered. */
export const LOG_QUEUE_MOVE_TO = 'moveJobTo:';
/** @const {string} Logged when a move targets a job that is not queued. */
export const LOG_QUEUE_MOVE_SKIPPED = 'moveJobTo skipped: not queued:';
/** @const {string} Logged when a move is refused because its target index is NaN/Infinity. */
export const LOG_QUEUE_MOVE_REJECTED_NON_FINITE = 'moveJobTo rejected: non-finite target index:';
/** @const {string} Prefix when a queued job's options are updated. */
export const LOG_QUEUE_UPDATE_OPTIONS = 'updateJobOptions:';
/** @const {string} Logged when updateJobOptions targets a job that is not queued. */
export const LOG_QUEUE_UPDATE_OPTIONS_SKIPPED = 'updateJobOptions skipped: not queued:';
/** @const {string} Logged when a move target is clamped or unchanged. */
export const LOG_QUEUE_MOVE_TO_CLAMPED = 'moveJobTo clamped/unchanged:';
/** @const {string} Prefix when a queue job is added. */
export const LOG_QUEUE_JOB_ADDED = 'Queue job added:';
/** @const {string} Prefix when a queue job is removed. */
export const LOG_QUEUE_JOB_REMOVED = 'Queue job removed:';
/** @const {string} Prefix when a queue job status changes. */
export const LOG_QUEUE_JOB_STATUS_CHANGE = 'Queue job status change:';
/** @const {string} Prefix when queueExport is invoked. */
export const LOG_QUEUE_EXPORT = 'queueExport:';
/** @const {string} Prefix when queueImport is invoked. */
export const LOG_QUEUE_IMPORT = 'queueImport:';
/** @const {string} Prefix when the queue is exported to a file. */
export const LOG_QUEUE_EXPORTED = 'Exported queue:';
/** @const {string} Prefix when jobs are imported from a queue file. */
export const LOG_QUEUE_IMPORTED = 'Imported queue:';
/** @const {string} Logged when queueList is invoked. */
export const LOG_QUEUE_LIST_CALLED = 'queueList called';
/** @const {string} Logged when queueGetState is invoked. */
export const LOG_QUEUE_GET_STATE_CALLED = 'queueGetState called';
/** @const {string} Prefix when queueRemove is invoked. */
export const LOG_QUEUE_REMOVE = 'queueRemove:';
/** @const {string} Prefix when the persisted queue snapshot is restored. */
export const LOG_QUEUE_STATE_RESTORED = 'Restored queue state:';
/** @const {string} Prefix when the queue snapshot is saved to disk. */
export const LOG_QUEUE_STATE_SAVED = 'Saved queue state:';
/** @const {string} Logged when the persisted queue snapshot is cleared. */
export const LOG_QUEUE_STATE_CLEARED = 'Cleared queue state';
/** @const {string} Prefix when revealFile is invoked. */
export const LOG_REVEAL_FILE = 'revealFile:';
/** @const {string} Prefix when logging the queue size. */
export const LOG_QUEUE_SIZE = 'Queue size:';
/** @const {string} Logged when IPC handlers are being registered. */
export const LOG_REGISTERING_IPC_HANDLERS = 'Registering IPC handlers';
/** @const {string} Prefix when removeJob is invoked. */
export const LOG_REMOVE_JOB = 'removeJob:';
/** @const {string} Prefix when a partial output file is removed. */
export const LOG_REMOVED_PARTIAL_OUTPUT = 'Removed partial output:';
/** @const {string} Prefix when a remux completes successfully. */
export const LOG_REMUX_COMPLETE = 'Remux complete:';
/** @const {string} Prefix when a remux fails. */
export const LOG_REMUX_FAILED = 'Remux failed:';
/** @const {string} Prefix when the player render loop errors. */
export const LOG_RENDER_LOOP_ERROR = 'renderLoop error:';
/** @const {string} Logged when a form is reset. */
export const LOG_RESET_FORM = 'resetForm';
/** @const {string} Prefix when logging a resolution value. */
export const LOG_RESOLUTION = 'resolution:';
/** @const {string} Logged when resumeConversion is invoked. */
export const LOG_RESUME_CONVERSION_CALLED = 'resumeConversion called';
/** @const {string} Logged when an extraction is resumed. */
export const LOG_RESUME_EXTRACT = 'resumeExtract';
/** @const {string} Logged when the BMF process is being resumed. */
export const LOG_RESUMING_BMF_PROCESS = 'Resuming BMF process';
/** @const {string} Logged when a cut job is being resumed. */
export const LOG_RESUMING_CUT_JOB = 'Resuming cut job';
/** @const {string} Logged when the FFmpeg process is being resumed. */
export const LOG_RESUMING_FFMPEG_PROCESS = 'Resuming FFmpeg process';
/** @const {string} Prefix when logging a scale value. */
export const LOG_SCALE = 'Scale:';
/** @const {string} Prefix when logging a keep-aspect-ratio scale value. */
export const LOG_SCALE_KEEP_ASPECT_RATIO = 'Scale (keep aspect ratio):';
/** @const {string} Prefix when logging a rotation value (pixel filter path). */
export const LOG_ROTATION = 'Rotation:';
/** @const {string} Prefix when logging a rotation written as stream metadata. */
export const LOG_ROTATION_METADATA = 'Rotation (lossless metadata):';
/** @const {string} Logged when a rotation/flip cannot apply in stream-copy mode. */
export const LOG_ROTATION_COPY_UNSUPPORTED = 'Rotation/flip ignored: not supported in stream-copy mode for this container';
/** @const {string} Prefix when logging the merged video filter chain (-vf). */
export const LOG_VIDEO_FILTERS = 'Video filters:';
/** @const {string} Logged when video filters are ignored because copy mode is active. */
export const LOG_FILTERS_IGNORED_COPY = 'Video filters ignored: filters require re-encoding but copy mode is active';
/** @const {string} Prefix when logging a rejected/invalid filter entry. */
export const LOG_FILTER_INVALID = 'Invalid video filter:';
/** @const {string} Logged when the user replaces the full video filter list. */
export const LOG_SET_VIDEO_FILTERS = 'setVideoFilters:';
/** @const {string} Logged when a single video filter entry is appended. */
export const LOG_ADD_VIDEO_FILTER = 'addVideoFilter:';
/** @const {string} Logged when a video filter entry is removed by index. */
export const LOG_REMOVE_VIDEO_FILTER = 'removeVideoFilter:';
/** @const {string} Prefix when scheduling one audio chunk fails. */
export const LOG_SCHEDULE_ONE_CHUNK_ERROR = 'scheduleOneChunk error:';
/** @const {string} Prefix when a seek is performed. */
export const LOG_SEEK = 'seek:';
/** @const {string} Logged when selectFile is invoked. */
export const LOG_SELECT_FILE_CALLED = 'selectFile called';
/** @const {string} Logged when selectFiles is invoked. */
export const LOG_SELECT_FILES_CALLED = 'selectFiles called';
/** @const {string} Logged when selectFolderFiles is invoked. */
export const LOG_SELECT_FOLDER_FILES_CALLED = 'selectFolderFiles called';
/** @const {string} Logged when the Copilot plan IPC is invoked. */
export const LOG_COPILOT_PLAN_CALLED = 'copilotPlan called';
/** @const {string} Logged when a Copilot plan completes with its outcome. */
export const LOG_COPILOT_PLAN_COMPLETED = 'copilotPlan completed:';
/** @const {string} Logged when a Copilot plan request fails. */
export const LOG_COPILOT_PLAN_FAILED = 'copilotPlan failed:';
/** @const {string} Logged when expandPaths is invoked. */
export const LOG_EXPAND_PATHS_CALLED = 'expandPaths called';
/** @const {string} Prefix when selectInput is invoked. */
export const LOG_SELECT_INPUT = 'selectInput:';
/** @const {string} Prefix when selectInput fails. */
export const LOG_SELECT_INPUT_FAILED = 'selectInput failed:';
/** @const {string} Prefix when selectOutput is invoked. */
export const LOG_SELECT_OUTPUT = 'selectOutput:';
/** @const {string} Logged when selectOutput is invoked (renderer). */
export const LOG_SELECT_OUTPUT_CALLED = 'selectOutput called';
/** @const {string} Logged when selectDirectory is invoked (renderer). */
export const LOG_SELECT_DIRECTORY_CALLED = 'selectDirectory called';
/** @const {string} Prefix when selectOutput fails. */
export const LOG_SELECT_OUTPUT_FAILED = 'selectOutput failed:';
/** @const {string} Prefix when setAlwaysOnTop is invoked. */
export const LOG_SET_ALWAYS_ON_TOP = 'setAlwaysOnTop:';
/** @const {string} Prefix when setDrawerCondensed is invoked. */
export const LOG_SET_DRAWER_CONDENSED = 'setDrawerCondensed:';
/** @const {string} Prefix when setLaunchAtLogin is invoked. */
export const LOG_SET_LAUNCH_AT_LOGIN = 'setLaunchAtLogin:';
/** @const {string} Prefix when setQueueConcurrency is invoked. */
export const LOG_SET_QUEUE_CONCURRENCY = 'setQueueConcurrency:';
/** @const {string} Prefix when setWhenDone is invoked. */
export const LOG_SET_WHEN_DONE = 'setWhenDone:';
/** @const {string} Prefix when the audio bitrate is set. */
export const LOG_SET_AUDIO_BITRATE = 'setAudioBitrate:';
/** @const {string} Prefix when the audio codec is set. */
export const LOG_SET_AUDIO_CODEC = 'setAudioCodec:';
/** @const {string} Prefix when the audio streams are set. */
export const LOG_SET_AUDIO_STREAMS = 'setAudioStreams:';
/** @const {string} Prefix when the copy mode is set. */
export const LOG_SET_COPY_MODE = 'setCopyMode:';
/** @const {string} Prefix when the encoder type is set. */
export const LOG_SET_ENCODER_TYPE = 'setEncoderType:';
/** @const {string} Prefix when hardware acceleration is toggled. */
export const LOG_SET_HARDWARE_ACCELERATION = 'setHardwareAcceleration:';
/** @const {string} Prefix when the hardware acceleration mode is set. */
export const LOG_SET_HWACCEL_MODE = 'setHwaccelMode:';
/** @const {string} Prefix when the input is set. */
export const LOG_SET_INPUT = 'setInput:';
/** @const {string} Prefix when the input file is set. */
export const LOG_SET_INPUT_FILE = 'setInputFile:';
/** @const {string} Prefix when the include-audio toggle is set. */
export const LOG_SET_INCLUDE_AUDIO = 'setIncludeAudio:';
/** @const {string} Prefix when the converting state is set. */
export const LOG_SET_IS_CONVERTING = 'setIsConverting:';
/** @const {string} Prefix when a media task starts. */
export const LOG_MEDIA_TASK_STARTED = 'Media task started';
/** @const {string} Prefix when a media task finishes. */
export const LOG_MEDIA_TASK_FINISHED = 'Media task finished';
/** @const {string} Prefix when the paused state is set. */
export const LOG_SET_IS_PAUSED = 'setIsPaused:';
/** @const {string} Prefix when the job list is set. */
export const LOG_SET_JOBS = 'setJobs:';
/** @const {string} Prefix when the output is set. */
export const LOG_SET_OUTPUT = 'setOutput:';
/** @const {string} Prefix when the auto output is set. */
export const LOG_SET_OUTPUT_AUTO = 'setOutputAuto:';
/** @const {string} Prefix when the output file is set. */
export const LOG_SET_OUTPUT_FILE = 'setOutputFile:';
/** @const {string} Prefix when the start time is set. */
export const LOG_SET_START_TIME = 'setStartTime:';
/** @const {string} Prefix when the end time is set. */
export const LOG_SET_END_TIME = 'setEndTime:';
/** @const {string} Prefix when the duration is set. */
export const LOG_SET_DURATION = 'setDuration:';
/** @const {string} Prefix when the use-duration toggle is set. */
export const LOG_SET_USE_DURATION = 'setUseDuration:';
/** @const {string} Prefix when the video cut form is reset. */
export const LOG_RESET_VIDEO_CUT_FORM = 'resetVideoCutForm';
/** @const {string} Prefix when the pixel format is set. */
export const LOG_SET_PIXEL_FORMAT = 'setPixelFormat:';
/** @const {string} Prefix when the preview is set. */
export const LOG_SET_PREVIEW = 'setPreview:';
/** @const {string} Prefix when the qscale is set. */
export const LOG_SET_QSCALE = 'setQscale:';
/** @const {string} Prefix when the scale is set. */
export const LOG_SET_SCALE = 'setScale:';
/** @const {string} Prefix when the rotation angle is set. */
export const LOG_SET_ROTATE = 'setRotate:';
/** @const {string} Prefix when horizontal mirroring is toggled. */
export const LOG_SET_FLIP_H = 'setFlipH:';
/** @const {string} Prefix when vertical mirroring is toggled. */
export const LOG_SET_FLIP_V = 'setFlipV:';
/** @const {string} Prefix when the transcoder is set. */
export const LOG_SET_TRANSCODER = 'setTranscoder:';
/** @const {string} Prefix when the video bitrate is set. */
export const LOG_SET_VIDEO_BITRATE = 'setVideoBitrate:';
/** @const {string} Prefix when the video codec is set. */
export const LOG_SET_VIDEO_CODEC = 'setVideoCodec:';
/** @const {string} Logged when CLI help is shown. */
export const LOG_SHOWING_HELP = 'Showing help';
/** @const {string} Logged when the splash window is closed. */
export const LOG_SPLASH_WINDOW_CLOSED = 'Splash window closed';
/** @const {string} Prefix when a start action is logged. */
export const LOG_START = 'start:';
/** @const {string} Prefix when startConversion is invoked. */
export const LOG_START_CONVERSION = 'startConversion:';
/** @const {string} Logged when startConversion is called without an input file. */
export const LOG_START_CONVERSION_NO_INPUT_FILE = 'startConversion: no input file';
/** @const {string} Logged when startConversion is called without an output file. */
export const LOG_START_CONVERSION_NO_OUTPUT_FILE = 'startConversion: no output file';
/** @const {string} Prefix when a demux is started. */
export const LOG_START_DEMUX = 'startDemux:';
/** @const {string} Prefix when startExtract is invoked. */
export const LOG_START_EXTRACT = 'startExtract:';
/** @const {string} Logged when startExtract is called without an input file. */
export const LOG_START_EXTRACT_NO_INPUT_FILE = 'startExtract: no input file';
/** @const {string} Logged when startExtract is called without an output file. */
export const LOG_START_EXTRACT_NO_OUTPUT_FILE = 'startExtract: no output file';
/** @const {string} Prefix when a remux is started. */
export const LOG_START_REMUX = 'startRemux:';
/** @const {string} Logged when startRemux is called without an input file. */
export const LOG_START_REMUX_NO_INPUT_FILE = 'startRemux: no input file';
/** @const {string} Logged when startRemux is called without an output file. */
export const LOG_START_REMUX_NO_OUTPUT_FILE = 'startRemux: no output file';
/** @const {string} Prefix when logging a start time value. */
export const LOG_START_TIME = 'Start time:';
/** @const {string} Prefix when a conversion is starting. */
export const LOG_STARTING_CONVERSION = 'Starting conversion:';
/** @const {string} Prefix when the app starts in CLI mode with the given argv. */
export const LOG_STARTING_IN_CLI_MODE_ARGV = 'Starting in CLI mode, argv:';
/** @const {string} Prefix when a bounded subprocess exhausts its wall-clock budget. */
export const LOG_SUBPROCESS_TIMED_OUT = 'Subprocess timed out:';
/** @const {string} Prefix when killing an overrunning subprocess fails. */
export const LOG_SUBPROCESS_TIMEOUT_KILL_FAILED = 'Subprocess timeout kill failed:';
/** @const {string} Prefix when a bounded subprocess is refused a malformed timeout budget. */
export const LOG_SUBPROCESS_TIMEOUT_INVALID = 'Subprocess timeout budget is unusable:';
/** @const {string} Prefix when logging stderr output. */
export const LOG_STDERR = 'stderr:';
/** @const {string} Logged when a mapped stream spec matches no input stream. */
export const LOG_STREAM_SKIPPED_NO_MATCH = 'Stream spec skipped, no matching stream:';
/** @const {string} Logged when subscribing to conversion progress events. */
export const LOG_SUBSCRIBING_TO_CONVERSION_PROGRESS = 'Subscribing to conversion progress';
/** @const {string} Prefix when a subtitle codec (-c:s) is emitted. */
export const LOG_SUBTITLE_CODEC = 'Subtitle codec:';
/** @const {string} Prefix when switching the UI language. */
export const LOG_SWITCHING_LANGUAGE_TO = 'Switching language to:';
/** @const {string} Prefix when an input's timestamps are shifted with -itsoffset. */
export const LOG_SYNC_OFFSET = 'Sync offset:';
/** @const {string} Prefix when a thumbnail/cover image is embedded into the output. */
export const LOG_THUMBNAIL = 'Thumbnail:';
/** @const {string} Logged when thumbnail extraction fails because no frames were decoded. */
export const LOG_THUMBNAIL_EXTRACTION_FAILED_NO_FRAMES_DECODED = 'Thumbnail extraction failed: no frames decoded';
/** @const {string} Prefix when a thumbnail segment fails with a code. */
export const LOG_THUMBNAIL_SEGMENT_FAILED_WITH_CODE = 'Thumbnail segment failed with code:';
/** @const {string} Prefix when logging a transcoder value. */
export const LOG_TRANSCODER = 'transcoder:';
/** @const {string} Logged when unsubscribing from conversion progress events. */
export const LOG_UNSUBSCRIBING_FROM_CONVERSION_PROGRESS = 'Unsubscribing from conversion progress';
/** @const {string} Prefix when an image has an unsupported MIME type. */
export const LOG_UNSUPPORTED_IMAGE_MIME_TYPE = 'Unsupported image mime type:';
/** @const {string} Prefix when updateJob is invoked. */
export const LOG_UPDATE_JOB = 'updateJob:';
/** @const {string} Prefix when live per-job progress is updated. */
export const LOG_UPDATE_PROGRESS = 'updateProgress:';
/** @const {string} Prefix when a duration is being used. */
export const LOG_USE_DURATION = 'useDuration:';
/** @const {string} Logged when using stream copy mode. */
export const LOG_USING_STREAM_COPY_MODE = 'Using stream copy mode';
/** @const {string} Logged when validation fails. */
export const LOG_VALIDATION_FAILED = 'Validation failed';
/** @const {string} Logged when validation fails and a conversion is not started. */
export const LOG_VALIDATION_FAILED_NOT_STARTING_CONVERSION = 'Validation failed, not starting conversion';
/** @const {string} Prefix when logging a video bitrate value. */
export const LOG_VIDEO_BITRATE = 'Video bitrate:';
/** @const {string} Prefix when logging a video codec value. */
export const LOG_VIDEO_CODEC = 'Video codec:';
/** @const {string} Prefix when video preview extraction fails with stderr output. */
export const LOG_VIDEO_PREVIEW_EXTRACTION_FAILED_STDERR = 'Video preview extraction failed, stderr:';
/** @const {string} Prefix when the video preview ffmpeg run errors. */
export const LOG_VIDEO_PREVIEW_FFMPEG_ERROR = 'Video preview ffmpeg error:';
/** @const {string} Logged when waveform extraction fails because no audio was decoded. */
export const LOG_WAVEFORM_EXTRACTION_FAILED_NO_AUDIO_DECODED = 'Waveform extraction failed: no audio decoded';
/** @const {string} Prefix when a waveform segment fails with a code. */
export const LOG_WAVEFORM_SEGMENT_FAILED_WITH_CODE = 'Waveform segment failed with code:';
/** @const {string} Logged when Web Audio is unavailable and audio playback is disabled. */
export const LOG_WEB_AUDIO_IS_NOT_AVAILABLE_AUDIO_PLAYBACK_DISABLED = 'Web Audio is not available, audio playback disabled';
/** @const {string} Logged when the batch queue drains and the when-done power action is armed. */
export const LOG_WHEN_DONE_QUEUE_DRAINED = 'When done: queue drained, scheduling action';
/** @const {string} Logged when a when-done power action is skipped because it is disabled. */
export const LOG_WHEN_DONE_SKIPPED_DISABLED = 'When done: skipped (disabled)';
/** @const {string} Prefix when a when-done power action is executed. */
export const LOG_WHEN_DONE_EXECUTING = 'When done: executing';
/** @const {string} Prefix when a when-done power action cannot run on the current platform. */
export const LOG_WHEN_DONE_UNSUPPORTED_PLATFORM = 'When done: unsupported platform';
/** @const {string} Prefix when setMonitoringEnabled is invoked. */
export const LOG_SET_MONITORING_ENABLED = 'setMonitoringEnabled:';
export const LOG_SET_TELEMETRY_ENABLED = 'setTelemetryEnabled:';
/** @const {string} Prefix when setMcpEnabled is invoked. */
export const LOG_SET_MCP_ENABLED = 'setMcpEnabled:';
/** @const {string} Prefix when setMcpPort is invoked. */
export const LOG_SET_MCP_PORT = 'setMcpPort:';
/** @const {string} Logged when setMcpToken is invoked (the token value is never logged). */
export const LOG_SET_MCP_TOKEN = 'setMcpToken';
/** @const {string} Prefix when spawning a when-done power command fails. */
export const LOG_WHEN_DONE_SPAWN_FAILED = 'When done: spawn failed';
/** @const {string} Logged when windowClose is invoked. */
export const LOG_WINDOW_CLOSE_CALLED = 'windowClose called';
/** @const {string} Logged when windowCloseConfirmed is invoked. */
export const LOG_WINDOW_CONFIRM_CLOSE_CALLED = 'windowCloseConfirmed called';
/** @const {string} Logged when a window close request is received from the main process. */
export const LOG_ON_WINDOW_CLOSE_REQUESTED = 'onWindowCloseRequested';
/** @const {string} Logged when windowMaximizeToggle is invoked. */
export const LOG_WINDOW_MAXIMIZE_TOGGLE_CALLED = 'windowMaximizeToggle called';
/** @const {string} Logged when windowMinimize is invoked. */
export const LOG_WINDOW_MINIMIZE_CALLED = 'windowMinimize called';
/** @const {string} Logged when windowSetAlwaysOnTop is invoked. */
export const LOG_WINDOW_SET_ALWAYS_ON_TOP_CALLED = 'windowSetAlwaysOnTop called';
/** @const {string} Logged when setLaunchAtLogin is invoked. */
export const LOG_SET_LAUNCH_AT_LOGIN_CALLED = 'setLaunchAtLogin called';
export const LOG_SET_DESKTOP_NOTIFICATIONS_ENABLED = 'setDesktopNotificationsEnabled:';
export const LOG_DESKTOP_NOTIFICATIONS_READ_FAILED = 'desktop notifications read failed';
export const LOG_DESKTOP_NOTIFICATIONS_PERSIST_FAILED = 'desktop notifications persist failed';
export const LOG_DESKTOP_NOTIFICATIONS_SYNC_FAILED = 'Failed to sync desktop notifications setting:';
export const LOG_IPC_NOTIFICATIONS_GET_SETTINGS = 'NOTIFICATIONS_GET_SETTINGS';
export const LOG_IPC_NOTIFICATIONS_SET_ENABLED = 'NOTIFICATIONS_SET_ENABLED:';
export const LOG_ON_NOTIFICATION_CLICKED = 'onNotificationClicked';
/** @const {string} Logged when wrapAsync is invoked. */
export const LOG_WRAP_ASYNC_CALLED = 'wrapAsync called';
/** @const {string} Prefix when wrapAsync catches an error. */
export const LOG_WRAP_ASYNC_CAUGHT = 'wrapAsync caught:';
/** @const {string} Logged when an update check is initiated. */
export const LOG_UPDATER_CHECKING = 'Checking for updates:';
/** @const {string} Logged when an update is available. */
export const LOG_UPDATER_AVAILABLE = 'Update available:';
/** @const {string} Logged when the app is up to date. */
export const LOG_UPDATER_NOT_AVAILABLE = 'App is up to date';
/** @const {string} Logged when an update download starts. */
export const LOG_UPDATER_DOWNLOADING = 'Downloading update:';
/** @const {string} Logged when an update download completes. */
export const LOG_UPDATER_DOWNLOADED = 'Update downloaded:';
/** @const {string} Logged when an update install is triggered. */
export const LOG_UPDATER_INSTALLING = 'Installing update:';
/** @const {string} Logged when an update operation fails. */
export const LOG_UPDATER_ERROR = 'Updater error:';
/** @const {string} Logged when the update download is cancelled. */
export const LOG_UPDATER_CANCELLED = 'Update download cancelled';
/** @const {string} Logged when the release notes page is opened. */
export const LOG_UPDATER_OPEN_RELEASE_NOTES = 'Opening release notes:';
/** @const {string} Prefix for IPC update check handler. */
export const LOG_IPC_CHECK_FOR_UPDATES = 'IPC check-for-updates:';
/** @const {string} Prefix for IPC download update handler. */
export const LOG_IPC_DOWNLOAD_UPDATE = 'IPC download-update:';
/** @const {string} Prefix for IPC install update handler. */
export const LOG_IPC_INSTALL_UPDATE = 'IPC install-update:';
/** @const {string} Prefix for IPC cancel download handler. */
export const LOG_IPC_CANCEL_DOWNLOAD = 'IPC cancel-download:';
/** @const {string} Prefix for IPC schedule-install-on-restart handler. */
export const LOG_IPC_SCHEDULE_RESTART_INSTALL = 'IPC schedule-install-on-restart:';
/** @const {string} Prefix for IPC cancel-install-on-restart handler. */
export const LOG_IPC_CANCEL_RESTART_INSTALL = 'IPC cancel-install-on-restart:';
/** @const {string} Prefix for IPC get-pending-install handler. */
export const LOG_IPC_GET_PENDING_INSTALL = 'IPC get-pending-install:';
/** @const {string} Logged when an update install is scheduled for the next restart. */
export const LOG_UPDATER_SCHEDULED_RESTART_INSTALL = 'Update install scheduled for next restart:';
/** @const {string} Logged when a scheduled restart install is cancelled. */
export const LOG_UPDATER_CANCELLED_RESTART_INSTALL = 'Scheduled restart install cancelled:';
/** @const {string} Logged when a scheduled restart install is read at startup. */
export const LOG_UPDATER_READ_PENDING_INSTALL = 'Reading pending restart install:';
/** @const {string} Logged when a scheduled restart install is applied at startup. */
export const LOG_UPDATER_APPLYING_PENDING_INSTALL = 'Applying pending restart install:';
/** @const {string} Logged when a scheduled restart install is skipped (no pending marker). */
export const LOG_UPDATER_NO_PENDING_INSTALL = 'No pending restart install';
/** @const {string} Logged when a release asset name is not a plain file name and is dropped. */
export const LOG_UPDATER_REJECTED_ASSET = 'Rejected release asset name:';
/** @const {string} Logged when an install target is not an installer inside the update dir. */
export const LOG_UPDATER_REJECTED_INSTALLER = 'Rejected update installer path:';
/** @const {string} Logged when a download redirect is off-allowlist, non-https, or over budget. */
export const LOG_UPDATER_REJECTED_REDIRECT = 'Rejected update download redirect:';
/** @const {string} Logged when a download ends before its Content-Length. */
export const LOG_UPDATER_INCOMPLETE_DOWNLOAD = 'Update download incomplete:';
/** @const {string} Logged when a downloaded asset fails its published digest. */
export const LOG_UPDATER_CHECKSUM_MISMATCH = 'Update checksum mismatch:';
/** @const {string} Logged when a release payload does not match the shape the updater needs. */
export const LOG_UPDATER_BAD_RELEASE = 'Unusable release payload:';
/** @const {string} Logged when a pending marker cannot be applied and is skipped. */
export const LOG_UPDATER_REJECTED_PENDING = 'Refusing pending install:';
/** @const {string} Logged when a GitHub API request exceeds its timeout. */
export const LOG_UPDATER_CHECK_TIMEOUT = 'GitHub API request timed out';
/** @const {string} Logged when monitoring initialization begins. */
export const LOG_MONITORING_INITIALIZING = 'Initializing monitoring provider:';
/** @const {string} Prefix when monitoring initialization fails. */
export const LOG_MONITORING_INIT_FAILED = 'Monitoring init failed:';
/** @const {string} Logged when a monitoring provider becomes active. */
export const LOG_MONITORING_PROVIDER_ACTIVE = 'Monitoring provider active:';
/** @const {string} Prefix when monitoring consent is toggled. */
export const LOG_MONITORING_SET_ENABLED = 'Monitoring set enabled:';
/** @const {string} Prefix when a monitoring capture call fails. */
export const LOG_MONITORING_CAPTURE_FAILED = 'Monitoring capture failed:';
/** @const {string} Prefix when closing the monitoring backend fails. */
export const LOG_MONITORING_CLOSE_FAILED = 'Monitoring close failed:';
/** @const {string} Prefix when reading the stored monitoring consent fails. */
export const LOG_FAILED_TO_READ_STORED_MONITORING_CONSENT = 'Failed to read stored monitoring consent:';
/** @const {string} Prefix when persisting monitoring consent fails. */
export const LOG_FAILED_TO_PERSIST_MONITORING_CONSENT = 'Failed to persist monitoring consent:';
/** @const {string} Logged when the MONITORING_GET_STATE IPC message is received. */
export const LOG_IPC_MONITORING_GET_STATE = 'MONITORING_GET_STATE called';
/** @const {string} Prefix when the MONITORING_SET_ENABLED IPC message is received. */
export const LOG_IPC_MONITORING_SET_ENABLED = 'MONITORING_SET_ENABLED:';
/** @const {string} Prefix when an uncaught exception reaches the process handler. */
export const LOG_MONITORING_UNCAUGHT_EXCEPTION = 'Uncaught exception:';
/** @const {string} Prefix when an unhandled rejection reaches the process handler. */
export const LOG_MONITORING_UNHANDLED_REJECTION = 'Unhandled rejection:';
/** @const {string} Prefix when a renderer process dies unexpectedly. */
export const LOG_MONITORING_RENDER_PROCESS_GONE = 'Renderer process gone:';
/** @const {string} Prefix when a child process dies unexpectedly. */
export const LOG_MONITORING_CHILD_PROCESS_GONE = 'Child process gone:';
/** @const {string} Logged when analytics initialization begins. */
export const LOG_ANALYTICS_INITIALIZING = 'Initializing analytics provider:';
/** @const {string} Prefix when analytics initialization fails. */
export const LOG_ANALYTICS_INIT_FAILED = 'Analytics init failed:';
/** @const {string} Logged when an analytics provider becomes active. */
export const LOG_ANALYTICS_PROVIDER_ACTIVE = 'Analytics provider active:';
/** @const {string} Prefix when analytics consent is toggled. */
export const LOG_ANALYTICS_SET_ENABLED = 'Analytics set enabled:';
/** @const {string} Prefix when an analytics track call fails. */
export const LOG_ANALYTICS_TRACK_FAILED = 'Analytics track failed:';
export const LOG_ANALYTICS_EXCEPTION_CAPTURE_FAILED = 'Analytics exception capture failed:';
/** @const {string} Prefix when flushing the analytics backend fails. */
export const LOG_ANALYTICS_FLUSH_FAILED = 'Analytics flush failed:';
/** @const {string} Prefix when closing the analytics backend fails. */
export const LOG_ANALYTICS_CLOSE_FAILED = 'Analytics close failed:';
/** @const {string} Logged when the ANALYTICS_GET_STATE IPC message is received. */
export const LOG_IPC_ANALYTICS_GET_STATE = 'ANALYTICS_GET_STATE called';
/** @const {string} Prefix when the ANALYTICS_SET_ENABLED IPC message is received. */
export const LOG_IPC_ANALYTICS_SET_ENABLED = 'ANALYTICS_SET_ENABLED:';
/** @const {string} Prefix when the ANALYTICS_TRACK_EVENT IPC message is received. */
export const LOG_IPC_ANALYTICS_TRACK_EVENT = 'ANALYTICS_TRACK_EVENT:';
export const LOG_IPC_ANALYTICS_CAPTURE_EXCEPTION = 'ANALYTICS_CAPTURE_EXCEPTION:';
/** @const {string} Prefix when reading the stored analytics consent fails. */
export const LOG_FAILED_TO_READ_STORED_ANALYTICS_CONSENT = 'Failed to read stored analytics consent:';
/** @const {string} Prefix when persisting analytics consent fails. */
export const LOG_FAILED_TO_PERSIST_ANALYTICS_CONSENT = 'Failed to persist analytics consent:';
/** @const {string} Prefix when reading the stored MCP server settings fails. */
export const LOG_FAILED_TO_READ_STORED_MCP_SETTINGS = 'Failed to read stored MCP settings:';
/** @const {string} Prefix when persisting the MCP server settings fails. */
export const LOG_FAILED_TO_PERSIST_MCP_SETTINGS = 'Failed to persist MCP settings:';
/** @const {string} Logged when the MCP_SETTINGS_GET IPC message is received. */
export const LOG_IPC_MCP_SETTINGS_GET = 'MCP_SETTINGS_GET called';
/** @const {string} Prefix when the MCP_SETTINGS_SET IPC message is received. */
export const LOG_IPC_MCP_SETTINGS_SET = 'MCP_SETTINGS_SET:';
/** @const {string} Prefix when reading the stored global output folder fails. */
export const LOG_FAILED_TO_READ_STORED_OUTPUT_FOLDER = 'Failed to read stored output folder:';
/** @const {string} Prefix when persisting the global output folder fails. */
export const LOG_FAILED_TO_PERSIST_OUTPUT_FOLDER = 'Failed to persist output folder:';
/** @const {string} Logged when the OUTPUT_FOLDER_GET IPC message is received. */
export const LOG_IPC_OUTPUT_FOLDER_GET = 'OUTPUT_FOLDER_GET called';
/** @const {string} Logged when the OUTPUT_FOLDER_DEFAULT IPC message is received. */
export const LOG_IPC_OUTPUT_FOLDER_DEFAULT = 'OUTPUT_FOLDER_DEFAULT called';
/** @const {string} Prefix when the OUTPUT_FOLDER_SET IPC message is received. */
export const LOG_IPC_OUTPUT_FOLDER_SET = 'OUTPUT_FOLDER_SET:';
/** @const {string} Logged when the renderer requests the global output folder. */
export const LOG_OUTPUT_FOLDER_GET_CALLED = 'outputFolderGet called';
/** @const {string} Logged when the renderer requests the OS default output folder. */
export const LOG_OUTPUT_FOLDER_DEFAULT_CALLED = 'getDefaultOutputFolder called';
/** @const {string} Logged when the renderer changes the global output folder. */
export const LOG_OUTPUT_FOLDER_SET_CALLED = 'setOutputFolder called:';
/** @const {string} Prefix when the embedded MCP HTTP server starts listening. */
export const LOG_MCP_HTTP_STARTED = 'MCP HTTP server listening on';
/** @const {string} Prefix when the embedded MCP HTTP server fails to start. */
export const LOG_MCP_HTTP_START_FAILED = 'MCP HTTP server failed to start:';
/** @const {string} Prefix when the embedded MCP HTTP server is stopped. */
export const LOG_MCP_HTTP_STOPPED = 'MCP HTTP server stopped';
/** @const {string} Prefix when an HTTP request is rejected (origin/auth/method/path). */
export const LOG_MCP_HTTP_REJECTED = 'MCP HTTP request rejected:';
/** @const {string} Prefix when a GUI-parity MCP tool call fails internally. */
export const LOG_MCP_GUI_TOOL_ERROR = 'MCP GUI tool error:';
/** @const {string} Prefix when the embedded (Phase 2) MCP server is starting. */
export const LOG_MCP_EMBEDDED_STARTING = 'Starting embedded MCP server:';
/** @const {string} Prefix when the embedded MCP server(s) fail to start. */
export const LOG_MCP_EMBEDDED_START_FAILED = 'Embedded MCP server failed:';
/** @const {string} Logged when the embedded MCP server stays off per settings. */
export const LOG_MCP_EMBEDDED_DISABLED = 'Embedded MCP server is disabled in settings';
/** @const {string} Logged when the renderer requests the stored MCP settings. */
export const LOG_IPC_MCP_GET_SETTINGS = 'mcpGetSettings called';
/** @const {string} Prefix when the renderer updates the MCP settings. */
export const LOG_IPC_MCP_SET_SETTINGS = 'mcpSetSettings:';
/** @const {string} Prefix when an in-app MCP App view calls a tool. */
export const LOG_IPC_MCP_UI_CALL_TOOL = 'mcpUiCallTool:';
/** @const {string} Logged when the renderer requests the stored AI provider settings. */
export const LOG_IPC_AI_GET_SETTINGS = 'aiGetSettings called';
/** @const {string} Prefix when the renderer updates the AI provider settings. */
export const LOG_IPC_AI_SET_SETTINGS = 'aiSetSettings:';
/** @const {string} Prefix when the renderer tests AI provider connectivity. */
export const LOG_IPC_AI_CONNECT_TEST = 'aiConnectTest:';
/** @const {string} Logged when the renderer requests the provider model list. */
export const LOG_IPC_AI_LIST_MODELS = 'aiListModels:';
/** @const {string} Prefix when the AI provider connection test fails. */
export const LOG_AI_CONNECT_TEST_FAILED = 'AI connect test failed:';
/** @const {string} Prefix when the provider model list cannot be fetched. */
export const LOG_AI_MODEL_LIST_FAILED = 'AI model list failed:';
/** @const {string} Logged when a remux/demux job is added to the mux queue. */
export const LOG_MUX_QUEUE_JOB_ADDED = 'Mux queue job added:';
/** @const {string} Logged when a remux/demux job is removed from the mux queue. */
export const LOG_MUX_QUEUE_JOB_REMOVED = 'Mux queue job removed:';
/** @const {string} Logged when a mux queue job changes status. */
export const LOG_MUX_QUEUE_JOB_STATUS_CHANGE = 'Mux queue job status change:';
/** @const {string} Logged when a mux queue job completes successfully. */
export const LOG_MUX_QUEUE_JOB_COMPLETED = 'Mux queue job completed:';
/** @const {string} Logged when a mux queue job fails. */
export const LOG_MUX_QUEUE_JOB_FAILED = 'Mux queue job failed:';
/** @const {string} Logged when the mux queue starts processing jobs. */
export const LOG_MUX_QUEUE_START = 'muxQueue start:';
/** @const {string} Logged when the mux queue is paused. */
export const LOG_MUX_QUEUE_PAUSE = 'muxQueue pause:';
/** @const {string} Logged when the mux queue is resumed. */
export const LOG_MUX_QUEUE_RESUME = 'muxQueue resume:';
/** @const {string} Logged when the mux queue concurrency cap changes. */
export const LOG_MUX_QUEUE_SET_CONCURRENCY = 'muxQueue setConcurrency:';
/** @const {string} Logged when a mux queue job is reordered. */
export const LOG_MUX_QUEUE_MOVE_TO = 'muxQueue moveJobTo:';
/** @const {string} Logged when a mux queue job reorder is skipped. */
export const LOG_MUX_QUEUE_MOVE_SKIPPED = 'muxQueue moveJobTo skipped: not queued:';
/** @const {string} Logged when a mux queue job reorder target is not finite. */
export const LOG_MUX_QUEUE_MOVE_REJECTED_NON_FINITE = 'muxQueue moveJobTo rejected: non-finite target index:';
/** @const {string} Logged when the mux queue is cleared by cancel-all. */
export const LOG_MUX_QUEUE_CANCELLED = 'Mux queue cancelled';
/** @const {string} Logged when the mux queue drains after real completions. */
export const LOG_MUX_QUEUE_DRAINED = 'Mux queue drained';
/** @const {string} Logged when completed mux queue jobs are removed. */
export const LOG_MUX_QUEUE_CLEAR_COMPLETED = 'muxQueue clearCompleted:';
/** @const {string} Logged when the mux queue state is restored from disk. */
export const LOG_MUX_QUEUE_STATE_RESTORED = 'Restored mux queue state:';
/** @const {string} Logged when the mux queue state is written to disk. */
export const LOG_MUX_QUEUE_STATE_SAVED = 'Saved mux queue state:';
/** @const {string} Logged when the mux queue state is cleared from disk. */
export const LOG_MUX_QUEUE_STATE_CLEARED = 'Cleared mux queue state';
/** @const {string} Logged with the number of jobs currently in the mux queue. */
export const LOG_MUX_QUEUE_SIZE = 'Mux queue size:';
/** @const {string} Logged when a mux runner starts a target. */
export const LOG_MUX_RUNNER_TARGET_STARTED = 'Mux runner target started:';
/** @const {string} Logged when a mux runner completes a target. */
export const LOG_MUX_RUNNER_TARGET_COMPLETED = 'Mux runner target completed:';
/** @const {string} Logged when a mux runner target fails. */
export const LOG_MUX_RUNNER_TARGET_FAILED = 'Mux runner target failed:';
/** @const {string} Logged when the renderer requests a mux queue add. */
export const LOG_IPC_MUX_QUEUE_ADD = 'muxQueueAdd called';
/** @const {string} Logged when the renderer requests a mux queue remove. */
export const LOG_IPC_MUX_QUEUE_REMOVE = 'muxQueueRemove called';
/** @const {string} Logged when the renderer requests the mux queue listing. */
export const LOG_IPC_MUX_QUEUE_LIST = 'muxQueueList called';
/** @const {string} Logged when the renderer requests the mux queue state. */
export const LOG_IPC_MUX_QUEUE_GET_STATE = 'muxQueueGetState called';
/** @const {string} Logged when the renderer requests the mux queue to start. */
export const LOG_IPC_MUX_QUEUE_START_CALLED = 'muxQueueStart called';
/** @const {string} Logged when the renderer requests the mux queue to pause. */
export const LOG_IPC_MUX_QUEUE_PAUSE_CALLED = 'muxQueuePause called';
/** @const {string} Logged when the renderer requests the mux queue to resume. */
export const LOG_IPC_MUX_QUEUE_RESUME_CALLED = 'muxQueueResume called';
/** @const {string} Logged when the renderer requests a mux queue cancel-all. */
export const LOG_IPC_MUX_QUEUE_CANCEL_ALL_CALLED = 'muxQueueCancelAll called';
/** @const {string} Logged when the renderer requests completed mux jobs be cleared. */
export const LOG_IPC_MUX_QUEUE_CLEAR_COMPLETED_CALLED = 'muxQueueClearCompleted called';
/** @const {string} Logged when the renderer requests a mux concurrency change. */
export const LOG_IPC_MUX_QUEUE_SET_CONCURRENCY = 'muxQueueSetConcurrency called';
/** @const {string} Logged when the renderer requests a mux queue reorder. */
export const LOG_IPC_MUX_QUEUE_MOVE_TO = 'muxQueueMoveTo called';
/** @const {string} Logged when a remux is added to the mux queue. */
export const LOG_REMUX_ENQUEUE = 'enqueueRemux:';
/** @const {string} Logged when a demux is added to the mux queue. */
export const LOG_DEMUX_ENQUEUE = 'enqueueDemux:';
/** @const {string} Logged when the preload forwards a mux queue job-added event. */
export const LOG_ON_MUX_QUEUE_ADDED = 'onMuxQueueAdded:';
/** @const {string} Logged when the preload forwards a mux queue job-removed event. */
export const LOG_ON_MUX_QUEUE_REMOVED = 'onMuxQueueRemoved:';
/** @const {string} Logged when the preload forwards a mux queue status change. */
export const LOG_ON_MUX_QUEUE_STATUS_CHANGE = 'onMuxQueueStatusChange:';
/** @const {string} Logged when the preload forwards a mux queue cancelled event. */
export const LOG_ON_MUX_QUEUE_CANCELLED = 'onMuxQueueCancelled';
/** @const {string} Logged when the preload forwards a mux queue reorder event. */
export const LOG_ON_MUX_QUEUE_MOVED = 'onMuxQueueMoved:';
/** @const {string} Logged when the renderer asks main to open the detached Logs window. */
export const LOG_LOGS_WINDOW_OPEN = 'logsWindowOpen:';
/** @const {string} Logged when the renderer requests the buffered log history. */
export const LOG_LOGS_GET_HISTORY = 'logsGetHistory:';
/** @const {string} Logged when the renderer publishes log entries to the main-process hub. */
export const LOG_LOGS_PUBLISH = 'logsPublishEntries:';
/** @const {string} Logged when the renderer asks main to clear the shared log history. */
export const LOG_LOGS_CLEAR = 'logsClear:';
export const LOG_HISTORY_STORE_CORRUPT = 'Operation history store is unreadable:';
export const LOG_HISTORY_STORE_RECOVERED = 'Operation history recovered from backup';
export const LOG_HISTORY_THUMBNAIL_FAILED = 'Operation history thumbnail failed:';
export const LOG_HISTORY_RECORD_FAILED = 'Failed to record operation history:';
export const LOG_IPC_HISTORY_LIST = 'historyList called';
export const LOG_IPC_HISTORY_GET_THUMBNAIL = 'historyGetThumbnail called';
export const LOG_IPC_HISTORY_CLEAR = 'historyClear called';
export const LOG_IPC_HISTORY_REMOVE = 'historyRemove called';

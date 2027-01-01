import { z } from 'zod';

const overlayLayoutItemBaseSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  size: z.number(),
  width: z.number().optional(),
  height: z.number().optional(),
  color: z.string(),
  visible: z.boolean(),
  show_label: z.boolean().optional(),
  show_unit: z.boolean().optional(),
  background: z.boolean().optional(),
  text_align: z.enum(['left', 'center', 'right']).optional(),
  name: z.string().optional(),
  group_name: z.string().optional(),
  parent_group_name: z.string().optional(),
});

const overlayMetricWidgetSchema = overlayLayoutItemBaseSchema.extend({
  type: z.literal('widget').optional(),
  metric: z.string(),
  variant: z.enum(['value', 'gauge', 'speedometer', 'arc', 'radial', 'digital', 'compass', 'bar', 'chart', 'asi']).optional(),
  value_prefix: z.string().optional(),
  value_align: z.enum(['left', 'center', 'right']).optional(),
  click_action: z.enum(['none', 'cycle_metric']).nullable().optional(),
  long_press_action: z.enum(['none', 'cycle_metric']).nullable().optional(),
});

const overlayTextItemSchema = overlayLayoutItemBaseSchema.extend({ type: z.literal('text'), content: z.string() });
const overlayIconItemSchema = overlayLayoutItemBaseSchema.extend({ type: z.literal('icon'), icon: z.string() });
const overlayPipItemSchema = overlayLayoutItemBaseSchema.extend({
  type: z.literal('pip'),
  action: z.literal('switch_video').nullable(),
  source: z.string().nullable(),
  apply_offset: z.boolean().optional(),
});

export const overlayWidgetSchema = z.union([
  overlayMetricWidgetSchema,
  overlayTextItemSchema,
  overlayIconItemSchema,
  overlayPipItemSchema,
]);

export const kartingSessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  folder: z.string(),
  run_at: z.string().nullable(),
  track: z.string().nullable(),
  video_path: z.string().nullable(),
  youtube_source_url: z.string().nullable(),
  main_video_source: z.enum(['auto', 'session', 'youtube']).nullable(),
  layout_id: z.string(),
  overlay_layout: z.array(overlayWidgetSchema),
  gpx_offset_seconds: z.number(),
  duration_seconds: z.number().nullable(),
  osv_paths: z.array(z.string()),
  csv_path: z.string().nullable(),
  gpx_path: z.string().nullable(),
  video_url: z.string().nullable(),
  output_url: z.string().nullable(),
  render_status: z.enum(['ready', 'queued', 'processing', 'completed', 'failed', 'cancelled']),
  render_progress: z.number(),
  render_message: z.string().nullable(),
  youtube_status: z.enum(['not_uploaded', 'queued', 'uploading', 'uploaded', 'failed', 'cancelled']),
  youtube_video_id: z.string().nullable(),
  youtube_title: z.string().nullable(),
  youtube_error: z.string().nullable(),
  youtube_progress: z.number(),
  created_at: z.string().nullable(),
  ready_to_render: z.boolean(),
});

export const candidatesSchema = z.object({
  videos: z.array(z.object({ path: z.string(), name: z.string() })),
  osvs: z.array(z.object({ path: z.string(), name: z.string() })),
  csvs: z.array(z.object({ path: z.string(), name: z.string() })),
  gpxs: z.array(z.object({ path: z.string(), name: z.string() })),
});

export const mediaVideoSchema = z.object({
  path: z.string(),
  name: z.string(),
  size: z.number().nullable(),
  modified_at: z.string(),
  local_exists: z.boolean(),
  in_use: z.boolean(),
  upload: z.object({
    id: z.string(),
    status: z.enum(['queued', 'uploading', 'uploaded', 'failed', 'deleted']),
    progress: z.number(),
    video_id: z.string().nullable(),
    error: z.string().nullable(),
  }).nullable(),
});

export const appVersionSchema = z.object({
  version: z.string(),
  build_date: z.string(),
  build_number: z.number(),
  release_notes_url: z.string().nullable().optional(),
});

export const telemetryPointSchema = z.object({
  timestamp: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  elevation: z.number().nullable(),
  values: z.record(z.string(), z.union([z.number(), z.string()])),
});

export const globalOverlayLayoutSchema = z.object({
  layout_id: z.string(),
  overlay_layout: z.array(overlayWidgetSchema),
  main_video_source: z.enum(['auto', 'session', 'youtube']),
});

const emailResponseSchema = z.object({ email: z.string() });
const okResponseSchema = z.object({ ok: z.boolean() });
const youtubeUploadResponseSchema = z.object({ id: z.string(), status: z.string() });
const overlayLayoutsResponseSchema = z.object({ layouts: z.array(z.object({ id: z.string(), name: z.string() })) });
const telemetryResponseSchema = z.object({
  start_time: z.string().nullable(),
  points: z.array(telemetryPointSchema),
  gpx_offset_seconds: z.number(),
});
const youtubeSourceTitleSchema = z.object({ title: z.string().nullable() });
const youtubeStatusSchema = z.object({ connected: z.boolean(), channel: z.string().nullable() });
const youtubeAuthorizeSchema = z.object({ url: z.string() });
const youtubeCookiesResponseSchema = z.object({ saved: z.boolean() });
const emptyResponseSchema = z.undefined();

export type KartingSession = z.infer<typeof kartingSessionSchema>;
export type OverlayMetricWidget = z.infer<typeof overlayMetricWidgetSchema>;
export type OverlayTextItem = z.infer<typeof overlayTextItemSchema>;
export type OverlayIconItem = z.infer<typeof overlayIconItemSchema>;
export type OverlayPipItem = z.infer<typeof overlayPipItemSchema>;
export type OverlayWidget = OverlayMetricWidget | OverlayTextItem | OverlayIconItem | OverlayPipItem;
export type Candidates = z.infer<typeof candidatesSchema>;
export type MediaVideo = z.infer<typeof mediaVideoSchema>;
export type AppVersion = z.infer<typeof appVersionSchema>;
export type TelemetryPoint = z.infer<typeof telemetryPointSchema>;
export type GlobalOverlayLayout = z.infer<typeof globalOverlayLayoutSchema>;

async function request<S extends z.ZodType>(path: string, schema: S, init?: RequestInit): Promise<z.infer<S>> {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Erreur ${response.status}`);
  }
  if (response.status === 204) return schema.parse(undefined);
  return schema.parse(await response.json());
}

async function uploadCsv(files: File[]): Promise<KartingSession> {
  const form = new FormData();
  for (const file of files) {
    if (!/\.(csv|gpx|osv)$/i.test(file.name)) continue;
    form.append('files', file);
    form.append('relative_paths', file.webkitRelativePath || file.name);
  }
  const response = await fetch('/api/import/csv', { method: 'POST', credentials: 'same-origin', body: form });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Erreur ${response.status}`);
  }
  return kartingSessionSchema.parse(await response.json());
}

async function uploadYoutubeCookies(file: File): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch('/api/youtube/download-cookies', { method: 'POST', credentials: 'same-origin', body: form });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Erreur ${response.status}`);
  }
  youtubeCookiesResponseSchema.parse(await response.json());
}

export const api = {
  version: () => request('/api/version', appVersionSchema, { cache: 'no-store' }),
  me: () => request('/api/auth/me', emailResponseSchema),
  login: (email: string, password: string) => request('/api/auth/login', emailResponseSchema, { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => request('/api/auth/logout', okResponseSchema, { method: 'POST' }),
  sessions: () => request('/api/sessions', z.array(kartingSessionSchema)),
  mediaVideos: () => request('/api/media/videos', z.array(mediaVideoSchema)),
  deleteMediaVideo: (path: string) => request('/api/media/videos', emptyResponseSchema, { method: 'DELETE', body: JSON.stringify({ path }) }),
  deleteYouTubeVideo: (uploadId: string) => request(`/api/media/youtube-uploads/${encodeURIComponent(uploadId)}`, emptyResponseSchema, { method: 'DELETE' }),
  uploadMediaVideo: (data: { path: string; title: string; description: string; privacy: string }) =>
    request('/api/media/youtube-uploads', youtubeUploadResponseSchema, { method: 'POST', body: JSON.stringify(data) }),
  deleteSession: (id: string) => request(`/api/sessions/${id}`, emptyResponseSchema, { method: 'DELETE' }),
  importCsv: uploadCsv,
  candidates: (id: string): Promise<Candidates> => request(`/api/sessions/${id}/candidates`, candidatesSchema),
  sources: (id: string, data: { video_path?: string | null; osv_paths?: string[]; csv_path?: string | null; gpx_path?: string | null }) =>
    request(`/api/sessions/${id}/sources`, kartingSessionSchema, { method: 'PATCH', body: JSON.stringify(data) }),
  sessionDetails: (id: string, data: { run_at: string | null; track: string | null }) =>
    request(`/api/sessions/${id}/details`, kartingSessionSchema, { method: 'PATCH', body: JSON.stringify(data) }),
  render: (id: string, data?: { publish_to_youtube: boolean; title?: string; description?: string; privacy?: string }) =>
    request(`/api/sessions/${id}/render`, kartingSessionSchema, { method: 'POST', body: JSON.stringify(data ?? { publish_to_youtube: false }) }),
  cancelRender: (id: string) => request(`/api/sessions/${id}/render`, kartingSessionSchema, { method: 'DELETE' }),
  overlayLayouts: () => request('/api/overlay/layouts', overlayLayoutsResponseSchema),
  globalOverlayLayout: () => request('/api/overlay/layout/default', globalOverlayLayoutSchema),
  saveGlobalOverlayLayout: (data: GlobalOverlayLayout) => request('/api/overlay/layout/default', globalOverlayLayoutSchema, { method: 'PUT', body: JSON.stringify(data) }),
  telemetry: (id: string) => request(`/api/sessions/${id}/telemetry`, telemetryResponseSchema),
  videoOverlay: (id: string, data: { youtube_source_url: string | null; main_video_source?: KartingSession['main_video_source']; layout_id?: string | null; overlay_layout?: OverlayWidget[] | null; gpx_offset_seconds: number }) =>
    request(`/api/sessions/${id}/video-overlay`, kartingSessionSchema, { method: 'PATCH', body: JSON.stringify(data) }),
  youtubeSourceTitle: (id: string) => request(`/api/sessions/${id}/youtube-source-title`, youtubeSourceTitleSchema),
  youtube: () => request('/api/youtube/status', youtubeStatusSchema),
  youtubeAuthorize: () => request('/api/youtube/authorize', youtubeAuthorizeSchema),
  youtubeCookies: uploadYoutubeCookies,
  upload: (id: string, data: { title: string; description: string; privacy: string }) =>
    request(`/api/sessions/${id}/youtube`, kartingSessionSchema, { method: 'POST', body: JSON.stringify(data) }),
  cancelUpload: (id: string) => request(`/api/sessions/${id}/youtube`, kartingSessionSchema, { method: 'DELETE' }),
};

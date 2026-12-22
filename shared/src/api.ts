/** Request and response shapes of the non-sync API endpoints. */
import { z } from 'zod';
import {
  calendarColorSchema,
  clientIdSchema,
  eventSchema,
  idSchema,
  PUSH_BATCH_MAX,
} from './schemas';

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(PASSWORD_MAX),
  newPassword: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
});
export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;

export const attachmentSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(255),
  size: z.number().int().min(0),
  contentType: z.string(),
  createdAt: z.number().int(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

export const attachmentsResponseSchema = z.object({ attachments: z.array(attachmentSchema) });
export type AttachmentsResponse = z.infer<typeof attachmentsResponseSchema>;

export const publicListSchema = z.object({
  id: idSchema,
  name: z.string(),
  ownerEmail: z.string(),
});
export type PublicList = z.infer<typeof publicListSchema>;

/** Public lists of other users (FR-34). */
export const publicListsResponseSchema = z.object({ lists: z.array(publicListSchema) });
export type PublicListsResponse = z.infer<typeof publicListsResponseSchema>;

export const publicTodoSchema = z.object({
  id: idSchema,
  title: z.string(),
  notes: z.string(),
  done: z.boolean(),
  completedAt: z.number().int().nullable(),
  dueAt: z.number().int().nullable(),
  priority: z.number().int().min(0).max(3),
  orderKey: z.string(),
  attachments: z.array(attachmentSchema),
});
export type PublicTodo = z.infer<typeof publicTodoSchema>;

/** One public list with its tasks (FR-33). */
export const publicListResponseSchema = z.object({
  list: publicListSchema,
  todos: z.array(publicTodoSchema),
});
export type PublicListResponse = z.infer<typeof publicListResponseSchema>;

export const configResponseSchema = z.object({ maxAttachmentBytes: z.number().int().min(1) });
export type ConfigResponse = z.infer<typeof configResponseSchema>;

/** What `PushSubscription.toJSON()` gives (FR-60). */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url().max(2048).startsWith('https://'),
  keys: z.object({ p256dh: z.string().min(1).max(512), auth: z.string().min(1).max(512) }),
});
export type PushSubscriptionBody = z.infer<typeof pushSubscriptionSchema>;

export const pushUnsubscribeSchema = z.object({ endpoint: z.string().min(1).max(2048) });

/** What ntfy accepts as a topic name: 1 to 64 letters, digits, `-` or `_`. */
export const ntfyTopicSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
export const ntfyTopicBodySchema = z.object({ topic: ntfyTopicSchema });

/** `url` is the ntfy server to subscribe to; `enabled` is false when the server has none. */
export const ntfyStatusSchema = z.object({
  enabled: z.boolean(),
  url: z.string().nullable(),
  topic: z.string().nullable(),
});
export type NtfyStatus = z.infer<typeof ntfyStatusSchema>;

export const roleSchema = z.enum(['admin', 'user']);
export type Role = z.infer<typeof roleSchema>;

export const meResponseSchema = z.object({
  id: idSchema,
  email: z.string(),
  role: roleSchema,
});
export type MeResponse = z.infer<typeof meResponseSchema>;

export const adminUsersResponseSchema = z.object({
  users: z.array(
    meResponseSchema.extend({
      createdAt: z.number().int(),
      /** True after an admin reset, until the user logs in again. */
      passwordReset: z.boolean(),
      /** Heard from the server recently (see ONLINE_WINDOW_SECONDS). */
      online: z.boolean(),
      /** Epoch ms of the last authenticated request, or null if never. */
      lastSeenAt: z.number().int().nullable(),
    }),
  ),
});
export type AdminUsersResponse = z.infer<typeof adminUsersResponseSchema>;

/**
 * Push body checked loosely: each operation only needs an `opId`, so one bad
 * operation can be rejected on its own without failing the whole batch.
 */
export const pushEnvelopeSchema = z.object({
  clientId: clientIdSchema,
  ops: z
    .array(z.looseObject({ opId: idSchema }))
    .min(1)
    .max(PUSH_BATCH_MAX),
});
export type PushEnvelope = z.infer<typeof pushEnvelopeSchema>;

/** A public note of another user (docs/notes/PRD.md FR-95). */
export const publicNoteSchema = z.object({
  id: idSchema,
  text: z.string(),
  ownerEmail: z.string(),
  updatedAt: z.number().int(),
});
export type PublicNote = z.infer<typeof publicNoteSchema>;

export const publicNotesResponseSchema = z.object({ notes: z.array(publicNoteSchema) });
export type PublicNotesResponse = z.infer<typeof publicNotesResponseSchema>;

/** The public calendars of other users with their events, read-only (docs/calendar FR-242). */
export const publicCalendarsResponseSchema = z.object({
  calendars: z.array(
    z.object({
      id: idSchema,
      name: z.string(),
      color: calendarColorSchema,
      ownerEmail: z.string(),
      events: z.array(
        eventSchema.omit({ fieldHlc: true, createdAt: true, updatedAt: true, deletedAt: true }),
      ),
    }),
  ),
});
export type PublicCalendarsResponse = z.infer<typeof publicCalendarsResponseSchema>;

// ---------------------------------------------------------------------------
// Backup (docs/backup/PRD.md)
// ---------------------------------------------------------------------------

export const BACKUP_FREQUENCIES = ['day', 'week', 'month'] as const;
export const backupFrequencySchema = z.enum(BACKUP_FREQUENCIES);
export type BackupFrequency = z.infer<typeof backupFrequencySchema>;
export const BACKUP_KEEP_MIN = 1;
export const BACKUP_KEEP_MAX = 100;
export const BACKUP_KEEP_DEFAULT = 3;

/** What the administrator sets (FR-232 – FR-234). */
export const backupSettingsSchema = z.strictObject({
  enabled: z.boolean(),
  frequency: backupFrequencySchema,
  keep: z.number().int().min(BACKUP_KEEP_MIN).max(BACKUP_KEEP_MAX),
});
export type BackupSettings = z.infer<typeof backupSettingsSchema>;

export const backupFileSchema = z.object({
  name: z.string(),
  size: z.number().int().min(0),
  createdAt: z.number().int(),
});

/** The settings plus what the server knows: folder, last and next backup, the list (FR-239). */
export const backupStatusSchema = backupSettingsSchema.extend({
  dir: z.string(),
  writable: z.boolean(),
  running: z.boolean(),
  lastAt: z.number().int().nullable(),
  nextAt: z.number().int().nullable(),
  lastError: z.string().nullable(),
  backups: z.array(backupFileSchema),
});
export type BackupStatus = z.infer<typeof backupStatusSchema>;

/** The public plans of other users with their activities, read-only (FR-266). */
export const publicPlansResponseSchema = z.object({
  plans: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      ownerEmail: z.string(),
      activities: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          start: z.string(),
          days: z.number(),
          dependsOn: z.array(z.string()),
          done: z.boolean(),
          parentId: z.string().nullable(),
          orderKey: z.string(),
        }),
      ),
    }),
  ),
});
export type PublicPlansResponse = z.infer<typeof publicPlansResponseSchema>;

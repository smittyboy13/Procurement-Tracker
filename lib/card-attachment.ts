import type { AttachmentMeta } from "./types";

export const CARD_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export type CardAttachmentBlob = AttachmentMeta & {
  data: Buffer;
};
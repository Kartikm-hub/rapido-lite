import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { nanoid } from 'nanoid';

const here = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(here, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 10) || '.bin';
    cb(null, `licence-${nanoid(12)}${ext}`);
  },
});

export const uploadDocs = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_req, file, cb) => {
    const ok = /image\/|pdf/.test(file.mimetype || '');
    cb(ok ? null : new Error('Only image or PDF licence files are allowed'), ok);
  },
});

/** Absolute file URL for a stored licence: stored as a relative path string. */
export const publicUploadPath = (filename) => `/uploads/${filename}`;

export default uploadDocs;

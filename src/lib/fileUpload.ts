import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { Request } from 'express';

// Configuração de tipos de arquivo permitidos
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv'
];

// Tamanho máximo: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Diretório de upload
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'public/uploads';

// Garantir que o diretório existe
export async function ensureUploadDir() {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

// Configuração do storage do multer
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await ensureUploadDir();
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Gerar nome único: timestamp-random-originalname
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${sanitizedName}-${uniqueSuffix}${ext}`);
  }
});

// Filtro de arquivos
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Tipo de arquivo não permitido: ${file.mimetype}`));
  }
};

// Configuração do multer
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10 // Máximo de 10 arquivos por vez
  }
});

// Função para deletar arquivo
export async function deleteFile(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(UPLOAD_DIR, filename);
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
}

// Função para verificar se arquivo existe
export async function fileExists(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(UPLOAD_DIR, filename);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// Função para obter informações do arquivo
export async function getFileInfo(filename: string) {
  try {
    const filePath = path.join(UPLOAD_DIR, filename);
    const stats = await fs.stat(filePath);
    return {
      size: stats.size,
      createdAt: stats.birthtime,
      modifiedAt: stats.mtime
    };
  } catch (error) {
    return null;
  }
}

// Função para limpar arquivos órfãos (arquivos não referenciados no banco)
export async function cleanOrphanFiles(referencedFiles: string[]): Promise<number> {
  try {
    const files = await fs.readdir(UPLOAD_DIR);
    let deletedCount = 0;

    for (const file of files) {
      if (file === '.gitkeep') continue;
      
      if (!referencedFiles.includes(file)) {
        await deleteFile(file);
        deletedCount++;
      }
    }

    return deletedCount;
  } catch (error) {
    console.error('Error cleaning orphan files:', error);
    return 0;
  }
}

// Função para validar tamanho de arquivo
export function validateFileSize(size: number): boolean {
  return size <= MAX_FILE_SIZE;
}

// Função para validar tipo de arquivo
export function validateFileType(mimetype: string): boolean {
  return ALLOWED_MIME_TYPES.includes(mimetype);
}

// Função para formatar tamanho de arquivo
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Função para obter extensão do arquivo
export function getFileExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

// Função para verificar se é imagem
export function isImage(mimetype: string): boolean {
  return mimetype.startsWith('image/');
}

// Função para gerar URL pública do arquivo
export function getFileUrl(filename: string): string {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5175';
  return `${baseUrl}/uploads/${filename}`;
}

// Tipos de erro personalizados
export class FileUploadError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'FileUploadError';
  }
}

export const FILE_UPLOAD_ERRORS = {
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',
  DELETE_FAILED: 'DELETE_FAILED'
};

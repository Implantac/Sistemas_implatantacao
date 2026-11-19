/**
 * Formata o tamanho do arquivo em formato legível
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Valida o tamanho do arquivo
 */
export function validateFileSize(size: number, maxSize: number = 10 * 1024 * 1024): boolean {
  return size <= maxSize;
}

/**
 * Valida o tipo de arquivo
 */
export function validateFileType(mimetype: string, allowedTypes: string[]): boolean {
  return allowedTypes.includes(mimetype);
}

/**
 * Obtém a extensão do arquivo
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? `.${parts[parts.length - 1].toLowerCase()}` : '';
}

/**
 * Verifica se o arquivo é uma imagem
 */
export function isImage(mimetype: string): boolean {
  return mimetype.startsWith('image/');
}

/**
 * Verifica se o arquivo é um PDF
 */
export function isPDF(mimetype: string): boolean {
  return mimetype === 'application/pdf';
}

/**
 * Verifica se o arquivo é um documento
 */
export function isDocument(mimetype: string): boolean {
  const documentTypes = [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
  ];
  return documentTypes.includes(mimetype);
}

/**
 * Gera um nome de arquivo único
 */
export function generateUniqueFilename(originalName: string): string {
  const timestamp = Date.now();
  const random = Math.round(Math.random() * 1E9);
  const ext = getFileExtension(originalName);
  const nameWithoutExt = originalName.replace(ext, '').replace(/[^a-zA-Z0-9]/g, '_');
  return `${nameWithoutExt}-${timestamp}-${random}${ext}`;
}

/**
 * Sanitiza o nome do arquivo
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .toLowerCase();
}

/**
 * Obtém o tipo MIME baseado na extensão
 */
export function getMimeTypeFromExtension(extension: string): string {
  const mimeTypes: { [key: string]: string } = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.txt': 'text/plain',
    '.csv': 'text/csv'
  };
  
  return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
}

/**
 * Valida múltiplos arquivos
 */
export function validateFiles(
  files: File[],
  maxSize: number = 10 * 1024 * 1024,
  allowedTypes: string[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  for (const file of files) {
    if (!validateFileSize(file.size, maxSize)) {
      errors.push(`${file.name}: Arquivo muito grande (máx. ${formatFileSize(maxSize)})`);
    }
    
    if (!validateFileType(file.type, allowedTypes)) {
      errors.push(`${file.name}: Tipo de arquivo não permitido`);
    }
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  File,
  X,
  Check,
  AlertCircle,
  FileText,
  FileImage,
  FileVideo,
  FileArchive,
  Loader,
  Trash2,
  Eye
} from 'lucide-react';

interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  preview?: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}

interface DragDropUploaderProps {
  maxFiles?: number;
  maxSize?: number;
  acceptedTypes?: string[];
  onUpload?: (files: File[]) => Promise<void>;
  onRemove?: (fileId: string) => void;
  multiple?: boolean;
}

export const DragDropUploader: React.FC<DragDropUploaderProps> = ({
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024,
  acceptedTypes = ['image/*', 'application/pdf', '.doc', '.docx', '.xls', '.xlsx'],
  onUpload,
  onRemove,
  multiple = true
}) => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FileImage size={24} className="text-blue-500" />;
    if (type.startsWith('video/')) return <FileVideo size={24} className="text-purple-500" />;
    if (type.includes('pdf')) return <FileText size={24} className="text-red-500" />;
    if (type.includes('zip') || type.includes('rar')) return <FileArchive size={24} className="text-yellow-500" />;
    return <File size={24} className="text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const validateFile = (file: File): string | null => {
    if (file.size > maxSize) {
      return `Arquivo muito grande. Máximo: ${formatFileSize(maxSize)}`;
    }

    const fileType = file.type;
    const fileName = file.name;
    const isTypeAccepted = acceptedTypes.some(type => {
      if (type.startsWith('.')) {
        return fileName.toLowerCase().endsWith(type.toLowerCase());
      }
      if (type.endsWith('/*')) {
        return fileType.startsWith(type.replace('/*', ''));
      }
      return fileType === type;
    });

    if (!isTypeAccepted) {
      return 'Tipo de arquivo não suportado';
    }

    return null;
  };

  const createFilePreview = (file: File): Promise<string | undefined> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        resolve(undefined);
      }
    });
  };

  const handleFiles = async (fileList: FileList) => {
    const newFiles: UploadedFile[] = [];

    for (let i = 0; i < fileList.length; i++) {
      if (files.length + newFiles.length >= maxFiles) {
        break;
      }

      const file = fileList[i];
      const error = validateFile(file);
      const preview = await createFilePreview(file);

      newFiles.push({
        id: `${Date.now()}-${i}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        preview,
        status: error ? 'error' : 'pending',
        progress: 0,
        error
      });
    }

    setFiles(prev => [...prev, ...newFiles]);

    if (onUpload) {
      const validFiles = newFiles.filter(f => !f.error).map(f => f.file);
      if (validFiles.length > 0) {
        uploadFiles(validFiles);
      }
    }
  };

  const uploadFiles = async (filesToUpload: File[]) => {
    for (const file of filesToUpload) {
      const fileId = files.find(f => f.file === file)?.id;
      if (!fileId) continue;

      updateFileStatus(fileId, 'uploading');

      try {
        const progressInterval = setInterval(() => {
          setFiles(prev =>
            prev.map(f =>
              f.id === fileId && f.progress < 90
                ? { ...f, progress: f.progress + 10 }
                : f
            )
          );
        }, 200);

        if (onUpload) {
          await onUpload([file]);
        }

        clearInterval(progressInterval);
        updateFileStatus(fileId, 'success', 100);
      } catch (error) {
        updateFileStatus(fileId, 'error', 0, 'Erro ao enviar arquivo');
      }
    }
  };

  const updateFileStatus = (
    fileId: string,
    status: UploadedFile['status'],
    progress?: number,
    error?: string
  ) => {
    setFiles(prev =>
      prev.map(f =>
        f.id === fileId
          ? {
              ...f,
              status,
              progress: progress !== undefined ? progress : f.progress,
              error
            }
          : f
      )
    );
  };

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
    onRemove?.(fileId);
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [files.length, maxFiles]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer ${
          isDragging
            ? 'border-accent bg-accent/5 scale-105'
            : 'border-gray-300 dark:border-gray-600 hover:border-accent hover:bg-gray-50 dark:hover:bg-gray-700/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-accent to-accent-dark rounded-2xl flex items-center justify-center mb-4">
            <Upload className="text-white" size={32} />
          </div>

          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            {isDragging ? 'Solte os arquivos aqui' : 'Arraste arquivos ou clique para selecionar'}
          </h3>

          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {acceptedTypes.join(', ')} • Máx {formatFileSize(maxSize)} por arquivo
          </p>

          <div className="flex items-center justify-center space-x-4 text-xs text-gray-400">
            <span>Até {maxFiles} arquivos</span>
            <span>•</span>
            <span>{files.length} enviado(s)</span>
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            Arquivos ({files.length})
          </h4>

          <div className="space-y-2">
            {files.map(file => (
              <div
                key={file.id}
                className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex-shrink-0">
                  {getFileIcon(file.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {file.name}
                    </p>
                    <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                      {formatFileSize(file.size)}
                    </span>
                  </div>

                  {file.status === 'uploading' && (
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                      <div
                        className="bg-gradient-to-r from-accent to-accent-dark h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${file.progress}%` }}
                      />
                    </div>
                  )}

                  {file.status === 'error' && (
                    <p className="text-xs text-red-500 dark:text-red-400">
                      {file.error}
                    </p>
                  )}

                  {file.status === 'success' && (
                    <p className="text-xs text-green-500 dark:text-green-400">
                      Upload concluído
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-1">
                  {file.status === 'uploading' && (
                    <Loader className="animate-spin text-accent" size={18} />
                  )}

                  {file.status === 'success' && (
                    <div className="p-1 bg-green-100 dark:bg-green-900/30 rounded">
                      <Check className="text-green-600 dark:text-green-400" size={16} />
                    </div>
                  )}

                  {file.status === 'error' && (
                    <div className="p-1 bg-red-100 dark:bg-red-900/30 rounded">
                      <AlertCircle className="text-red-600 dark:text-red-400" size={16} />
                    </div>
                  )}

                  {file.preview && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewFile(file);
                      }}
                      className="p-1 text-gray-400 hover:text-accent hover:bg-accent/10 rounded transition-colors"
                    >
                      <Eye size={18} />
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(file.id);
                    }}
                    className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {previewFile && previewFile.preview && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setPreviewFile(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreviewFile(null)}
              className="absolute -top-4 -right-4 p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={24} />
            </button>
            <img
              src={previewFile.preview}
              alt={previewFile.name}
              className="max-w-full max-h-[90vh] rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};

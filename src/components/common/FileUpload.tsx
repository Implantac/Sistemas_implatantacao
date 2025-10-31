import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, File, FileText, Image, Video, Music, Archive, Check, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void;
  maxFiles?: number;
  maxSize?: number;
  acceptedTypes?: string[];
  multiple?: boolean;
  disabled?: boolean;
}

interface FilePreview {
  file: File;
  preview: string | null;
  progress: number;
  error: string | null;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onFilesSelected,
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024,
  acceptedTypes = [],
  multiple = true,
  disabled = false
}) => {
  const [files, setFiles] = useState<FilePreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return <Image size={24} className="text-blue-500" />;
    if (fileType.startsWith('video/')) return <Video size={24} className="text-purple-500" />;
    if (fileType.startsWith('audio/')) return <Music size={24} className="text-pink-500" />;
    if (fileType.includes('pdf')) return <FileText size={24} className="text-red-500" />;
    if (fileType.includes('zip') || fileType.includes('rar')) return <Archive size={24} className="text-yellow-500" />;
    return <File size={24} className="text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const validateFile = (file: File): string | null => {
    if (file.size > maxSize) {
      return `Arquivo muito grande. Máximo: ${formatFileSize(maxSize)}`;
    }
    if (acceptedTypes.length > 0 && !acceptedTypes.includes(file.type)) {
      return 'Tipo de arquivo não suportado';
    }
    return null;
  };

  const createFilePreview = async (file: File): Promise<FilePreview> => {
    const error = validateFile(file);
    let preview: string | null = null;

    if (file.type.startsWith('image/')) {
      preview = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    }

    return {
      file,
      preview,
      progress: 0,
      error
    };
  };

  const handleFiles = useCallback(async (newFiles: FileList | null) => {
    if (!newFiles || disabled) return;

    const fileArray = Array.from(newFiles);
    if (files.length + fileArray.length > maxFiles) {
      alert(`Máximo de ${maxFiles} arquivos permitidos`);
      return;
    }

    const previews = await Promise.all(fileArray.map(createFilePreview));
    setFiles(prev => [...prev, ...previews]);

    const validFiles = previews.filter(p => !p.error).map(p => p.file);
    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  }, [files.length, maxFiles, disabled, onFilesSelected]);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (!disabled) {
      handleFiles(e.dataTransfer.files);
    }
  }, [disabled, handleFiles]);

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer
          transition-all duration-300
          ${isDragging
            ? 'border-accent bg-accent/10 scale-105'
            : 'border-gray-300 dark:border-gray-600 hover:border-accent hover:bg-gray-50 dark:hover:bg-gray-800/50'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={acceptedTypes.join(',')}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-col items-center space-y-4">
          <div className={`p-4 rounded-full ${isDragging ? 'bg-accent' : 'bg-gray-100 dark:bg-gray-700'} transition-colors`}>
            <Upload size={32} className={isDragging ? 'text-white' : 'text-gray-400'} />
          </div>

          <div>
            <p className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {isDragging ? 'Solte os arquivos aqui' : 'Arraste arquivos ou clique para selecionar'}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {acceptedTypes.length > 0
                ? `Tipos aceitos: ${acceptedTypes.map(t => t.split('/')[1]).join(', ')}`
                : 'Todos os tipos de arquivo'
              }
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Máximo: {maxFiles} arquivos • {formatFileSize(maxSize)} por arquivo
            </p>
          </div>
        </div>
      </div>

      {/* Files List */}
      {files.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
            Arquivos Selecionados ({files.length})
          </h4>

          <div className="space-y-2">
            {files.map((filePreview, index) => (
              <div
                key={index}
                className={`
                  flex items-center space-x-4 p-4 rounded-xl border
                  ${filePreview.error
                    ? 'border-red-300 bg-red-50 dark:bg-red-900/20'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
                  }
                  transition-all duration-200 hover:shadow-md
                `}
              >
                {/* Preview/Icon */}
                <div className="flex-shrink-0">
                  {filePreview.preview ? (
                    <img
                      src={filePreview.preview}
                      alt={filePreview.file.name}
                      className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                    />
                  ) : (
                    <div className="w-16 h-16 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-lg">
                      {getFileIcon(filePreview.file.type)}
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {filePreview.file.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(filePreview.file.size)}
                  </p>

                  {filePreview.error && (
                    <div className="flex items-center space-x-1 mt-1">
                      <AlertCircle size={14} className="text-red-500" />
                      <p className="text-xs text-red-600 dark:text-red-400">
                        {filePreview.error}
                      </p>
                    </div>
                  )}

                  {!filePreview.error && filePreview.progress > 0 && (
                    <div className="mt-2">
                      <div className="h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-accent transition-all duration-300"
                          style={{ width: `${filePreview.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Status/Remove */}
                <div className="flex-shrink-0">
                  {filePreview.error ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  ) : filePreview.progress === 100 ? (
                    <div className="p-2 text-green-500">
                      <Check size={20} />
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

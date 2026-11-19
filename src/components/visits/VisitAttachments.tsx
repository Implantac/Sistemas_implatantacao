import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, Download, File, Image as ImageIcon, FileText, Paperclip, Loader2 } from 'lucide-react';
import { VisitAttachment } from '../../types';
import { formatFileSize } from '../../lib/fileUtils';

interface VisitAttachmentsProps {
  visitId: string;
  attachments: VisitAttachment[];
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (attachmentId: string) => Promise<void>;
  readOnly?: boolean;
}

export default function VisitAttachments({
  visitId,
  attachments,
  onUpload,
  onDelete,
  readOnly = false
}: VisitAttachmentsProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Função para lidar com drag & drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!readOnly) {
      setIsDragging(true);
    }
  }, [readOnly]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (readOnly) return;

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await handleUpload(files);
    }
  }, [readOnly]);

  // Função para lidar com seleção de arquivos
  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      await handleUpload(files);
    }
    // Limpar input para permitir selecionar o mesmo arquivo novamente
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  // Função para fazer upload
  const handleUpload = async (files: File[]) => {
    setUploading(true);
    try {
      await onUpload(files);
    } catch (error) {
      console.error('Error uploading files:', error);
    } finally {
      setUploading(false);
      setUploadProgress({});
    }
  };

  // Função para deletar anexo
  const handleDelete = async (attachmentId: string) => {
    if (confirm('Tem certeza que deseja excluir este anexo?')) {
      try {
        await onDelete(attachmentId);
      } catch (error) {
        console.error('Error deleting attachment:', error);
      }
    }
  };

  // Função para obter ícone baseado no tipo de arquivo
  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) {
      return <ImageIcon className="w-5 h-5" />;
    } else if (type === 'application/pdf') {
      return <FileText className="w-5 h-5 text-red-500" />;
    } else if (type.includes('word')) {
      return <FileText className="w-5 h-5 text-blue-500" />;
    } else if (type.includes('excel') || type.includes('spreadsheet')) {
      return <FileText className="w-5 h-5 text-green-500" />;
    } else {
      return <File className="w-5 h-5" />;
    }
  };

  // Função para renderizar preview de imagem
  const renderPreview = (attachment: VisitAttachment) => {
    if (attachment.type.startsWith('image/')) {
      return (
        <img
          src={attachment.url}
          alt={attachment.name}
          className="w-full h-32 object-cover rounded-lg"
        />
      );
    }
    return (
      <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center">
        {getFileIcon(attachment.type)}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      {!readOnly && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
            isDragging
              ? 'border-blue-500 bg-blue-50 scale-105'
              : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
          } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
              <p className="text-sm text-gray-600">Enviando arquivos...</p>
            </div>
          ) : (
            <>
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">
                Arraste arquivos aqui ou clique para selecionar
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Imagens, PDFs, documentos (máx. 10MB cada)
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
              >
                Selecionar Arquivos
              </button>
            </>
          )}
        </div>
      )}

      {/* Lista de Anexos */}
      {attachments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 group"
            >
              {/* Preview */}
              <div className="relative">
                {renderPreview(attachment)}
                
                {/* Overlay com ações */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <a
                    href={attachment.url}
                    download={attachment.name}
                    className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                    title="Download"
                  >
                    <Download className="w-5 h-5 text-gray-700" />
                  </a>
                  
                  {!readOnly && (
                    <button
                      onClick={() => handleDelete(attachment.id)}
                      className="p-2 bg-white rounded-full hover:bg-red-50 transition-colors"
                      title="Excluir"
                    >
                      <X className="w-5 h-5 text-red-500" />
                    </button>
                  )}
                </div>
              </div>

              {/* Informações */}
              <div className="p-3">
                <div className="flex items-start gap-2">
                  {getFileIcon(attachment.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate" title={attachment.name}>
                      {attachment.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {attachment.size ? formatFileSize(attachment.size) : 'Tamanho desconhecido'}
                    </p>
                    {attachment.uploadedAt && (
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(attachment.uploadedAt).toLocaleDateString('pt-BR')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
          <Paperclip className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Nenhum anexo</p>
          <p className="text-sm text-gray-500 mt-1">
            {readOnly ? 'Esta visita não possui anexos' : 'Adicione arquivos para começar'}
          </p>
        </div>
      )}

      {/* Contador de anexos */}
      {attachments.length > 0 && (
        <div className="flex items-center justify-between text-sm text-gray-600 pt-2 border-t">
          <span className="flex items-center gap-2">
            <Paperclip className="w-4 h-4" />
            {attachments.length} {attachments.length === 1 ? 'anexo' : 'anexos'}
          </span>
          <span>
            Total: {formatFileSize(attachments.reduce((sum, a) => sum + (a.size || 0), 0))}
          </span>
        </div>
      )}
    </div>
  );
}

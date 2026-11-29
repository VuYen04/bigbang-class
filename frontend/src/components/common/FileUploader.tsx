import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export interface UploadedFileMeta {
  name: string;
  url: string;
  fileType: string;
  size: number;
}

export function FileUploader({
  label = 'Tải tệp lên',
  accept = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.png,.jpg,.jpeg,.webp,.mp4',
  onUploaded,
}: {
  label?: string;
  accept?: string;
  onUploaded: (file: UploadedFileMeta) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const { showToast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      showToast('Dung lượng tệp vượt quá giới hạn 25MB', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setProgress(10);
      const res = await api.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      onUploaded(res.data.file);
      showToast(`Đã tải lên ${file.name}`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Tải tệp lên thất bại'), 'error');
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={progress !== null}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#C5DBD7] dark:border-[#244044] bg-[#ECF3F1] dark:bg-[#16292B] hover:border-[#0D9488] text-sm font-medium text-[#0F2422] dark:text-[#ECF7F5] transition-colors disabled:opacity-60"
      >
        <Upload className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
        <span>{progress !== null ? `Đang tải ${progress}%` : label}</span>
      </button>
    </div>
  );
}

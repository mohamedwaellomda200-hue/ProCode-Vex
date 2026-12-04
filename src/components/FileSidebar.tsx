import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  FolderPlus,
  Folder,
  FolderOpen,
  FolderInput,
  Search,
  Trash2,
  Upload,
  Download,
  Edit3,
  Check,
  X,
  ChevronDown,
  ChevronLeft,
  Package,
  FolderUp,
  FileSearch,
} from 'lucide-react';
import { LANGUAGE_MAP } from '../data/languages';
import { LanguageIcon } from './LanguageIcon';

export interface WorkspaceFile {
  id: string;
  name: string;
  languageId: string;
  content: string;
  folderId?: string | null;
  updatedAt: string;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  parentId?: string | null;
  createdAt: string;
}

interface FileSidebarProps {
  files: WorkspaceFile[];
  folders: WorkspaceFolder[];
  activeFileId: string | null;
  unsavedIds: Set<string>;
  onSelectFile: (file: WorkspaceFile) => void;
  onSelectFileAndLine?: (file: WorkspaceFile, lineNumber: number) => void;
  onCreateFile: (folderId?: string | null) => void;
  onDeleteFile: (id: string) => void;
  onRenameFile: (id: string, newName: string) => void;
  onMoveFile: (fileId: string, folderId: string | null) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onRenameFolder: (id: string, newName: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
  onUploadFiles: (fileList: FileList) => void;
  onDownloadActive: () => void;
  onDownloadProjectZip: () => void;
}

export const FileSidebar: React.FC<FileSidebarProps> = ({
  files,
  folders,
  activeFileId,
  unsavedIds,
  onSelectFile,
  onSelectFileAndLine,
  onCreateFile,
  onDeleteFile,
  onRenameFile,
  onMoveFile,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onUploadFiles,
  onDownloadActive,
  onDownloadProjectZip,
}) => {
  const [searchName, setSearchName] = useState('');
  const [searchContent, setSearchContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [draftFolderName, setDraftFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set());
  const [movingFileId, setMovingFileId] = useState<string | null>(null);
  const [draggedFileId, setDraggedFileId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null); // folderId or 'root'

  const uploadFilesRef = useRef<HTMLInputElement>(null);
  const uploadFolderRef = useRef<HTMLInputElement>(null);

  const filteredFiles = useMemo(() => {
    const qName = searchName.trim().toLowerCase();
    const qContent = searchContent.trim().toLowerCase();
    return files.filter((f) => {
      const nameMatch =
        !qName ||
        f.name.toLowerCase().includes(qName) ||
        f.languageId.toLowerCase().includes(qName) ||
        (LANGUAGE_MAP[f.languageId]?.nameAr ?? '').toLowerCase().includes(qName);
      const contentMatch =
        !qContent || f.content.toLowerCase().includes(qContent);
      return nameMatch && contentMatch;
    });
  }, [files, searchName, searchContent]);

  const contentMatches = useMemo(() => {
    const q = searchContent.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ file: WorkspaceFile; lineNumber: number; lineText: string }> = [];
    for (const file of filteredFiles) {
      const lines = file.content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(q)) {
          results.push({
            file,
            lineNumber: i + 1,
            lineText: lines[i].trim() || '(سطر فارغ)',
          });
          if (results.length >= 30) return results;
        }
      }
    }
    return results;
  }, [filteredFiles, searchContent]);

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    await onCreateFolder(trimmed);
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const startRename = (file: WorkspaceFile, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(file.id);
    setDraftName(file.name);
  };

  const commitRename = (id: string) => {
    if (draftName.trim()) {
      onRenameFile(id, draftName.trim());
    }
    setEditingId(null);
  };

  const commitFolderRename = async (id: string) => {
    if (draftFolderName.trim()) {
      await onRenameFolder(id, draftFolderName.trim());
    }
    setEditingFolderId(null);
  };

  const rootFiles = useMemo(
    () =>
      filteredFiles.filter(
        (f) => !f.folderId || !folders.some((fld) => fld.id === f.folderId)
      ),
    [filteredFiles, folders]
  );

  const renderFileItem = (file: WorkspaceFile, indented = false) => {
    const isSelected = file.id === activeFileId;
    const isUnsaved = unsavedIds.has(file.id);
    const lang = LANGUAGE_MAP[file.languageId];
    const isMoving = movingFileId === file.id;

    return (
      <div key={file.id} className={indented ? 'pr-3' : ''}>
        <div
          draggable
          onDragStart={(e) => {
            setDraggedFileId(file.id);
            e.dataTransfer.setData('text/plain', file.id);
            e.dataTransfer.effectAllowed = 'move';
          }}
          onDragEnd={() => {
            setDraggedFileId(null);
            setDragOverTarget(null);
          }}
          onClick={() => onSelectFile(file)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectFile(file);
            }
          }}
          className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 cursor-pointer transition-all ${
            isSelected
              ? 'bg-gradient-to-l from-teal-500/22 via-teal-500/12 to-sky-500/14 text-slate-950 dark:text-white border border-teal-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_12px_-4px_rgba(20,184,166,0.3)]'
              : 'text-slate-700 dark:text-slate-300 border border-transparent hover:border-slate-200/80 dark:hover:border-purple-400/20 hover:bg-white/75 dark:hover:bg-slate-800/45'
          } ${draggedFileId === file.id ? 'opacity-50' : ''}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <LanguageIcon languageId={file.languageId} size="md" />
            <div className="min-w-0 flex-1">
              {editingId === file.id ? (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(file.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    dir="ltr"
                    className="w-full rounded-lg border border-teal-500 bg-white dark:bg-slate-900 px-2 py-0.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => commitRename(file.id)}
                    className="p-0.5 text-teal-600 dark:text-teal-400"
                    aria-label="تأكيد التسمية"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-0.5 text-slate-400"
                    aria-label="إلغاء التسمية"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    <span dir="ltr" className="truncate font-mono text-xs font-medium">
                      {file.name}
                    </span>
                    {isUnsaved && (
                      <span className="text-[11px] font-bold text-amber-500">*</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    <span>{lang?.name ?? file.languageId}</span>
                    {isUnsaved && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-600 dark:text-amber-400">غير محفوظ</span>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {editingId !== file.id && (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMovingFileId(isMoving ? null : file.id);
                }}
                title="نقل إلى مجلد"
                aria-label="نقل إلى مجلد"
                className="rounded-lg p-1 text-slate-400 hover:bg-purple-500/15 hover:text-purple-500 dark:hover:text-purple-300"
              >
                <FolderInput className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => startRename(file, e)}
                title="إعادة تسمية"
                aria-label="إعادة تسمية"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFile(file.id);
                }}
                title="حذف السكربت"
                aria-label="حذف السكربت"
                className="rounded-lg p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Inline Quick Move-to-Folder Picker */}
        {isMoving && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-1 mr-2 rounded-xl border border-purple-400/35 bg-purple-50/90 dark:bg-[#160B2B] p-2 space-y-1 text-xs"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-purple-700 dark:text-purple-300">
              <span>نقل السكربت إلى:</span>
              <button
                type="button"
                onClick={() => setMovingFileId(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onMoveFile(file.id, null);
                setMovingFileId(null);
              }}
              className={`w-full rounded-lg px-2 py-1 text-right text-[11px] transition-colors ${
                !file.folderId
                  ? 'bg-teal-500/20 text-teal-600 dark:text-teal-300 font-semibold'
                  : 'hover:bg-white/60 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
              }`}
            >
              خارج المجلدات (الجذر)
            </button>
            {folders.map((fld) => (
              <button
                key={fld.id}
                type="button"
                onClick={() => {
                  onMoveFile(file.id, fld.id);
                  setExpandedFolders((prev) => new Set(prev).add(fld.id));
                  setMovingFileId(null);
                }}
                className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-right text-[11px] transition-colors ${
                  file.folderId === fld.id
                    ? 'bg-teal-500/20 text-teal-600 dark:text-teal-300 font-semibold'
                    : 'hover:bg-white/60 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Folder className="h-3 w-3 text-amber-400 shrink-0" />
                <span className="truncate">{fld.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-200/80 dark:border-purple-400/20 bg-white/65 dark:bg-[#0A0615]/75 backdrop-blur-md">
      {/* Sidebar Header */}
      <div className="border-b border-slate-200/80 dark:border-purple-400/15 p-3 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
            المشروع ({files.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCreatingFolder((v) => !v)}
              title="إنشاء مجلد جديد"
              className="btn-glossy btn-glossy-surface flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-400" />
              <span>مجلد</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateFile(null)}
              className="btn-glossy btn-glossy-emerald flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>سكربت</span>
            </button>
          </div>
        </div>

        {/* Inline New Folder Creator */}
        {creatingFolder && (
          <form onSubmit={handleCreateFolderSubmit} className="flex items-center gap-1.5 pt-0.5">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="اسم المجلد الجديد..."
              autoFocus
              className="flex-1 min-w-0 rounded-lg border border-amber-400/50 bg-white dark:bg-[#070410] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <button
              type="submit"
              className="btn-glossy btn-glossy-amber rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
            >
              إنشاء
            </button>
            <button
              type="button"
              onClick={() => setCreatingFolder(false)}
              className="btn-glossy btn-glossy-surface rounded-lg p-1.5"
            >
              <X className="h-3 w-3" />
            </button>
          </form>
        )}

        {/* Import Files / Folder & Download Active / Project ZIP */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => uploadFilesRef.current?.click()}
            title="استيراد سكربتات متعددة أو ملف ZIP"
            className="btn-glossy btn-glossy-surface flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5 text-sky-400" />
            <span>استيراد ملفات</span>
          </button>
          <button
            type="button"
            onClick={() => uploadFolderRef.current?.click()}
            title="استيراد مجلد كامل بكل سكربتاته"
            className="btn-glossy btn-glossy-surface flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium whitespace-nowrap"
          >
            <FolderUp className="h-3.5 w-3.5 text-purple-400" />
            <span>استيراد مجلد</span>
          </button>
          <button
            type="button"
            onClick={onDownloadActive}
            disabled={!activeFileId}
            className="btn-glossy btn-glossy-surface flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium whitespace-nowrap disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            <span>تنزيل ملف</span>
          </button>
          <button
            type="button"
            onClick={onDownloadProjectZip}
            disabled={files.length === 0 && folders.length === 0}
            title="تنزيل المشروع الكامل مضغوطاً ZIP"
            className="btn-glossy btn-glossy-sky flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap disabled:opacity-45"
          >
            <Package className="h-3.5 w-3.5" />
            <span>تنزيل كامل ZIP</span>
          </button>

          <input
            ref={uploadFilesRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <input
            ref={uploadFolderRef}
            type="file"
            multiple
            {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>

      {/* Dual Search: 1) Script Name, 2) Inside Script Content */}
      <div className="border-b border-slate-200/70 dark:border-purple-400/10 p-2.5 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-teal-400" />
          <input
            type="text"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            placeholder="1. بحث باسم السكربت..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-[#070410]/85 py-1.5 pr-8.5 pl-7 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
          />
          {searchName && (
            <button
              type="button"
              onClick={() => setSearchName('')}
              aria-label="مسح بحث الاسم"
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="relative">
          <FileSearch className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-400" />
          <input
            type="text"
            value={searchContent}
            onChange={(e) => setSearchContent(e.target.value)}
            placeholder="2. بحث داخل محتوى السكربتات..."
            className="w-full rounded-xl border border-slate-200 dark:border-purple-400/25 bg-white/90 dark:bg-[#070410]/85 py-1.5 pr-8.5 pl-7 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none"
          />
          {searchContent && (
            <button
              type="button"
              onClick={() => setSearchContent('')}
              aria-label="مسح بحث المحتوى"
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {searchContent.trim() && (
          <div className="max-h-36 overflow-y-auto rounded-xl border border-purple-400/25 bg-purple-50/70 dark:bg-[#110824]/90 p-1.5 space-y-1">
            {contentMatches.length === 0 ? (
              <p className="px-2 py-1 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                لا توجد نصوص مطابقة داخل السكربتات.
              </p>
            ) : (
              contentMatches.map((m, idx) => (
                <button
                  key={`${m.file.id}-${m.lineNumber}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (onSelectFileAndLine) {
                      onSelectFileAndLine(m.file, m.lineNumber);
                    } else {
                      onSelectFile(m.file);
                    }
                  }}
                  className="w-full rounded-lg px-2 py-1 text-right hover:bg-purple-500/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span dir="ltr" className="truncate font-mono font-bold text-teal-600 dark:text-teal-300">
                      {m.file.name}
                    </span>
                    <span className="font-mono text-purple-500 dark:text-purple-300 shrink-0">
                      سطر {m.lineNumber}
                    </span>
                  </div>
                  <p dir="ltr" className="truncate font-mono text-[10px] text-slate-600 dark:text-slate-300">
                    {m.lineText}
                  </p>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Folders + Script List */}
      <div
        className="flex-1 overflow-y-auto p-2 space-y-1.5"
        onDragOver={(e) => {
          if (draggedFileId) {
            e.preventDefault();
            setDragOverTarget('root');
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          const fId = e.dataTransfer.getData('text/plain') || draggedFileId;
          if (fId) {
            onMoveFile(fId, null);
          }
          setDragOverTarget(null);
          setDraggedFileId(null);
        }}
      >
        {files.length === 0 && folders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300/80 dark:border-purple-400/20 px-3 py-8 text-center space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              لا توجد ملفات حالياً
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              أنشئ مجلداً أو سكربتاً جديداً، أو استورد مجلداً / ملف ZIP من جهازك.
            </p>
          </div>
        ) : (
          <>
            {/* Folders */}
            {folders.map((folder) => {
              const isExpanded =
                expandedFolders.has(folder.id) ||
                searchName.trim().length > 0 ||
                searchContent.trim().length > 0;
              const folderFiles = filteredFiles.filter((f) => f.folderId === folder.id);
              const isDropTarget = dragOverTarget === folder.id;

              return (
                <div
                  key={folder.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverTarget(folder.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverTarget === folder.id) setDragOverTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const fId = e.dataTransfer.getData('text/plain') || draggedFileId;
                    if (fId) {
                      onMoveFile(fId, folder.id);
                      setExpandedFolders((prev) => new Set(prev).add(folder.id));
                    }
                    setDragOverTarget(null);
                    setDraggedFileId(null);
                  }}
                  className={`rounded-xl border transition-colors ${
                    isDropTarget
                      ? 'border-amber-400 bg-amber-500/15'
                      : 'border-slate-200/70 dark:border-purple-400/15 bg-white/40 dark:bg-[#0F0920]/60'
                  }`}
                >
                  <div
                    onClick={() => toggleFolder(folder.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') toggleFolder(folder.id);
                    }}
                    className="group flex items-center justify-between gap-1.5 px-2.5 py-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronLeft className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      )}
                      {isExpanded ? (
                        <FolderOpen className="h-4 w-4 text-amber-400 shrink-0" />
                      ) : (
                        <Folder className="h-4 w-4 text-amber-400 shrink-0" />
                      )}
                      {editingFolderId === folder.id ? (
                        <div
                          className="flex items-center gap-1 flex-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            value={draftFolderName}
                            onChange={(e) => setDraftFolderName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void commitFolderRename(folder.id);
                              if (e.key === 'Escape') setEditingFolderId(null);
                            }}
                            autoFocus
                            className="w-full rounded border border-amber-400 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void commitFolderRename(folder.id)}
                            className="text-emerald-500"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {folder.name}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-mono">
                        ({folderFiles.length})
                      </span>
                    </div>

                    {editingFolderId !== folder.id && (
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedFolders((prev) => new Set(prev).add(folder.id));
                            onCreateFile(folder.id);
                          }}
                          title="إضافة سكربت داخل المجلد"
                          className="rounded p-1 text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-400"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingFolderId(folder.id);
                            setDraftFolderName(folder.name);
                          }}
                          title="تعديل اسم المجلد"
                          className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                        >
                          <Edit3 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onDeleteFolder(folder.id);
                          }}
                          title="حذف المجلد"
                          className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-200/50 dark:border-purple-400/10 py-1.5 px-1.5 space-y-1">
                      {folderFiles.length === 0 ? (
                        <div className="px-3 py-2 text-[11px] text-slate-400 text-center">
                          اسحب أي سكربت هنا أو اضغط + للإضافة
                        </div>
                      ) : (
                        folderFiles.map((file) => renderFileItem(file, true))
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Root Files */}
            {rootFiles.length > 0 && (
              <div className="space-y-1 pt-0.5">
                {rootFiles.map((file) => renderFileItem(file, false))}
              </div>
            )}

            {filteredFiles.length === 0 && folders.length === 0 && (
              <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لا توجد سكربتات مطابقة لبحثك.
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};

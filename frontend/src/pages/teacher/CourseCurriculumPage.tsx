import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { FileUploader } from '../../components/common/FileUploader';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Chapter, Course } from '../../types';

export function CourseCurriculumPage() {
  const { courseId } = useParams();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [curriculum, setCurriculum] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);

  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [lessonChapterId, setLessonChapterId] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonDuration, setLessonDuration] = useState(20);

  const [materialLessonId, setMaterialLessonId] = useState<string | null>(null);
  const [extMatName, setExtMatName] = useState('');
  const [extMatUrl, setExtMatUrl] = useState('');
  const [deleteChapterId, setDeleteChapterId] = useState<string | null>(null);

  const loadCourse = useCallback(() => {
    if (!courseId) return;
    setLoading(true);
    api
      .get(`/courses/${courseId}`)
      .then((res) => {
        setCourse(res.data.course);
        setCurriculum(res.data.curriculum || []);
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !newChapterTitle.trim()) return;
    try {
      await api.post('/chapters', { courseId, title: newChapterTitle });
      setNewChapterTitle('');
      showToast('Đã thêm chương học mới', 'success');
      loadCourse();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleMoveChapter = async (index: number, dir: -1 | 1) => {
    if (!courseId) return;
    const target = index + dir;
    if (target < 0 || target >= curriculum.length) return;
    const next = [...curriculum];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setCurriculum(next);
    await api.patch('/chapters/reorder', {
      courseId,
      orderedIds: next.map((c) => c._id),
    });
  };

  const handleDeleteChapter = async () => {
    if (!deleteChapterId) return;
    await api.delete(`/chapters/${deleteChapterId}`);
    setDeleteChapterId(null);
    showToast('Đã xóa chương học', 'success');
    loadCourse();
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !lessonChapterId || !lessonTitle.trim()) return;
    try {
      await api.post('/lessons', {
        courseId,
        chapterId: lessonChapterId,
        title: lessonTitle,
        content: lessonContent,
        videoUrl: lessonVideoUrl,
        duration: lessonDuration,
        isPublished: true,
      });
      setLessonChapterId(null);
      setLessonTitle('');
      setLessonContent('');
      setLessonVideoUrl('');
      showToast('Đã thêm bài giảng mới', 'success');
      loadCourse();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteLesson = async (id: string) => {
    await api.delete(`/lessons/${id}`);
    showToast('Đã xóa bài giảng', 'success');
    loadCourse();
  };

  const handleAttachExternalMaterial = async (lessonId: string) => {
    if (!extMatName.trim() || !extMatUrl.trim()) {
      showToast('Vui lòng nhập tên tài liệu và đường dẫn liên kết', 'error');
      return;
    }
    try {
      await api.post(`/lessons/${lessonId}/materials`, {
        name: extMatName,
        url: extMatUrl,
        sourceType: extMatUrl.includes('youtube') ? 'youtube' : 'external',
        fileType: 'external',
      });
      setExtMatName('');
      setExtMatUrl('');
      setMaterialLessonId(null);
      showToast('Đã đính kèm tài liệu', 'success');
      loadCourse();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleRemoveMaterial = async (lessonId: string, materialId: string) => {
    await api.delete(`/lessons/${lessonId}/materials/${materialId}`);
    showToast('Đã gỡ bỏ tài liệu', 'success');
    loadCourse();
  };

  return (
    <DashboardLayout title={course ? `Giáo trình · ${course.title}` : 'Trình biên tập giáo trình'}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/teacher/courses"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#4A6662] dark:text-[#8CB0AC] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại khóa học của tôi
          </Link>
        </div>

        {/* Add Chapter Form */}
        <form
          onSubmit={handleAddChapter}
          className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={newChapterTitle}
            onChange={(e) => setNewChapterTitle(e.target.value)}
            placeholder="Tên chương mới (ví dụ: Chương 3: Triển khai hệ thống)"
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" /> Thêm chương
          </button>
        </form>

        {loading ? (
          <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
        ) : (
          <div className="space-y-4">
            {curriculum.map((ch, idx) => (
              <div
                key={ch._id}
                className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden"
              >
                <div className="px-5 py-4 bg-[#ECF3F1] dark:bg-[#16292B] border-b border-[#D6E5E2] dark:border-[#1E3437] flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                    {ch.title}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMoveChapter(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Di chuyển chương lên"
                      className="p-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveChapter(idx, 1)}
                      disabled={idx === curriculum.length - 1}
                      aria-label="Di chuyển chương xuống"
                      className="p-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLessonChapterId(ch._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm bài học
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteChapterId(ch._id)}
                      aria-label="Xóa chương"
                      className="p-1.5 rounded-lg text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {lessonChapterId === ch._id && (
                  <form
                    onSubmit={handleCreateLesson}
                    className="p-5 border-b border-[#E4EFEC] dark:border-[#182A2D] space-y-3 bg-[#0D9488]/5"
                  >
                    <h3 className="font-display text-sm font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                      Bài giảng mới
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        placeholder="Tiêu đề bài giảng"
                        required
                        className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        value={lessonDuration}
                        onChange={(e) => setLessonDuration(Number(e.target.value))}
                        placeholder="Số phút"
                        className="px-3.5 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
                      />
                    </div>
                    <input
                      type="url"
                      value={lessonVideoUrl}
                      onChange={(e) => setLessonVideoUrl(e.target.value)}
                      placeholder="Đường dẫn nhúng video (ví dụ: https://www.youtube.com/embed/...)"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
                    />
                    <textarea
                      rows={3}
                      value={lessonContent}
                      onChange={(e) => setLessonContent(e.target.value)}
                      placeholder="Nội dung tóm tắt và hướng dẫn bài học..."
                      className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setLessonChapterId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                      >
                        Lưu bài giảng
                      </button>
                    </div>
                  </form>
                )}

                <div className="divide-y divide-[#E4EFEC] dark:divide-[#182A2D]">
                  {ch.lessons.map((lesson) => (
                    <div key={lesson._id} className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm text-[#0F2422] dark:text-[#ECF7F5]">
                            {lesson.title}
                          </p>
                          <p className="text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                            {lesson.duration} phút · {lesson.materials?.length || 0} tài liệu
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileUploader
                            label="Tải lên tài liệu"
                            onUploaded={async (f) => {
                              await api.post(`/lessons/${lesson._id}/materials`, {
                                ...f,
                                sourceType: 'upload',
                              });
                              loadCourse();
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setMaterialLessonId(
                                materialLessonId === lesson._id ? null : lesson._id,
                              )
                            }
                            className="px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                          >
                            + Liên kết
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(lesson._id)}
                            aria-label={`Xóa ${lesson.title}`}
                            className="p-2 text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10 rounded-xl"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {materialLessonId === lesson._id && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <input
                            type="text"
                            value={extMatName}
                            onChange={(e) => setExtMatName(e.target.value)}
                            placeholder="Tên tài liệu"
                            className="px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs"
                          />
                          <input
                            type="url"
                            value={extMatUrl}
                            onChange={(e) => setExtMatUrl(e.target.value)}
                            placeholder="https://..."
                            className="flex-1 px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAttachExternalMaterial(lesson._id)}
                            className="px-3.5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
                          >
                            Đính kèm liên kết
                          </button>
                        </div>
                      )}

                      {lesson.materials && lesson.materials.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {lesson.materials.map((m) => (
                            <div
                              key={m._id || m.url}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#ECF3F1] dark:bg-[#16292B] border border-[#D6E5E2] dark:border-[#1E3437] text-xs"
                            >
                              <FileText className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                              <a
                                href={m.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline inline-flex items-center gap-1"
                              >
                                {m.name} <ExternalLink className="w-3 h-3" />
                              </a>
                              {m._id && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMaterial(lesson._id, m._id!)}
                                  aria-label="Xóa tài liệu"
                                  className="text-[#E11D48] dark:text-[#FB7185] ml-1"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteChapterId)}
        title="Xóa chương học?"
        message="Thao tác này sẽ xóa toàn bộ chương và tất cả bài giảng bên trong."
        confirmLabel="Xóa chương"
        onConfirm={handleDeleteChapter}
        onCancel={() => setDeleteChapterId(null)}
      />
    </DashboardLayout>
  );
}

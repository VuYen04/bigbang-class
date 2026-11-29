import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Edit3, Layers, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { FileUploader } from '../../components/common/FileUploader';
import { useToast } from '../../contexts/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Category, Course } from '../../types';
import { getCourseStatusLabel } from '../../utils/i18nLabels';

export function TeacherCoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [status, setStatus] = useState<'Draft' | 'Published' | 'Archived'>('Published');
  const [thumbnail, setThumbnail] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('6 tuần');
  const [maxStudents, setMaxStudents] = useState(150);
  const [meetingUrl, setMeetingUrl] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/courses/teacher/mine'), api.get('/categories')])
      .then(([cRes, catRes]) => {
        setCourses(cRes.data.courses || []);
        const cats: Category[] = catRes.data.categories || [];
        setCategories(cats);
        if (!categoryId && cats.length > 0) setCategoryId(cats[0]._id);
      })
      .finally(() => setLoading(false));
  }, [categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategoryId(categories[0]?._id || '');
    setLevel('Beginner');
    setStatus('Published');
    setThumbnail('/src/assets/images/course_fullstack_web_1795957010160.jpg');
    setEstimatedDuration('6 tuần');
    setMaxStudents(150);
    setMeetingUrl('');
    setObjectivesText('');
    setRequirementsText('');
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setTitle(course.title);
    setDescription(course.description);
    setCategoryId(course.category?._id || categories[0]?._id || '');
    setLevel(course.level);
    setStatus(course.status);
    setThumbnail(course.thumbnail || '');
    setEstimatedDuration(course.estimatedDuration || '6 tuần');
    setMaxStudents(course.maxStudents || 150);
    setMeetingUrl(course.meetingUrl || '');
    setObjectivesText((course.objectives || []).join('\n'));
    setRequirementsText((course.requirements || []).join('\n'));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !categoryId) {
      showToast('Vui lòng nhập đầy đủ tên khóa học, mô tả và danh mục', 'error');
      return;
    }

    const payload = {
      title,
      description,
      category: categoryId,
      level,
      status,
      thumbnail,
      estimatedDuration,
      maxStudents,
      meetingUrl,
      objectives: objectivesText.split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: requirementsText.split('\n').map((s) => s.trim()).filter(Boolean),
    };

    try {
      setSaving(true);
      if (editing) {
        await api.patch(`/courses/${editing._id}`, payload);
        showToast('Đã cập nhật khóa học', 'success');
      } else {
        await api.post('/courses', payload);
        showToast('Đã tạo khóa học mới', 'success');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/courses/${deleteTarget._id}`);
      showToast('Đã xóa khóa học', 'success');
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const togglePublish = async (course: Course) => {
    const nextStatus = course.status === 'Published' ? 'Draft' : 'Published';
    await api.patch(`/courses/${course._id}`, { status: nextStatus });
    showToast(`Đã chuyển trạng thái khóa học sang ${getCourseStatusLabel(nextStatus)}`, 'success');
    loadAll();
  };

  return (
    <DashboardLayout title="Quản lý khóa học của tôi">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#4A6662] dark:text-[#8CB0AC]">
            Tạo khóa học, thiết kế chương trình giảng dạy và xuất bản đến học viên.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Tạo khóa học mới
          </button>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] animate-pulse" />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Bạn chưa tạo khóa học nào"
            description="Tạo khóa học đầu tiên để bắt đầu thêm chương, bài giảng và bài tập."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold"
              >
                Tạo khóa học mới
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((c) => (
              <article
                key={c._id}
                className="rounded-2xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] overflow-hidden flex flex-col"
              >
                <div className="h-36 bg-[#DFECE9] dark:bg-[#1B3033]">
                  {c.thumbnail && (
                    <img
                      src={c.thumbnail}
                      alt={c.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      {c.category?.name}
                    </span>
                    <span
                      className={`font-semibold ${
                        c.status === 'Published'
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#D97706] dark:text-[#FBBF24]'
                      }`}
                    >
                      {getCourseStatusLabel(c.status)}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold line-clamp-2 text-[#0F2422] dark:text-[#ECF7F5]">
                    {c.title}
                  </h2>
                  <p className="mt-2 text-xs text-[#4A6662] dark:text-[#8CB0AC] tabular-nums">
                    {c.studentCount ?? 0} học viên · {c.lessonCount ?? 0} bài giảng ·{' '}
                    {c.assignmentCount ?? 0} bài tập
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D] flex flex-wrap gap-2">
                    <Link
                      to={`/teacher/courses/${c._id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                    >
                      <Layers className="w-3.5 h-3.5" /> Giáo trình
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      aria-label={`Chỉnh sửa ${c.title}`}
                      className="px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePublish(c)}
                      className="px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-xs font-semibold hover:border-[#0D9488]"
                    >
                      {c.status === 'Published' ? 'Ẩn nháp' : 'Xuất bản'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Xóa ${c.title}`}
                      className="px-3 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-[#D6E5E2] dark:border-[#1E3437] bg-white dark:bg-[#112022] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E4EFEC] dark:border-[#182A2D]">
              <h2 className="font-display text-lg font-bold text-[#0F2422] dark:text-[#ECF7F5]">
                {editing ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Đóng cửa sổ">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tên khóa học</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Danh mục</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Trình độ</label>
                  <select
                    value={level}
                    onChange={(e) =>
                      setLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  >
                    <option value="Beginner">Cơ bản</option>
                    <option value="Intermediate">Trung cấp</option>
                    <option value="Advanced">Nâng cao</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Trạng thái</label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'Draft' | 'Published' | 'Archived')
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  >
                    <option value="Draft">Bản nháp</option>
                    <option value="Published">Đã xuất bản</option>
                    <option value="Archived">Đã lưu trữ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Mô tả khóa học</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Thời lượng dự kiến</label>
                  <input
                    type="text"
                    value={estimatedDuration}
                    onChange={(e) => setEstimatedDuration(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Sĩ số tối đa</label>
                  <input
                    type="number"
                    min={1}
                    value={maxStudents}
                    onChange={(e) => setMaxStudents(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Liên kết học trực tuyến</label>
                  <input
                    type="url"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Mục tiêu đầu ra (mỗi dòng 1 ý)
                  </label>
                  <textarea
                    rows={3}
                    value={objectivesText}
                    onChange={(e) => setObjectivesText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Yêu cầu đầu vào (mỗi dòng 1 ý)
                  </label>
                  <textarea
                    rows={3}
                    value={requirementsText}
                    onChange={(e) => setRequirementsText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] bg-[#ECF3F1] dark:bg-[#16292B] text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <FileUploader
                  label="Tải lên ảnh bìa khóa học"
                  accept="image/*"
                  onUploaded={(f) => setThumbnail(f.url)}
                />
                {thumbnail && (
                  <span className="text-xs text-[#059669] dark:text-[#34D399] font-semibold">
                    Ảnh bìa đã sẵn sàng
                  </span>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E4EFEC] dark:border-[#182A2D]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D6E5E2] dark:border-[#1E3437] text-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa khóa học?"
        message={`Bạn có chắc chắn muốn xóa vĩnh viễn "${deleteTarget?.title}" cùng toàn bộ chương, bài học và bài tập liên quan?`}
        confirmLabel="Xác nhận xóa"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}

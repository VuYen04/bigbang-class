export function getLevelLabel(level?: string): string {
  switch (level) {
    case 'Beginner':
      return 'Cơ bản';
    case 'Intermediate':
      return 'Trung cấp';
    case 'Advanced':
      return 'Nâng cao';
    default:
      return level || 'Cơ bản';
  }
}

export function getCourseStatusLabel(status?: string): string {
  switch (status) {
    case 'Published':
      return 'Đã xuất bản';
    case 'Draft':
      return 'Bản nháp';
    case 'Archived':
      return 'Đã lưu trữ';
    case 'Closed':
      return 'Đã đóng';
    default:
      return status || 'Bản nháp';
  }
}

export function getAssignmentStatusLabel(status?: string): string {
  switch (status) {
    case 'Not Started':
      return 'Chưa làm';
    case 'Submitted':
      return 'Đã nộp';
    case 'Late':
      return 'Nộp muộn';
    case 'Graded':
      return 'Đã chấm';
    case 'Returned':
      return 'Cần sửa lại';
    default:
      return status || 'Chưa làm';
  }
}

export function getRoleLabel(role?: string): string {
  switch (role) {
    case 'admin':
      return 'Quản trị viên';
    case 'teacher':
      return 'Giảng viên';
    case 'student':
      return 'Học viên';
    default:
      return role || 'Học viên';
  }
}

export function getAccountStatusLabel(status?: string): string {
  switch (status) {
    case 'active':
      return 'Đang hoạt động';
    case 'blocked':
      return 'Đã khóa';
    case 'completed':
      return 'Hoàn thành';
    case 'inactive':
      return 'Tạm ẩn';
    default:
      return status || 'Đang hoạt động';
  }
}

export function formatViDate(value?: string | Date | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('vi-VN');
}

export function formatViDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN');
}

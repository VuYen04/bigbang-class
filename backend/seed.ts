import bcrypt from 'bcryptjs';
import dayjs from 'dayjs';
import { Types } from 'mongoose';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { ActivityLog } from './models/ActivityLog';
import { Assignment } from './models/Assignment';
import { Category } from './models/Category';
import { Chapter } from './models/Chapter';
import { Comment } from './models/Comment';
import { Course } from './models/Course';
import { CourseAnnouncement } from './models/CourseAnnouncement';
import { Discussion } from './models/Discussion';
import { Enrollment } from './models/Enrollment';
import { Lesson } from './models/Lesson';
import { LessonProgress } from './models/LessonProgress';
import { Notification } from './models/Notification';
import { Submission } from './models/Submission';
import { SystemConfig } from './models/SystemConfig';
import { User } from './models/User';
import { UserSetting } from './models/UserSetting';

export async function seedDatabaseIfEmpty(): Promise<void> {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    return;
  }

  const isSandbox = !env.MONGODB_URI || env.NODE_ENV !== 'production';
  const rawPassword = env.SEED_DEMO_PASSWORD || (isSandbox ? 'BigBang@2026!' : '');
  if (!rawPassword) {
    console.warn('[Seed] Bỏ qua khởi tạo dữ liệu mẫu ở môi trường production vì thiếu SEED_DEMO_PASSWORD');
    return;
  }

  console.log('[Seed] Đang khởi tạo dữ liệu tiếng Việt cho BIGBANG CLASS...');
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  await SystemConfig.create({
    key: 'global',
    allowTeacherSelfRegister: false,
    maintenanceMode: false,
    maxUploadSizeMb: 25,
    platformNotice: 'Học kỳ Mùa Thu 2026 đã mở cổng ghi danh cho toàn bộ các lộ trình học tập.',
  });

  const admin = await User.create({
    fullName: 'Nguyễn Minh Phương',
    email: 'admin@bigbangclass.edu',
    password: hashedPassword,
    role: 'admin',
    status: 'active',
    bio: 'Quản trị viên nền tảng phụ trách vận hành học thuật và kiểm định chất lượng chương trình.',
  });

  const teachers = await User.insertMany([
    {
      fullName: 'TS. Trần Thảo Vy',
      email: 'sarah.chen@bigbangclass.edu',
      password: hashedPassword,
      role: 'teacher',
      status: 'active',
      bio: 'Kiến trúc sư Full-Stack với 11 năm xây dựng hệ thống TypeScript & React phân tán.',
    },
    {
      fullName: 'ThS. Lê Hoàng Nam',
      email: 'marcus.reed@bigbangclass.edu',
      password: hashedPassword,
      role: 'teacher',
      status: 'active',
      bio: 'Chuyên gia Thiết kế Sản phẩm số, hệ thống Design Token và trải nghiệm đa thiết bị.',
    },
    {
      fullName: 'Cô Nguyễn Khánh Linh',
      email: 'linh.nguyen@bigbangclass.edu',
      password: hashedPassword,
      role: 'teacher',
      status: 'active',
      bio: 'Trưởng nhóm Khoa học Dữ liệu & Hạ tầng Đám mây đồng hành cùng các lớp đại học.',
    },
  ]);

  const studentProfiles = [
    { fullName: 'Nguyễn Gia Bảo', email: 'alex.rivera@bigbangclass.edu' },
    { fullName: 'Trần Quang Minh', email: 'minh.tran@bigbangclass.edu' },
    { fullName: 'Phạm Bảo Ngọc', email: 'chloe.bennett@bigbangclass.edu' },
    { fullName: 'Lê Đức Anh', email: 'lucas.meyer@bigbangclass.edu' },
    { fullName: 'Võ Thanh Hà', email: 'hannah.kim@bigbangclass.edu' },
    { fullName: 'Đặng Quốc Huy', email: 'noah.patel@bigbangclass.edu' },
    { fullName: 'Hoàng Mai Anh', email: 'sofia.morales@bigbangclass.edu' },
    { fullName: 'Bùi Tuấn Kiệt', email: 'ethan.brooks@bigbangclass.edu' },
    { fullName: 'Đỗ Ngọc Hân', email: 'yuki.sato@bigbangclass.edu' },
    { fullName: 'Phan Nhật Tân', email: 'amara.okafor@bigbangclass.edu' },
  ];

  const students = await User.insertMany(
    studentProfiles.map((s) => ({
      ...s,
      password: hashedPassword,
      role: 'student',
      status: 'active',
      bio: 'Sinh viên công nghệ yêu thích phát triển phần mềm và thiết kế sản phẩm số.',
    })),
  );

  await UserSetting.insertMany(
    [admin, ...teachers, ...students].map((u) => ({
      user: u._id,
      theme: 'light',
      language: 'vi',
    })),
  );

  const categories = await Category.insertMany([
    {
      name: 'Kỹ thuật Web',
      slug: 'web-engineering',
      description: 'Kiến trúc Frontend hiện đại, RESTful API, cơ sở dữ liệu và hệ thống thời gian thực.',
      icon: 'Code2',
      status: 'active',
    },
    {
      name: 'Thiết kế Sản phẩm',
      slug: 'product-design',
      description: 'Hệ thống giao diện, nghiên cứu người dùng, tạo mẫu tương tác và Design Tokens.',
      icon: 'Palette',
      status: 'active',
    },
    {
      name: 'Khoa học Dữ liệu',
      slug: 'data-science',
      description: 'Mô hình thống kê, phân tích dữ liệu Python, trực quan hóa và học máy ứng dụng.',
      icon: 'BarChart3',
      status: 'active',
    },
    {
      name: 'Cloud & DevOps',
      slug: 'cloud-devops',
      description: 'Đóng gói container, tự động hóa CI/CD và vận hành hạ tầng đám mây bền vững.',
      icon: 'Cloud',
      status: 'active',
    },
    {
      name: 'Tăng trưởng & Marketing',
      slug: 'growth-marketing',
      description: 'Chiến lược tiếp cận người dùng, phân tích chuyển đổi và ra mắt sản phẩm.',
      icon: 'Megaphone',
      status: 'active',
    },
  ]);

  const coursesData = [
    {
      title: 'Kiến trúc Full-Stack MERN & Hệ thống Thời gian thực',
      slug: 'full-stack-mern-architecture',
      description:
        'Thiết kế và triển khai ứng dụng web hoàn chỉnh với React, TypeScript, Express, MongoDB, bảo mật JWT và giao tiếp thời gian thực Socket.io.',
      thumbnail: '/src/assets/images/course_fullstack_web_1795957010160.jpg',
      category: categories[0]._id,
      teacher: teachers[0]._id,
      level: 'Intermediate',
      objectives: [
        'Thiết kế RESTful API chuẩn mực với Express và lược đồ Mongoose',
        'Triển khai xác thực JWT access/refresh token và phân quyền theo vai trò',
        'Xây dựng thông báo lớp học và cập nhật tiến độ thời gian thực bằng Socket.io',
      ],
      requirements: ['Biết JavaScript/TypeScript cơ bản', 'Quen thuộc với HTML & CSS'],
      status: 'Published',
      startDate: dayjs().subtract(14, 'day').toDate(),
      endDate: dayjs().add(45, 'day').toDate(),
      maxStudents: 150,
      estimatedDuration: '8 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-mern-live',
    },
    {
      title: 'Thiết kế Giao diện UI/UX & Hệ thống Component',
      slug: 'ui-ux-product-design-systems',
      description:
        'Làm chủ phân cấp thị giác, độ tương phản đạt chuẩn truy cập, lưới responsive và hệ thống token thiết kế cho sản phẩm hiện đại.',
      thumbnail: '/src/assets/images/course_uiux_design_1795957010558.jpg',
      category: categories[1]._id,
      teacher: teachers[1]._id,
      level: 'Beginner',
      objectives: [
        'Xây dựng thang chữ rõ ràng và bảng màu đạt chuẩn tương phản WCAG AA',
        'Tổ chức bố cục đa thiết bị mượt mà từ desktop, tablet tới điện thoại',
        'Thiết kế prototype tương tác và bàn giao thông số chuẩn cho lập trình viên',
      ],
      requirements: ['Yêu thích sản phẩm số', 'Không yêu cầu kinh nghiệm thiết kế trước đó'],
      status: 'Published',
      startDate: dayjs().subtract(10, 'day').toDate(),
      endDate: dayjs().add(35, 'day').toDate(),
      maxStudents: 120,
      estimatedDuration: '6 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-uiux-studio',
    },
    {
      title: 'Khoa học Dữ liệu Ứng dụng & Trực quan hóa',
      slug: 'applied-data-science-analytics',
      description:
        'Biến đổi tập dữ liệu thực tế phức tạp thành mô hình dự báo tin cậy và dashboard trực quan giàu thông tin.',
      thumbnail: '/src/assets/images/course_data_science_1795957011394.jpg',
      category: categories[2]._id,
      teacher: teachers[2]._id,
      level: 'Intermediate',
      objectives: [
        'Làm sạch, chuẩn hóa và kiểm tra chất lượng dữ liệu đa biến',
        'Xây dựng quy trình hồi quy và phân loại có kiểm chứng chéo rõ ràng',
        'Truyền đạt phát hiện dữ liệu bằng biểu đồ và bảng số liệu kỷ luật',
      ],
      requirements: ['Kiến thức đại số cơ bản', 'Tư duy lập trình căn bản'],
      status: 'Published',
      startDate: dayjs().subtract(7, 'day').toDate(),
      endDate: dayjs().add(50, 'day').toDate(),
      maxStudents: 100,
      estimatedDuration: '8 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-data-lab',
    },
    {
      title: 'Hạ tầng Cloud & Tự động hóa Quy trình DevOps',
      slug: 'cloud-infrastructure-devops',
      description:
        'Triển khai dịch vụ container ổn định với kiểm thử tự động, cô lập môi trường, giám sát sức khỏe và phát hành không gián đoạn.',
      thumbnail: '/src/assets/images/course_cloud_devops_1795957011603.jpg',
      category: categories[3]._id,
      teacher: teachers[2]._id,
      level: 'Advanced',
      objectives: [
        'Đóng gói ứng dụng Node.js và React bằng Docker gọn nhẹ, bảo mật',
        'Tự động hóa pipeline build, lint, test và triển khai liên tục',
        'Cấu hình giới hạn truy cập, HTTPS và ghi nhận log có cấu trúc',
      ],
      requirements: ['Sử dụng thành thạo dòng lệnh', 'Đã từng triển khai ứng dụng web'],
      status: 'Published',
      startDate: dayjs().subtract(3, 'day').toDate(),
      endDate: dayjs().add(60, 'day').toDate(),
      maxStudents: 80,
      estimatedDuration: '7 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-cloud-ops',
    },
    {
      title: 'Chiến lược Tăng trưởng Số & Phân tích Ra mắt Sản phẩm',
      slug: 'digital-growth-product-launch',
      description:
        'Kết nối định vị sản phẩm, phễu thu hút người dùng, vòng lặp giữ chân và chỉ số cohort thành kế hoạch ra mắt bài bản.',
      thumbnail: '/src/assets/images/course_digital_marketing_1795957011622.jpg',
      category: categories[4]._id,
      teacher: teachers[1]._id,
      level: 'Beginner',
      objectives: [
        'Xác định thông điệp chân dung khách hàng mục tiêu và chỉ số chuyển đổi',
        'Thiết kế trang đích tối ưu dựa trên dữ liệu hành vi thực tế',
        'Triển khai thử nghiệm A/B có kiểm chứng tránh chỉ số ảo',
      ],
      requirements: ['Quan tâm tới ra mắt sản phẩm và tăng trưởng số'],
      status: 'Published',
      startDate: dayjs().add(2, 'day').toDate(),
      endDate: dayjs().add(40, 'day').toDate(),
      maxStudents: 180,
      estimatedDuration: '5 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-growth',
    },
    {
      title: 'Mẫu thiết kế TypeScript & Tối ưu Hiệu năng Frontend',
      slug: 'typescript-frontend-performance',
      description:
        'Viết ứng dụng React an toàn kiểu dữ liệu với kiến trúc state sạch, tách bundle hợp lý, tối ưu render và kiểm thử tự động.',
      thumbnail: '/src/assets/images/course_fullstack_web_1795957010160.jpg',
      category: categories[0]._id,
      teacher: teachers[0]._id,
      level: 'Advanced',
      objectives: [
        'Mô hình hóa kiểu dữ liệu chặt chẽ và hợp đồng API an toàn bằng TypeScript',
        'Loại bỏ re-render dư thừa và tối ưu tốc độ tải trang',
        'Viết kiểm thử đơn vị ổn định với node:test',
      ],
      requirements: ['Từ 6 tháng kinh nghiệm React trở lên'],
      status: 'Published',
      startDate: dayjs().add(5, 'day').toDate(),
      endDate: dayjs().add(48, 'day').toDate(),
      maxStudents: 90,
      estimatedDuration: '6 tuần',
      meetingUrl: 'https://meet.google.com/bigbang-ts-perf',
    },
  ];

  const courses = await Course.insertMany(coursesData);

  const courseLessonsMap = new Map<string, Array<{ _id: Types.ObjectId; title: string }>>();

  for (const course of courses) {
    const ch1 = await Chapter.create({
      course: course._id,
      title: 'Chương 1: Nền tảng Cốt lõi & Kiến trúc Hệ thống',
      description: 'Xây dựng tư duy nền tảng, thiết lập môi trường và quy trình làm việc chuẩn.',
      order: 1,
    });
    const ch2 = await Chapter.create({
      course: course._id,
      title: 'Chương 2: Thực hành Chuyên sâu & Tiêu chuẩn Sản phẩm',
      description: 'Xây dựng tính năng đầu cuối, xử lý tình huống biên và rà soát chất lượng.',
      order: 2,
    });

    const lessons = await Lesson.insertMany([
      {
        course: course._id,
        chapter: ch1._id,
        title: `Tổng quan & Bản thiết kế Hệ thống — ${course.title.split('&')[0].trim()}`,
        description: 'Giới thiệu mục tiêu học tập, bộ công cụ và các cột mốc dự án.',
        content:
          'Chào mừng bạn đến với BIGBANG CLASS! Trong buổi mở đầu này, chúng ta sẽ nắm bắt kiến trúc tổng thể và cách từng bài tập hàng tuần kết nối thành sản phẩm hoàn chỉnh.\n\nNội dung trọng tâm:\n1. Hiểu rõ bài toán và ràng buộc thực tế.\n2. Thiết lập môi trường phát triển gọn gàng, tái lập được.\n3. Nắm rõ tiêu chí đánh giá bài tập và nguyên tắc trao đổi nhóm.',
        videoUrl: 'https://www.youtube.com/embed/dGcsHMXbSOA',
        materials: [
          {
            name: 'Đề cương khóa học & Hướng dẫn Cột mốc (Tài liệu tham khảo)',
            url: 'https://developer.mozilla.org/en-US/docs/Learn',
            fileType: 'external',
            size: 0,
            sourceType: 'external',
          },
        ],
        duration: 18,
        order: 1,
        isPublished: true,
      },
      {
        course: course._id,
        chapter: ch1._id,
        title: 'Mô hình Dữ liệu & Quy tắc Xác thực',
        description: 'Tổ chức thực thể, quan hệ dữ liệu và quy tắc kiểm tra hợp lệ.',
        content:
          'Hệ thống vững chắc bắt đầu từ cấu trúc dữ liệu rõ ràng. Bài học này hướng dẫn cách phân tách ranh giới schema, xử lý lỗi nhất quán và tách riêng logic nghiệp vụ khỏi thành phần giao diện để dễ kiểm thử.',
        videoUrl: 'https://www.youtube.com/embed/bMknfKXIFA8',
        materials: [
          {
            name: 'Tài liệu Tham chiếu Kiến trúc',
            url: 'https://react.dev/learn',
            fileType: 'external',
            size: 0,
            sourceType: 'external',
          },
        ],
        duration: 24,
        order: 2,
        isPublished: true,
      },
      {
        course: course._id,
        chapter: ch2._id,
        title: 'Xây dựng Luồng Tương tác Đầu cuối (End-to-End)',
        description: 'Kết nối thao tác người dùng, lưu trữ API và phản hồi thời gian thực.',
        content:
          'Trong Chương 2, chúng ta triển khai luồng tương tác hoàn chỉnh từ giao diện tới máy chủ—đảm bảo mọi biểu mẫu, trạng thái tải, thông báo và xử lý lỗi đều phản ánh dữ liệu thật từ cơ sở dữ liệu.',
        videoUrl: 'https://www.youtube.com/embed/SqcY0GlETPk',
        materials: [],
        duration: 30,
        order: 1,
        isPublished: true,
      },
      {
        course: course._id,
        chapter: ch2._id,
        title: 'Kiểm định Bảo mật, Giao diện & Sẵn sàng Vận hành',
        description: 'Kiểm tra phân quyền, hiển thị đa thiết bị và kiểm thử tự động trước khi bàn giao.',
        content:
          'Trước khi hoàn thiện học phần, hãy rà soát phân quyền API, độ tương phản giao diện Sáng/Tối, căn chỉnh số liệu và hoàn tất bài tập thực hành để đạt chứng nhận hoàn thành.',
        videoUrl: 'https://www.youtube.com/embed/TNhaISOUy6Q',
        materials: [],
        duration: 22,
        order: 2,
        isPublished: true,
      },
    ]);

    courseLessonsMap.set(
      course._id.toString(),
      lessons.map((l) => ({ _id: l._id as Types.ObjectId, title: l.title })),
    );
  }

  // Ghi danh sinh viên chính (Nguyễn Gia Bảo) vào 4 khóa học
  const primaryStudent = students[0];
  for (let i = 0; i < 4; i++) {
    const course = courses[i];
    const cLessons = courseLessonsMap.get(course._id.toString()) || [];
    const completedSubset = i === 0 ? cLessons.slice(0, 2) : i === 1 ? cLessons.slice(0, 4) : cLessons.slice(0, 1);
    const pct = Math.round((completedSubset.length / cLessons.length) * 100);

    await Enrollment.create({
      student: primaryStudent._id,
      course: course._id,
      status: pct === 100 ? 'completed' : 'active',
      progress: pct,
      completedLessons: completedSubset.map((l) => l._id),
      enrolledAt: dayjs().subtract(12 - i * 2, 'day').toDate(),
      lastAccessedAt: dayjs().subtract(i, 'day').toDate(),
      completedAt: pct === 100 ? dayjs().subtract(1, 'day').toDate() : undefined,
    });

    for (let k = 0; k < completedSubset.length; k++) {
      await LessonProgress.create({
        student: primaryStudent._id,
        course: course._id,
        lesson: completedSubset[k]._id,
        isCompleted: true,
        completedAt: dayjs().subtract(k + 1, 'day').toDate(),
        notes: k === 0 ? 'Đã rà soát thiết kế schema và danh sách kiểm tra bảo mật.' : '',
      });
    }
  }

  // Ghi danh các sinh viên còn lại để thống kê phong phú
  for (let sIdx = 1; sIdx < students.length; sIdx++) {
    const st = students[sIdx];
    const picked = [courses[sIdx % courses.length], courses[(sIdx + 2) % courses.length]];
    for (const c of picked) {
      const cLessons = courseLessonsMap.get(c._id.toString()) || [];
      const done = cLessons.slice(0, (sIdx % 3) + 1);
      const pct = Math.round((done.length / cLessons.length) * 100);
      await Enrollment.create({
        student: st._id,
        course: c._id,
        status: pct === 100 ? 'completed' : 'active',
        progress: pct,
        completedLessons: done.map((l) => l._id),
        enrolledAt: dayjs().subtract(sIdx + 3, 'day').toDate(),
      });
    }
  }

  // Bài tập
  const assignments = await Assignment.insertMany([
    {
      course: courses[0]._id,
      title: 'Cột mốc 1: Thiết kế REST API & Lược đồ Mongoose',
      description:
        'Nộp bản tóm tắt kiến trúc và mẫu schema Mongoose cho User, Course và Enrollment kèm chỉ mục kết hợp.',
      dueDate: dayjs().add(4, 'day').toDate(),
      maxScore: 100,
      allowLateSubmission: true,
      status: 'Published',
    },
    {
      course: courses[0]._id,
      title: 'Cột mốc 2: Thực hành Xác thực JWT & Thông báo Socket.io',
      description:
        'Trình bày chiến lược làm mới token và cách đồng bộ sự kiện Socket.io thời gian thực với dữ liệu MongoDB.',
      dueDate: dayjs().subtract(2, 'day').toDate(),
      maxScore: 100,
      allowLateSubmission: true,
      status: 'Published',
    },
    {
      course: courses[1]._id,
      title: 'Đánh giá Thiết kế: Kiểm tra Tương phản Sáng & Tối',
      description:
        'Kiểm định bảng điều khiển học tập theo chuẩn WCAG AA và đề xuất bảng token màu cải tiến.',
      dueDate: dayjs().add(7, 'day').toDate(),
      maxScore: 50,
      allowLateSubmission: true,
      status: 'Published',
    },
    {
      course: courses[2]._id,
      title: 'Báo cáo Phân tích Giữ chân Học viên theo Cohort',
      description:
        'Phân tích tỷ lệ duy trì học tập trong 6 tuần và chỉ ra các điểm chuyển biến quan trọng.',
      dueDate: dayjs().add(2, 'day').toDate(),
      maxScore: 100,
      allowLateSubmission: false,
      status: 'Published',
    },
  ]);

  // Bài nộp mẫu
  await Submission.insertMany([
    {
      assignment: assignments[1]._id,
      student: primaryStudent._id,
      content:
        'Đã triển khai JWT access token thời hạn 15 phút lưu trong bộ nhớ kết hợp refresh cookie HttpOnly và xác thực phòng Socket.io theo khóa học.',
      submittedAt: dayjs().subtract(3, 'day').toDate(),
      status: 'Graded',
      score: 94,
      feedback:
        'Phân tách access/refresh token rất rõ ràng và xử lý tốt tình huống kết nối lại!',
      gradedBy: teachers[0]._id,
      gradedAt: dayjs().subtract(2, 'day').toDate(),
      attemptNumber: 1,
    },
    {
      assignment: assignments[2]._id,
      student: primaryStudent._id,
      content:
        'Đã kiểm chứng độ tương phản đạt tối thiểu 4.5:1 trên nền sáng #F3F7F6 và nền tối #091314, đảm bảo nhãn phụ dễ đọc.',
      submittedAt: dayjs().subtract(1, 'day').toDate(),
      status: 'Submitted',
      attemptNumber: 1,
    },
    {
      assignment: assignments[0]._id,
      student: students[1]._id,
      content:
        'Đã thiết kế chỉ mục duy nhất kết hợp (student, course) nhằm ngăn ghi danh trùng lặp.',
      submittedAt: dayjs().subtract(1, 'day').toDate(),
      status: 'Submitted',
      attemptNumber: 1,
    },
  ]);

  // Thông báo lớp học
  await CourseAnnouncement.insertMany([
    {
      course: courses[0]._id,
      teacher: teachers[0]._id,
      title: 'Hỏi đáp Kiến trúc Trực tuyến — Thứ Năm 19:00',
      content:
        'Tham gia buổi hướng dẫn trực tiếp về phân quyền phòng Socket.io và kiểm tra file tải lên trước hạn nộp Cột mốc 1.',
      meetingUrl: 'https://meet.google.com/bigbang-mern-live',
      scheduledAt: dayjs().add(3, 'day').hour(19).minute(0).toDate(),
    },
    {
      course: courses[1]._id,
      teacher: teachers[1]._id,
      title: 'Giờ góp ý Portfolio Thiết kế',
      content: 'Chuẩn bị bảng Design Token của bạn để nhận phản hồi trực tiếp vào chiều Thứ Sáu.',
      meetingUrl: 'https://meet.google.com/bigbang-uiux-studio',
      scheduledAt: dayjs().add(5, 'day').hour(15).minute(30).toDate(),
    },
  ]);

  // Thảo luận & Bình luận
  const disc1 = await Discussion.create({
    course: courses[0]._id,
    author: primaryStudent._id,
    title: 'Cách tổ chức phòng Socket.io theo từng khóa học hợp lý nhất?',
    content:
      'Sinh viên nên tự động tham gia tất cả phòng khóa học ngay khi kết nối socket, hay chỉ tham gia khi mở Phòng học của khóa đó?',
    likes: [teachers[0]._id, students[1]._id],
  });

  await Comment.create({
    discussion: disc1._id,
    author: teachers[0]._id,
    content:
      'Câu hỏi rất hay! Hãy giữ thông báo cá nhân trên kênh `user:<id>` toàn cục, và tham gia `course:<id>` linh hoạt khi vào phòng học hoặc chủ đề thảo luận của khóa.',
    likes: [primaryStudent._id],
  });

  // Thông báo hệ thống
  await Notification.insertMany([
    {
      recipient: primaryStudent._id,
      title: 'Đã chấm điểm: Cột mốc 2 — Thực hành Xác thực JWT & Socket.io',
      message: 'Bạn đạt 94/100 điểm trong khóa Kiến trúc Full-Stack MERN & Hệ thống Thời gian thực.',
      type: 'grade',
      relatedId: assignments[1]._id.toString(),
      link: '/student/grades',
      isRead: false,
    },
    {
      recipient: primaryStudent._id,
      title: 'Thông báo lớp Kiến trúc Full-Stack MERN',
      message: 'Hỏi đáp Kiến trúc Trực tuyến — Thứ Năm 19:00',
      type: 'announcement',
      relatedId: courses[0]._id.toString(),
      link: `/student/learn/${courses[0]._id.toString()}`,
      isRead: false,
    },
    {
      recipient: teachers[0]._id,
      title: 'Có bài nộp mới trong Kiến trúc Full-Stack MERN',
      message: 'Trần Quang Minh vừa nộp Cột mốc 1: Thiết kế REST API & Lược đồ Mongoose.',
      type: 'assignment',
      relatedId: assignments[0]._id.toString(),
      link: '/teacher/assignments',
      isRead: false,
    },
  ]);

  // Nhật ký hoạt động
  await ActivityLog.insertMany([
    {
      user: admin._id,
      action: 'SYSTEM_SEEDED',
      description: 'Khởi tạo danh mục học thuật và tài khoản lớp học BIGBANG CLASS',
      targetType: 'System',
    },
    {
      user: teachers[0]._id,
      action: 'SUBMISSION_GRADED',
      description: 'TS. Trần Thảo Vy đã chấm Cột mốc 2 cho Nguyễn Gia Bảo (94/100)',
      targetType: 'Submission',
    },
    {
      user: primaryStudent._id,
      action: 'ENROLLED',
      description: 'Nguyễn Gia Bảo đã ghi danh khóa Kiến trúc Full-Stack MERN & Hệ thống Thời gian thực',
      targetType: 'Course',
      targetId: courses[0]._id.toString(),
    },
  ]);

  console.log('[Seed] Hoàn tất khởi tạo dữ liệu BIGBANG CLASS');
}

// Cho phép chạy trực tiếp qua `npm run seed`
const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('seed.ts');

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabaseIfEmpty())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

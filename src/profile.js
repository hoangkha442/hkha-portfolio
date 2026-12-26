// Texts in two languages: t('English', 'Tiếng Việt'). Anything without t() is the same in both.
const t = (en, vi) => ({ en, vi })

// Add public URLs here. Buttons are only shown when a link is supplied.
const profile = {
  firstLine: 'Chau',
  secondLine: 'Hoang Kha',
  role: t('Full-Stack Developer · Lecturer', 'Lập trình viên Full-Stack · Giảng viên'),
  city: t('Ho Chi Minh City, Vietnam', 'TP. Hồ Chí Minh, Việt Nam'),
  location: t('Thu Duc City, Ho Chi Minh City', 'TP. Thủ Đức, TP. Hồ Chí Minh'),
  email: 'chauhoangkha442@gmail.com',
  phone: '+84 981 044 204',
  github: '',
  cv: '/Chau-Hoang-Kha-CV.pdf',
  // On the badge he puts on when he is pressed and goes to work
  badge: t('Lecturer', 'Giảng viên'),
  // Background music. For a file of your own, change `file` and remove `loop`.
  // `loop` is the part that repeats, in seconds. `bpm` moves the speaker on the desk.
  music: { file: '/music.aac', bpm: 74, loop: [0.25, 52.1419] },
  intro:
    t('I build scalable full-stack applications, from e-learning platforms and SSO systems to real-time monitoring dashboards.', 'Tôi xây dựng ứng dụng full-stack dễ mở rộng, từ nền tảng học trực tuyến, hệ thống SSO đến dashboard giám sát thời gian thực.'),
  bio: t('I also teach information technology and web development at colleges in Ho Chi Minh City. My MSc research at HCMUTE focuses on natural language processing and computer vision.', 'Tôi cũng giảng dạy công nghệ thông tin và lập trình web tại các trường cao đẳng, đại học ở TP. Hồ Chí Minh. Nghiên cứu thạc sĩ của tôi tại HCMUTE tập trung vào xử lý ngôn ngữ tự nhiên và thị giác máy tính.'),
  core: [
    'React.js',
    'TypeScript',
    'NestJS',
    'Node.js',
    'Docker',
    'MySQL',
    'Vite',
    'Python',
    'Tailwind CSS',
  ],
  stats: [
    ['1+', t('Years of experience', 'Năm kinh nghiệm')],
    ['3+', t('Core projects', 'Dự án chính')],
    ['B2', t('English', 'Tiếng Anh')],
    ['MSc', t('Candidate', 'Học viên cao học')],
  ],
}

const skills = [
  [
    'Frontend',
    'PanelsTopLeft',
    'HTML5, CSS3, Bootstrap, Tailwind CSS, JavaScript, TypeScript, React.js, Redux Toolkit, Vite',
  ],
  [
    t('Backend & Database', 'Backend & Cơ sở dữ liệu'),
    'Database',
    'Node.js, Express.js, NestJS, Python, MySQL, Prisma, REST API',
  ],
  [t('Security & Infra', 'Bảo mật & Hạ tầng'), 'ShieldCheck', 'Docker, Keycloak (SSO), Authentication, JWT'],
  [
    t('AI & Research', 'AI & Nghiên cứu'),
    'ScanEye',
    'PhoBERT, DistilBERT, Sentiment Analysis, SURF Algorithm, Computer Vision, OpenCV',
  ],
  [t('Design & Tools', 'Thiết kế & Công cụ'), 'PenTool', 'Figma, Git, GitHub, Wireframing, UI/UX Design'],
  [t('Languages', 'Ngoại ngữ'), 'Languages', t('English (APTIS B2)', 'Tiếng Anh (APTIS B2)')],
]

// The two groups are shown one below the other, newest first. `scene` is the drawing in scenes.js.
// `now: true` marks a position that is still held.
const teaching = [
  {
    title: t('Adjunct Lecturer', 'Giảng viên thỉnh giảng'),
    org: t('Saigon College of Technology and Tourism', 'Trường Cao đẳng Kỹ\u00a0thuật\u00a0- Du\u00a0lịch Sài\u00a0Gòn'),
    dates: t('Sep 2026 – Present', '09/2026 – Hiện tại'),
    now: true,
    scene: 'courses',
    details: [t('Teaching courses such as:', 'Giảng dạy các môn như:')],
    tags: [
      t('Introduction to IT', 'Nhập môn công nghệ thông tin'),
      t('Web Programming', 'Lập trình website'),
      t('Databases', 'Cơ sở dữ liệu'),
      t('General Informatics', 'Tin học đại cương'),
    ],
  },
  {
    title: t('Adjunct Lecturer', 'Giảng viên thỉnh giảng'),
    org: t('Kent International College', 'Trường Cao đẳng Quốc tế Kent'),
    dates: t('Sep 2026 – Dec 2026', '09/2026 – 12/2026'),
    scene: 'office',
    details: [t('Taught the General Informatics course.', 'Giảng dạy môn Tin học đại cương.')],
    tags: [t('General Informatics', 'Tin học đại cương')],
  },
  {
    title: t('MOS Exam Instructor', 'Giảng viên ôn thi MOS'),
    org: 'Newman International Academy of Vietnam',
    dates: t('Aug 2026 – Nov 2026', '08/2026 – 11/2026'),
    scene: 'exam',
    details: [t('Prepared students for the MOS computer skills certificate.', 'Ôn thi chứng chỉ tin học MOS.')],
    tags: ['Microsoft Office Specialist (MOS)'],
  },
  {
    title: t('Teaching Assistant', 'Trợ giảng'),
    org: t('Van Lang University', 'Trường Đại học Văn Lang'),
    dates: t('Sep 2023 – Nov 2026', '09/2023 – 11/2026'),
    scene: 'class',
    details: [t('Assisted in teaching Advanced Web Programming with the MERN stack.', 'Trợ giảng môn Lập trình Web nâng cao với MERN stack.')],
    tags: [t('Advanced Web Programming', 'Lập trình Web nâng cao'), 'MongoDB', 'Express.js', 'React.js', 'Node.js'],
  },
]
const industry = [
  {
    title: t('Frontend Developer', 'Lập trình viên Frontend'),
    org: 'THD Cybersecurity JSC',
    dates: t('Apr 2025 – May 2026', '04/2025 – 05/2026'),
    scene: 'sso',
    details: [
      t('Integrated Keycloak single sign-on to centralize authentication and access control across internal systems.', 'Tích hợp đăng nhập một lần (SSO) với Keycloak, tập trung việc xác thực và phân quyền cho các hệ thống nội bộ.'),
      t('Developed a real-time monitoring dashboard with React, TypeScript and Redux Toolkit for the operations team.', 'Phát triển dashboard giám sát thời gian thực bằng React, TypeScript và Redux Toolkit cho đội vận hành.'),
    ],
    tags: ['React.js', 'TypeScript', 'Keycloak', 'SSO', 'Redux Toolkit'],
  },
  {
    title: t('Full-Stack Developer', 'Lập trình viên Full-Stack'),
    org: 'Passkey Center',
    dates: t('Apr 2025 – Oct 2025', '04/2025 – 10/2025'),
    scene: 'platform',
    details: [
      t('Built an e-learning platform for managing courses, users, learning progress and daily platform operations.', 'Xây dựng nền tảng học trực tuyến để quản lý khóa học, người dùng, tiến độ học tập và vận hành hằng ngày.'),
      t('Developed REST APIs with NestJS and MySQL, connected a Vite frontend and containerized the application with Docker.', 'Phát triển REST API với NestJS và MySQL, kết nối giao diện Vite và đóng gói ứng dụng bằng Docker.'),
    ],
    tags: ['NestJS', 'MySQL', 'Docker', 'Vite', 'TypeScript'],
  },
]

// `ready: true` opens the page of a project. Until then its button says that the page is being prepared.
// `demo` is the interactive piece in demos.js. Without it the page shows the `cover` picture.
const projects = [
  {
    id: 'sentiment',
    ready: false,
    title: t('Multilingual Sentiment Analysis', 'Phân tích cảm xúc đa ngôn ngữ'),
    category: t('AI / NLP Research', 'Nghiên cứu AI / NLP'),
    demo: 'sentiment',
    cover: '/projects/sentiment.webp',
    color: '#cfe1ff',
    link: '',
    github: '',
    description:
      t('How can one system interpret sentiment in both Vietnamese and English? I built a pipeline that prepares the text in a consistent way and sends each language to a dedicated model.', 'Làm sao để một hệ thống hiểu được cảm xúc trong cả tiếng Việt lẫn tiếng Anh? Tôi xây dựng một quy trình chuẩn hóa văn bản thống nhất, rồi chuyển từng ngôn ngữ đến mô hình riêng.'),
    details: [
      [
        t('Vietnamese and English', 'Tiếng Việt và tiếng Anh'),
        t('PhoBERT processes Vietnamese text, while DistilBERT handles English. Each model works with its own language-specific representation.', 'PhoBERT xử lý văn bản tiếng Việt, còn DistilBERT đảm nhận tiếng Anh. Mỗi mô hình dùng cách biểu diễn riêng cho ngôn ngữ của mình.'),
      ],
      [
        t('Comparative evaluation', 'Đánh giá so sánh'),
        t('A shared preprocessing and evaluation workflow lets me compare how the two models handle sentiment across languages.', 'Quy trình tiền xử lý và đánh giá dùng chung giúp tôi so sánh cách hai mô hình nhận diện cảm xúc giữa các ngôn ngữ.'),
      ],
    ],
    tags: ['Python', 'PhoBERT', 'DistilBERT', 'Hugging Face', 'PyTorch'],
  },
  {
    id: 'advisor',
    ready: false,
    title: t('Academic Advisor Dashboard', 'Dashboard cố vấn học tập'),
    category: 'Full-Stack · Dashboard',
    demo: 'advisor',
    cover: '/projects/advisor.webp',
    color: '#cdeef8',
    link: '',
    github: '',
    description:
      t('Academic advisors at Van Lang University need to identify students who may need support. This dashboard brings progress tracking and GPA risk alerts into one view.', 'Cố vấn học tập tại Đại học Văn Lang cần nhận ra những sinh viên có thể cần hỗ trợ. Dashboard này gom việc theo dõi tiến độ và cảnh báo rủi ro GPA vào một màn hình.'),
    details: [
      [
        t('Advising workflow', 'Quy trình cố vấn'),
        t('Real-time progress updates and GPA alerts help advisors decide which students to follow up with.', 'Tiến độ cập nhật theo thời gian thực và cảnh báo GPA giúp cố vấn quyết định cần liên hệ sinh viên nào.'),
      ],
      [
        t('Data and access', 'Dữ liệu và phân quyền'),
        t('A NestJS backend uses Prisma and MySQL for relational data. Role-based access controls which academic records a user can see.', 'Backend NestJS dùng Prisma và MySQL cho dữ liệu quan hệ. Phân quyền theo vai trò quyết định mỗi người dùng được xem hồ sơ học tập nào.'),
      ],
    ],
    tags: ['NestJS', 'Vite', 'Tailwind CSS', 'Prisma', 'MySQL', 'TypeScript'],
  },
  {
    id: 'panorama',
    ready: false,
    title: t('Computer Vision & Panorama', 'Thị giác máy tính & Ảnh toàn cảnh'),
    category: t('Computer Vision · Research', 'Thị giác máy tính · Nghiên cứu'),
    demo: 'panorama',
    cover: '/projects/panorama.webp',
    color: '#dbe2ff',
    link: '',
    github: '',
    description:
      t('I explored how overlapping photographs can form a continuous panorama for an interactive virtual tour.', 'Tôi nghiên cứu cách ghép các bức ảnh chồng lấn thành một ảnh toàn cảnh liền mạch cho tour tham quan ảo.'),
    details: [
      [
        t('Finding matches', 'Tìm điểm tương đồng'),
        t('The pipeline uses SURF to detect distinctive keypoints and match features across adjacent images.', 'Quy trình dùng SURF để phát hiện các điểm đặc trưng và đối sánh chúng giữa những ảnh kề nhau.'),
      ],
      [
        t('Stitching the view', 'Ghép ảnh'),
        t('Those correspondences guide image alignment and stitching in OpenCV, creating a continuous view for the interactive tour.', 'Các cặp điểm này dẫn đường cho việc căn chỉnh và ghép ảnh trong OpenCV, tạo góc nhìn liền mạch cho tour tương tác.'),
      ],
    ],
    tags: ['Python', 'OpenCV', 'SURF Algorithm', 'NumPy'],
  },
]
const degree = {
  title: t('Master’s Degree in Computer Science', 'Thạc sĩ Khoa học Máy tính'),
  org: t('HCM City University of Technology and Education', 'Trường Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh'),
  status: t('In progress', 'Đang học'),
  areas: [t('Language processing', 'Xử lý ngôn ngữ'), t('AI & machine learning', 'AI & Học máy'), t('Computer vision', 'Thị giác máy tính')],
  focus:
    t('My research covers natural language processing, AI and machine learning systems, and computer vision. I plan to pursue doctoral and postdoctoral research.', 'Nghiên cứu của tôi gồm xử lý ngôn ngữ tự nhiên, các hệ thống AI và học máy, cùng thị giác máy tính. Tôi dự định tiếp tục nghiên cứu ở bậc tiến sĩ và sau tiến sĩ.'),
}
// Name, issuer, date, drawing in badges.js
const certificates = [
  ['Backend Developer', 'CyberSoft Academy', t('Feb 2024', '02/2024'), 'backend'],
  ['UI/UX Designer', 'Color ME', t('Nov 2023', '11/2023'), 'design'],
  ['Frontend Developer', 'CyberSoft Academy', t('Oct 2023', '10/2023'), 'frontend'],
  [t('APTIS B2 · English Proficiency', 'APTIS B2 · Năng lực tiếng Anh'), t('British Council', 'Hội đồng Anh'), '2024–2026', 'english'],
  [t('University Teaching Methodology', 'Nghiệp vụ sư phạm giảng dạy đại học'), t('Hanoi Pedagogical University 2', 'Trường Đại học Sư phạm Hà Nội 2'), t('Certified', 'Đã cấp chứng chỉ'), 'teaching'],
]

// Labels of the page itself
const ui = {
  title: t(
    'Chau Hoang Kha — Full-Stack Developer & Lecturer',
    'Chau Hoang Kha — Lập trình viên Full-Stack & Giảng viên',
  ),
  description: t(
    'Chau Hoang Kha, full-stack developer and lecturer in Ho Chi Minh City. Explore projects in education, authentication, NLP and computer vision.',
    'Chau Hoang Kha, lập trình viên full-stack và giảng viên tại TP. Hồ Chí Minh. Khám phá các dự án về giáo dục, xác thực, NLP và thị giác máy tính.',
  ),
  menu: {
    about: t('About', 'Giới thiệu'),
    skills: t('Skills', 'Kỹ năng'),
    experience: t('Experience', 'Kinh nghiệm'),
    projects: t('Projects', 'Dự án'),
    education: t('Education', 'Học vấn'),
    contact: t('Contact', 'Liên hệ'),
  },
  hello: t('Hello', 'Xin chào'),
  skip: t('Skip animation', 'Bỏ qua hoạt ảnh'),
  sections: t('Sections', 'Các phần'),
  navigation: t('Navigation', 'Menu điều hướng'),
  language: t('Language', 'Ngôn ngữ'),
  music: t('Background music', 'Nhạc nền'),
  sounds: t('Button sounds', 'Âm thanh nút bấm'),
  musicOn: t('Turn on background music', 'Bật nhạc nền'),
  musicOff: t('Turn off background music', 'Tắt nhạc nền'),
  play: t('Play music', 'Bật nhạc'),
  leave: t('Go to work', 'Đi làm'),
  note: t('Drop this note', 'Thả rơi tờ giấy này'),
  pause: t('Turn off', 'Tắt nhạc'),
  reach: t('Get in touch', 'Liên hệ ngay'),
  introduction: t('Introduction', 'Lời chào'),
  top: t('Back to top', 'Về đầu trang'),
  core: t('Core Stack', 'Công nghệ chính'),
  stack: t('Tech Stack', 'Công nghệ sử dụng'),
  lead: t(
    'I work across the stack, from React interfaces to NestJS APIs and Docker deployments.',
    'Tôi làm việc ở mọi tầng của ứng dụng, từ giao diện React, API NestJS đến triển khai với Docker.',
  ),
  teaching: t('Teaching', 'Giảng dạy'),
  industry: t('Software development', 'Phát triển phần mềm'),
  work: t('Work & Teaching', 'Công việc & Giảng dạy'),
  city: t('Ho Chi Minh City', 'TP. Hồ Chí Minh'),
  background: t('Academic Background', 'Quá trình học tập'),
  certifications: t('Certifications', 'Chứng chỉ'),
  invite: t('Let’s work <br>together!', 'Cùng nhau <br>hợp tác nhé!'),
  open: t(
    'Open to full-stack roles, research collaborations and lecturing opportunities.',
    'Tôi sẵn sàng cho vị trí full-stack, hợp tác nghiên cứu và cơ hội giảng dạy.',
  ),
  email: t('Send email', 'Gửi email'),
  call: t('Call', 'Gọi'),
  cv: t('Download CV', 'Tải CV'),
  footer: t('Full-Stack Developer', 'Lập trình viên Full-Stack'),
  details: t('View project', 'Xem dự án'),
  soon: t('Coming soon', 'Sẽ cập nhật sau'),
  demo: {
    sentiment: {
      input: t('Type a sentence in Vietnamese or English', 'Gõ một câu tiếng Việt hoặc tiếng Anh'),
      samples: t(
        ['The lecturer explains things clearly, I love it!', 'Giao diện đẹp nhưng tải hơi chậm', 'The app is slow and full of bugs'],
        ['Khóa học rất hay, giảng viên nhiệt tình!', 'The app is slow and full of bugs', 'Giao diện đẹp nhưng tải hơi chậm'],
      ),
      languages: [t('Vietnamese', 'Tiếng Việt'), t('English', 'Tiếng Anh')],
      moods: t(['Negative', 'Neutral', 'Positive'], ['Tiêu cực', 'Trung lập', 'Tích cực']),
      note: t('A simulation with a small word list, not the real models.', 'Mô phỏng bằng một từ điển nhỏ, không phải mô hình thật.'),
    },
    advisor: {
      slider: t('GPA alert threshold', 'Ngưỡng cảnh báo GPA'),
      found: t('students need support', 'sinh viên cần hỗ trợ'),
      note: t('Drag the threshold. Sample data.', 'Kéo ngưỡng để thử. Dữ liệu minh họa.'),
    },
    panorama: {
      slider: t('Bring the two photos together', 'Ghép hai bức ảnh lại'),
      found: t('matching points', 'cặp điểm khớp'),
      done: t('One continuous view', 'Một góc nhìn liền mạch'),
      note: t('Drag to stitch the photos.', 'Kéo để ghép ảnh.'),
    },
  },
  back: t('Back to projects', 'Quay lại dự án'),
  live: t('Live view', 'Xem trực tiếp'),
  source: t('Source code', 'Mã nguồn'),
  next: t('Next project', 'Dự án tiếp theo'),
}

// The same content with every t() replaced by the text of one language.
const pick = (value, lang) => {
  if (Array.isArray(value)) return value.map((v) => pick(v, lang))
  if (!value || typeof value !== 'object') return value
  if ('en' in value && 'vi' in value) return value[lang]
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, lang)]))
}
export const content = (lang) =>
  pick({ profile, skills, teaching, industry, projects, degree, certificates, ui }, lang)

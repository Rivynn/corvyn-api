import { CmsFeatureHighlight } from '../entities/cms-section.entity';

export interface DefaultCmsSectionSeed {
  slug: string;
  sectionKey: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  highlights: CmsFeatureHighlight[];
  displayOrder: number;
  isPublished: boolean;
  isSystemDefault: boolean;
}

export const DEFAULT_CMS_SECTIONS: DefaultCmsSectionSeed[] = [
  {
    slug: 'hero-landing',
    sectionKey: 'hero',
    title: 'Wujudkan Proyek & Aktivitas Harian Lebih Cepat dan Terarah',
    subtitle:
      'Satu ruang kerja terpadu untuk memantau progres, mengelola kebutuhanmu, dan terhubung langsung dengan tim.',
    description:
      'Nikmati pengalaman penggunaan yang ringkas, responsif, dan aman di web maupun perangkat mobile. Fokus pada hasil nyata tanpa ribet berpindah-pindah alat.',
    imageUrl: '/api/v1/files/public/cms/hero-showcase.webp',
    ctaLabel: 'Mulai Sekarang',
    ctaUrl: '/register',
    highlights: [
      {
        title: 'Akses Cepat & Responsif',
        description:
          'Buka informasi, pembaruan, dan status layananmu kapan saja dari browser atau ponsel.',
        icon: 'tabler-bolt',
      },
      {
        title: 'Pembaruan Real-Time',
        description:
          'Dapatkan notifikasi langsung setiap ada progres atau informasi penting yang relevan buat kamu.',
        icon: 'tabler-bell-ringing',
      },
    ],
    displayOrder: 1,
    isPublished: true,
    isSystemDefault: true,
  },
  {
    slug: 'tentang-kami',
    sectionKey: 'about',
    title: 'Tentang Kami — Dirancang untuk Kemudahan & Kepercayaanmu',
    subtitle:
      'Kami hadir membantu pengguna dan mitra mendapatkan solusi digital yang jelas, transparan, dan mudah digunakan.',
    description:
      'Setiap fitur dirancang berdasarkan kebutuhan nyata pengguna sehari-hari: alur yang intuitif, keamanan akun terjaga, serta informasi yang selalu mutakhir. Baik kamu baru memulai maupun sedang mengembangkan proyek bersama tim, kamu selalu tahu langkah berikutnya.',
    imageUrl: '/api/v1/files/public/cms/about-benefits.webp',
    ctaLabel: 'Pelajari Layanan Kami',
    ctaUrl: '/#portofolio',
    highlights: [
      {
        title: 'Transparan di Setiap Tahap',
        description:
          'Lihat progres dan detail layanan dengan jelas tanpa istilah teknis yang membingungkan.',
        icon: 'tabler-shield-check',
      },
      {
        title: 'Terhubung dengan Tim Responsif',
        description:
          'Kolaborasi dan komunikasi berjalan mulus agar kebutuhanmu tertangani tepat waktu.',
        icon: 'tabler-users-group',
      },
      {
        title: 'Siap Tumbuh Bersama Kamu',
        description:
          'Fleksibel untuk penggunaan personal hingga kolaborasi tim yang terus berkembang.',
        icon: 'tabler-trending-up',
      },
    ],
    displayOrder: 2,
    isPublished: true,
    isSystemDefault: true,
  },
  {
    slug: 'cta-penutup',
    sectionKey: 'cta',
    title: 'Siap Memulai Pengalaman yang Lebih Teratur?',
    subtitle:
      'Buat akun atau jelajahi hasil karya kami sekarang dan rasakan kemudahannya langsung.',
    description:
      'Mulai gratis dan kelola aktivitas maupun kebutuhan proyekmu dalam satu tempat yang aman dan nyaman.',
    imageUrl: null,
    ctaLabel: 'Buat Akun Gratis',
    ctaUrl: '/register',
    highlights: [],
    displayOrder: 3,
    isPublished: true,
    isSystemDefault: true,
  },
];
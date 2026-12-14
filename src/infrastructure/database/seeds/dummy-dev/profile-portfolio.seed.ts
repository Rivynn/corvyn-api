import { EntityManager } from 'typeorm';
import { PortfolioProjectMemberEntity } from '@modules/users/entities/portfolio-project-member.entity';
import { PortfolioProjectEntity } from '@modules/users/entities/portfolio-project.entity';
import { UserProfileEntity } from '@modules/users/entities/user-profile.entity';
import { UserEntity } from '@modules/users/entities/user.entity';

interface DummyProfileSpec {
  email: string;
  displayName: string;
  birthPlace: string;
  birthDate: string;
  gender: 'male' | 'female' | 'prefer_not_to_say';
  phoneNumber: string;
  city: string;
  headline: string;
  bio: string;
  departmentFocus: string;
  skills: string[];
  socialLinks: {
    github?: string;
    linkedin?: string;
    website?: string;
    instagram?: string;
  };
}

const DUMMY_PROFILES: DummyProfileSpec[] = [
  {
    email: 'team.dev@corvyn.local',
    displayName: 'Tim Corvyn Dev',
    birthPlace: 'Banjarbaru',
    birthDate: '2001-05-14',
    gender: 'male',
    phoneNumber: '+6281200001111',
    city: 'Banjarbaru',
    headline: 'Backend & Full-Stack Builder',
    bio: 'Fokus pada arsitektur backend, API terstruktur, dan sistem kolaborasi tim.',
    departmentFocus: 'Backend & Architecture',
    skills: ['NestJS', 'TypeScript', 'PostgreSQL', 'Next.js', 'Docker'],
    socialLinks: {
      github: 'https://github.com/corvyn-dev',
      website: 'https://corvyn.local',
    },
  },
  {
    email: 'admin.dev@corvyn.local',
    displayName: 'Admin Dev',
    birthPlace: 'Banjarmasin',
    birthDate: '2000-09-20',
    gender: 'prefer_not_to_say',
    phoneNumber: '+6281200002222',
    city: 'Banjarmasin',
    headline: 'Operations & System Admin',
    bio: 'Mengelola operasional sistem, akses pengguna, dan alur kerja internal.',
    departmentFocus: 'Operations & Access',
    skills: ['System Ops', 'RBAC', 'QA'],
    socialLinks: {},
  },
];

export async function seedDummyProfilesAndPortfolio(
  manager: EntityManager,
): Promise<void> {
  const userRepo = manager.getRepository(UserEntity);
  const profileRepo = manager.getRepository(UserProfileEntity);
  const projectRepo = manager.getRepository(PortfolioProjectEntity);
  const memberRepo = manager.getRepository(PortfolioProjectMemberEntity);

  const allUsers = await userRepo.find({ order: { createdAt: 'ASC' } });
  if (allUsers.length === 0) {
    return;
  }

  const byEmail = new Map(allUsers.map((u) => [u.email.toLowerCase(), u]));
  const ownerOrFirst =
    allUsers.find((u) => u.role?.code === 'owner') ?? allUsers[0];
  const teamDummy = byEmail.get('team.dev@corvyn.local') ?? null;
  const adminDummy = byEmail.get('admin.dev@corvyn.local') ?? null;

  const leadUser = teamDummy ?? ownerOrFirst;
  const secondMember =
    adminDummy && adminDummy.id !== leadUser.id
      ? adminDummy
      : (allUsers.find((u) => u.id !== leadUser.id) ?? null);

  for (const spec of DUMMY_PROFILES) {
    const user = byEmail.get(spec.email.toLowerCase());
    if (!user) {
      continue;
    }

    const existing = await profileRepo.findOne({ where: { userId: user.id } });
    if (!existing) {
      await profileRepo.save(
        profileRepo.create({
          userId: user.id,
          displayName: spec.displayName,
          birthPlace: spec.birthPlace,
          birthDate: spec.birthDate,
          gender: spec.gender,
          phoneNumber: spec.phoneNumber,
          city: spec.city,
          headline: spec.headline,
          bio: spec.bio,
          departmentFocus: spec.departmentFocus,
          skills: spec.skills,
          socialLinks: spec.socialLinks,
          timezone: 'Asia/Makassar',
          locale: 'id',
        }),
      );
    }
  }

  if (
    ownerOrFirst &&
    !DUMMY_PROFILES.some((p) => p.email === ownerOrFirst.email)
  ) {
    const existingOwnerProfile = await profileRepo.findOne({
      where: { userId: ownerOrFirst.id },
    });
    if (!existingOwnerProfile) {
      await profileRepo.save(
        profileRepo.create({
          userId: ownerOrFirst.id,
          displayName: ownerOrFirst.ownerLabel ?? ownerOrFirst.fullName,
          birthPlace: 'Banjarbaru',
          birthDate: null,
          gender: 'male',
          phoneNumber: null,
          city: 'Banjarbaru',
          headline: 'Owner & Lead Architect',
          bio: 'Pengelola utama platform dan proyek kolaborasi.',
          departmentFocus: 'Architecture & Product',
          skills: ['NestJS', 'TypeScript', 'Next.js', 'PostgreSQL'],
          socialLinks: {},
          timezone: 'Asia/Makassar',
          locale: 'id',
        }),
      );
    }
  }

  const dummyProjects = [
    {
      slug: 'dummy-corvyn-team-workspace',
      title: 'Corvyn Team Workspace (Dummy)',
      summary:
        'Contoh project kolaborasi tim dengan dokumentasi foto, video, dan link GitHub.',
      description:
        'Project dummy untuk menguji tampilan portofolio tim gabungan beberapa user di landing page maupun detail project.',
      category: 'Team Collaboration',
      coverImageUrl:
        'https://placehold.co/1200x675/0b1f1a/10b981?text=Corvyn+Team+Project',
      githubUrl: 'https://github.com/corvyn-local/team-workspace',
      demoUrl: 'https://demo.corvyn.local/team-workspace',
      techStack: ['NestJS', 'TypeScript', 'PostgreSQL', 'Next.js'],
      media: [
        {
          id: 'dummy-media-img-1',
          type: 'image' as const,
          url: 'https://placehold.co/1200x675/0b1f1a/10b981?text=Screenshot+Dashboard',
          thumbnailUrl: null,
          caption: 'Dokumentasi foto tampilan dashboard tim',
          order: 0,
        },
        {
          id: 'dummy-media-vid-1',
          type: 'video' as const,
          url: 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4',
          thumbnailUrl:
            'https://placehold.co/1200x675/102a24/a7f3d0?text=Video+Preview',
          caption: 'Dokumentasi video alur fitur utama',
          order: 1,
        },
      ],
      startedAt: '2026-11-10',
      finishedAt: null,
      isTeamProject: Boolean(secondMember),
      isPublished: true,
      isFeatured: true,
      displayOrder: 1,
      members: [
        {
          userId: leadUser.id,
          roleInProject: 'Backend & API Lead',
          contributionNote: 'Merancang service, repository, dan validasi data',
          displayOrder: 0,
        },
        ...(secondMember
          ? [
              {
                userId: secondMember.id,
                roleInProject: 'Collaborator',
                contributionNote: 'Kontribusi pengembangan & pengujian modul',
                displayOrder: 1,
              },
            ]
          : []),
      ],
    },
    {
      slug: 'dummy-solo-api-boilerplate',
      title: 'Modular API Service Dummy',
      summary:
        'Contoh project individu milik satu user dengan dokumentasi foto dan repository GitHub.',
      description:
        'Project dummy individu untuk menguji filter project perorangan di portofolio.',
      category: 'Backend Service',
      coverImageUrl:
        'https://placehold.co/1200x675/064e3b/ecfdf5?text=Solo+API+Dummy',
      githubUrl: 'https://github.com/corvyn-local/modular-api-dummy',
      demoUrl: null,
      techStack: ['Node.js', 'TypeScript', 'Zod'],
      media: [
        {
          id: 'dummy-media-img-2',
          type: 'image' as const,
          url: 'https://placehold.co/1200x675/064e3b/ecfdf5?text=API+Docs+Preview',
          thumbnailUrl: null,
          caption: 'Dokumentasi foto kontrak endpoint',
          order: 0,
        },
      ],
      startedAt: '2026-10-15',
      finishedAt: '2026-11-05',
      isTeamProject: false,
      isPublished: true,
      isFeatured: false,
      displayOrder: 2,
      members: [
        {
          userId: leadUser.id,
          roleInProject: 'Sole Developer',
          contributionNote: 'Dibangun dan dikelola secara mandiri',
          displayOrder: 0,
        },
      ],
    },
  ];

  for (const projSpec of dummyProjects) {
    let project = await projectRepo.findOne({ where: { slug: projSpec.slug } });
    if (!project) {
      project = await projectRepo.save(
        projectRepo.create({
          ownerUserId: leadUser.id,
          title: projSpec.title,
          slug: projSpec.slug,
          summary: projSpec.summary,
          description: projSpec.description,
          category: projSpec.category,
          coverImageUrl: projSpec.coverImageUrl,
          githubUrl: projSpec.githubUrl,
          demoUrl: projSpec.demoUrl,
          techStack: projSpec.techStack,
          media: projSpec.media,
          startedAt: projSpec.startedAt,
          finishedAt: projSpec.finishedAt,
          isTeamProject: projSpec.isTeamProject,
          isPublished: projSpec.isPublished,
          isFeatured: projSpec.isFeatured,
          displayOrder: projSpec.displayOrder,
        }),
      );
    }

    for (const m of projSpec.members) {
      const existingMember = await memberRepo.findOne({
        where: { projectId: project.id, userId: m.userId },
      });
      if (!existingMember) {
        await memberRepo.save(
          memberRepo.create({
            projectId: project.id,
            userId: m.userId,
            roleInProject: m.roleInProject,
            contributionNote: m.contributionNote,
            displayOrder: m.displayOrder,
          }),
        );
      }
    }
  }
}

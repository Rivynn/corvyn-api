import { HttpStatus, Injectable } from '@nestjs/common';
import { ActiveActor } from '@common/contracts/actor.type';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import {
  CreatePortfolioProjectInput,
  ListPortfolioQueryInput,
  SyncPortfolioMembersInput,
  UpdatePortfolioProjectInput,
} from '../dto/portfolio.schema';
import { PortfolioProjectMemberEntity } from '../entities/portfolio-project-member.entity';
import { PortfolioProjectEntity } from '../entities/portfolio-project.entity';
import { PortfolioProjectsRepository } from '../repositories/portfolio-projects.repository';
import { UsersRepository } from '../repositories/users.repository';

@Injectable()
export class PortfolioService {
  constructor(
    private readonly projectsRepo: PortfolioProjectsRepository,
    private readonly usersRepo: UsersRepository,
  ) {}

  async listPublicProjects(query: ListPortfolioQueryInput) {
    return this.projectsRepo.paginateProjects(query, { publishedOnly: true });
  }

  async getPublicProjectBySlug(slug: string): Promise<PortfolioProjectEntity> {
    const project = await this.projectsRepo.findPublishedBySlug(slug);
    if (!project) {
      throw DomainException.notFound('PortfolioProject', slug);
    }
    return project;
  }

  async listAllProjects(query: ListPortfolioQueryInput) {
    return this.projectsRepo.paginateProjects(query, { publishedOnly: false });
  }

  async getProjectById(id: string): Promise<PortfolioProjectEntity> {
    return this.projectsRepo.findByIdWithDetailsOrThrow(id);
  }

  async createProject(
    actor: ActiveActor,
    input: CreatePortfolioProjectInput,
  ): Promise<PortfolioProjectEntity> {
    await this.usersRepo.findByIdOrThrow(actor.userId);

    const baseSlug = this.toSlug(input.slug || input.title);
    const uniqueSlug = await this.ensureUniqueSlug(baseSlug);

    const normalizedMedia = [...input.media].sort((a, b) => a.order - b.order);

    const memberEntries = await this.buildMemberEntities(
      actor.userId,
      input.members,
    );

    const saved = await this.projectsRepo.createAndSave({
      ownerUserId: actor.userId,
      title: input.title.trim(),
      slug: uniqueSlug,
      summary: input.summary ?? null,
      description: input.description ?? null,
      category: input.category ?? null,
      coverImageUrl: this.emptyToNull(input.coverImageUrl),
      githubUrl: this.emptyToNull(input.githubUrl),
      demoUrl: this.emptyToNull(input.demoUrl),
      techStack: input.techStack,
      media: normalizedMedia,
      startedAt: input.startedAt ?? null,
      finishedAt: input.finishedAt ?? null,
      isTeamProject: input.isTeamProject ?? memberEntries.length > 1,
      isPublished: input.isPublished ?? true,
      isFeatured: input.isFeatured ?? false,
      displayOrder: input.displayOrder ?? 0,
      members: memberEntries,
    });

    return this.projectsRepo.findByIdWithDetailsOrThrow(saved.id);
  }

  async updateProject(
    actor: ActiveActor,
    projectId: string,
    input: UpdatePortfolioProjectInput,
  ): Promise<PortfolioProjectEntity> {
    const project =
      await this.projectsRepo.findByIdWithDetailsOrThrow(projectId);
    this.assertCanModifyProject(actor, project);

    if (input.title !== undefined) {
      project.title = input.title.trim();
    }
    if (input.slug !== undefined && input.slug.trim()) {
      const normalized = this.toSlug(input.slug);
      if (normalized !== project.slug) {
        project.slug = await this.ensureUniqueSlug(normalized, project.id);
      }
    }
    if (input.summary !== undefined) {
      project.summary = input.summary;
    }
    if (input.description !== undefined) {
      project.description = input.description;
    }
    if (input.category !== undefined) {
      project.category = input.category;
    }
    if (input.coverImageUrl !== undefined) {
      project.coverImageUrl = this.emptyToNull(input.coverImageUrl);
    }
    if (input.githubUrl !== undefined) {
      project.githubUrl = this.emptyToNull(input.githubUrl);
    }
    if (input.demoUrl !== undefined) {
      project.demoUrl = this.emptyToNull(input.demoUrl);
    }
    if (input.techStack !== undefined) {
      project.techStack = input.techStack;
    }
    if (input.media !== undefined) {
      project.media = [...input.media].sort((a, b) => a.order - b.order);
    }
    if (input.startedAt !== undefined) {
      project.startedAt = input.startedAt;
    }
    if (input.finishedAt !== undefined) {
      project.finishedAt = input.finishedAt;
    }
    if (input.isTeamProject !== undefined) {
      project.isTeamProject = input.isTeamProject;
    }
    if (input.isPublished !== undefined) {
      project.isPublished = input.isPublished;
    }
    if (input.isFeatured !== undefined) {
      project.isFeatured = input.isFeatured;
    }
    if (input.displayOrder !== undefined) {
      project.displayOrder = input.displayOrder;
    }

    await this.projectsRepo.createAndSave(project);

    if (input.members !== undefined) {
      await this.syncMembers(actor, projectId, { members: input.members });
    }

    return this.projectsRepo.findByIdWithDetailsOrThrow(projectId);
  }

  async syncMembers(
    actor: ActiveActor,
    projectId: string,
    input: SyncPortfolioMembersInput,
  ): Promise<PortfolioProjectEntity> {
    const project =
      await this.projectsRepo.findByIdWithDetailsOrThrow(projectId);
    this.assertCanModifyProject(actor, project);

    const memberEntities = await this.buildMemberEntities(
      project.ownerUserId,
      input.members,
    );

    project.members = memberEntities;
    project.isTeamProject = memberEntities.length > 1;
    await this.projectsRepo.createAndSave(project);

    return this.projectsRepo.findByIdWithDetailsOrThrow(projectId);
  }

  async deleteProject(
    actor: ActiveActor,
    projectId: string,
  ): Promise<{ deleted: true; id: string }> {
    const project =
      await this.projectsRepo.findByIdWithDetailsOrThrow(projectId);
    this.assertCanModifyProject(actor, project);

    await this.projectsRepo.deleteById(projectId);
    return { deleted: true, id: projectId };
  }

  private assertCanModifyProject(
    actor: ActiveActor,
    project: PortfolioProjectEntity,
  ): void {
    const isOwner = project.ownerUserId === actor.userId;
    const isPrivileged =
      actor.role === 'owner' ||
      actor.role === 'admin' ||
      Boolean(actor.permissions?.includes('portfolio:manage'));

    if (!isOwner && !isPrivileged) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Kamu tidak memiliki izin untuk mengubah project ini',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
  }

  private async buildMemberEntities(
    ownerUserId: string,
    rawMembers?: SyncPortfolioMembersInput['members'],
  ): Promise<PortfolioProjectMemberEntity[]> {
    const mergedMap = new Map<
      string,
      {
        userId: string;
        roleInProject: string;
        contributionNote?: string | null;
        displayOrder: number;
      }
    >();

    mergedMap.set(ownerUserId, {
      userId: ownerUserId,
      roleInProject: 'Lead / Author',
      contributionNote: null,
      displayOrder: 0,
    });

    for (const item of rawMembers ?? []) {
      await this.usersRepo.findByIdOrThrow(item.userId);
      const existing = mergedMap.get(item.userId);
      mergedMap.set(item.userId, {
        userId: item.userId,
        roleInProject:
          item.userId === ownerUserId && !item.roleInProject
            ? 'Lead / Author'
            : item.roleInProject,
        contributionNote:
          item.contributionNote ?? existing?.contributionNote ?? null,
        displayOrder: item.displayOrder,
      });
    }

    return Array.from(mergedMap.values()).map((entry) => {
      const member = new PortfolioProjectMemberEntity();
      member.userId = entry.userId;
      member.roleInProject = entry.roleInProject;
      member.contributionNote = entry.contributionNote;
      member.displayOrder = entry.displayOrder;
      return member;
    });
  }

  private toSlug(value: string): string {
    return (
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 160) || 'project'
    );
  }

  private async ensureUniqueSlug(
    baseSlug: string,
    excludeId?: string,
  ): Promise<string> {
    let candidate = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await this.projectsRepo.findBySlug(candidate);
      if (!existing || existing.id === excludeId) {
        return candidate;
      }
      counter += 1;
      candidate = `${baseSlug.slice(0, 145)}-${counter}`;
    }
  }

  private emptyToNull(value?: string | null): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }
}

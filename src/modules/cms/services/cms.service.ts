import { HttpStatus, Injectable, OnModuleInit } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { DEFAULT_CMS_SECTIONS } from '../constants/default-cms-sections';
import {
  UpdateCmsSectionInput,
  UpsertCmsSectionInput,
} from '../dto/cms.schema';
import { CmsSectionEntity } from '../entities/cms-section.entity';
import { CmsSectionsRepository } from '../repositories/cms-sections.repository';

@Injectable()
export class CmsService implements OnModuleInit {
  private readonly cacheTtlMs = 5 * 60 * 1000;
  private cachedPublicSections: {
    value: CmsSectionEntity[];
    expiresAt: number;
  } | null = null;
  private cachedAllSections: {
    value: CmsSectionEntity[];
    expiresAt: number;
  } | null = null;

  constructor(private readonly cmsRepo: CmsSectionsRepository) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultSections();
  }

  invalidateCache(): void {
    this.cachedPublicSections = null;
    this.cachedAllSections = null;
  }

  async ensureDefaultSections(): Promise<void> {
    for (const seed of DEFAULT_CMS_SECTIONS) {
      const existing = await this.cmsRepo.findBySlug(seed.slug);
      if (!existing) {
        await this.cmsRepo.createAndSave({
          ...seed,
          highlights: [...seed.highlights],
        });
      } else {
        let changed = false;
        if (!existing.title?.trim()) {
          existing.title = seed.title;
          changed = true;
        }
        if (!existing.subtitle?.trim()) {
          existing.subtitle = seed.subtitle;
          changed = true;
        }
        if (!existing.description?.trim()) {
          existing.description = seed.description;
          changed = true;
        }
        if (!existing.isSystemDefault) {
          existing.isSystemDefault = true;
          changed = true;
        }
        if (changed) {
          await this.cmsRepo.createAndSave(existing);
        }
      }
    }
  }

  async getPublicLandingSections(): Promise<CmsSectionEntity[]> {
    const now = Date.now();
    if (this.cachedPublicSections && this.cachedPublicSections.expiresAt > now) {
      return this.cachedPublicSections.value;
    }

    await this.ensureDefaultSections();
    const sections = await this.cmsRepo.findAllOrdered(true);
    this.cachedPublicSections = {
      value: sections,
      expiresAt: now + this.cacheTtlMs,
    };
    return sections;
  }

  async getPublicSectionBySlug(slug: string): Promise<CmsSectionEntity> {
    const sections = await this.getPublicLandingSections();
    const found = sections.find((item) => item.slug === slug);
    if (found) {
      return found;
    }

    const section = await this.cmsRepo.findBySlug(slug);
    if (!section || !section.isPublished) {
      throw DomainException.notFound('CmsSection', slug);
    }
    return section;
  }

  async listAllSections(): Promise<CmsSectionEntity[]> {
    const now = Date.now();
    if (this.cachedAllSections && this.cachedAllSections.expiresAt > now) {
      return this.cachedAllSections.value;
    }

    await this.ensureDefaultSections();
    const sections = await this.cmsRepo.findAllOrdered(false);
    this.cachedAllSections = {
      value: sections,
      expiresAt: now + this.cacheTtlMs,
    };
    return sections;
  }

  async createOrUpsertSection(
    input: UpsertCmsSectionInput,
  ): Promise<CmsSectionEntity> {
    const existing = await this.cmsRepo.findBySlug(input.slug);
    if (existing) {
      return this.updateSection(existing.slug, input);
    }

    const created = await this.cmsRepo.createAndSave({
      slug: input.slug,
      sectionKey: input.sectionKey,
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      imageUrl: input.imageUrl ?? null,
      ctaLabel: input.ctaLabel ?? null,
      ctaUrl: input.ctaUrl ?? null,
      highlights: input.highlights ?? [],
      displayOrder: input.displayOrder,
      isPublished: input.isPublished,
      isSystemDefault: false,
    });
    this.invalidateCache();
    return created;
  }

  async updateSection(
    slug: string,
    input: UpdateCmsSectionInput,
  ): Promise<CmsSectionEntity> {
    await this.ensureDefaultSections();
    const section = await this.cmsRepo.findBySlug(slug);
    if (!section) {
      throw DomainException.notFound('CmsSection', slug);
    }

    if (input.sectionKey !== undefined && input.sectionKey.trim()) {
      section.sectionKey = input.sectionKey.trim();
    }
    if (input.title !== undefined && input.title.trim()) {
      section.title = input.title.trim();
    }
    if (input.subtitle !== undefined && input.subtitle.trim()) {
      section.subtitle = input.subtitle.trim();
    }
    if (input.description !== undefined && input.description.trim()) {
      section.description = input.description.trim();
    }
    if (input.imageUrl !== undefined) {
      section.imageUrl = input.imageUrl?.trim() ? input.imageUrl.trim() : null;
    }
    if (input.ctaLabel !== undefined) {
      section.ctaLabel = input.ctaLabel?.trim() ? input.ctaLabel.trim() : null;
    }
    if (input.ctaUrl !== undefined) {
      section.ctaUrl = input.ctaUrl?.trim() ? input.ctaUrl.trim() : null;
    }
    if (input.highlights !== undefined) {
      section.highlights = input.highlights;
    }
    if (input.displayOrder !== undefined) {
      section.displayOrder = input.displayOrder;
    }
    if (input.isPublished !== undefined) {
      section.isPublished = section.isSystemDefault ? true : input.isPublished;
    }

    const saved = await this.cmsRepo.createAndSave(section);
    this.invalidateCache();
    return saved;
  }

  async resetSectionToDefault(slug: string): Promise<CmsSectionEntity> {
    const seed = DEFAULT_CMS_SECTIONS.find((item) => item.slug === slug);
    if (!seed) {
      throw DomainException.notFound('DefaultCmsSection', slug);
    }

    const existing = await this.cmsRepo.findBySlug(slug);
    if (!existing) {
      const created = await this.cmsRepo.createAndSave({
        ...seed,
        highlights: [...seed.highlights],
      });
      this.invalidateCache();
      return created;
    }

    Object.assign(existing, {
      sectionKey: seed.sectionKey,
      title: seed.title,
      subtitle: seed.subtitle,
      description: seed.description,
      imageUrl: seed.imageUrl,
      ctaLabel: seed.ctaLabel,
      ctaUrl: seed.ctaUrl,
      highlights: [...seed.highlights],
      displayOrder: seed.displayOrder,
      isPublished: true,
      isSystemDefault: true,
    });

    const saved = await this.cmsRepo.createAndSave(existing);
    this.invalidateCache();
    return saved;
  }

  async deleteSection(slug: string): Promise<{ deleted: true; slug: string }> {
    const section = await this.cmsRepo.findBySlug(slug);
    if (!section) {
      throw DomainException.notFound('CmsSection', slug);
    }

    if (section.isSystemDefault) {
      throw new DomainException({
        code: ERROR_CODES.FORBIDDEN,
        message: `Section default "${slug}" tidak boleh dihapus`,
        statusCode: HttpStatus.FORBIDDEN,
      });
    }

    await this.cmsRepo.deleteById(section.id);
    this.invalidateCache();
    return { deleted: true, slug };
  }
}
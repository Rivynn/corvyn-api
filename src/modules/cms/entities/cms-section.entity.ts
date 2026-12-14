import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@infrastructure/database/base.entity';

export interface CmsFeatureHighlight {
  title: string;
  description: string;
  icon?: string;
}

@Entity('cms_sections')
@Index('uq_cms_sections_slug', ['slug'], { unique: true })
@Index('idx_cms_sections_active_order', ['isPublished', 'displayOrder'])
export class CmsSectionEntity extends BaseEntity {
  @Column({ name: 'slug', type: 'varchar', length: 80 })
  slug!: string;

  @Column({ name: 'section_key', type: 'varchar', length: 64 })
  sectionKey!: string;

  @Column({ name: 'title', type: 'varchar', length: 180 })
  title!: string;

  @Column({ name: 'subtitle', type: 'varchar', length: 280 })
  subtitle!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl?: string | null;

  @Column({ name: 'cta_label', type: 'varchar', length: 80, nullable: true })
  ctaLabel?: string | null;

  @Column({ name: 'cta_url', type: 'varchar', length: 300, nullable: true })
  ctaUrl?: string | null;

  @Column({ name: 'highlights', type: 'json' })
  highlights!: CmsFeatureHighlight[];

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder!: number;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @Column({ name: 'is_system_default', type: 'boolean', default: false })
  isSystemDefault!: boolean;
}
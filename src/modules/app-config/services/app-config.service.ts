import { HttpStatus, Injectable, OnModuleInit } from '@nestjs/common';
import { DomainException } from '@common/errors/domain.exception';
import { ERROR_CODES } from '@common/errors/error-codes';
import { DEFAULT_APP_CONFIG } from '../constants/default-app-config';
import { UpdateAppConfigInput } from '../dto/app-config.schema';
import { AppConfigEntity } from '../entities/app-config.entity';
import { AppConfigRepository } from '../repositories/app-config.repository';

export interface PublicAppConfigView {
  appName: string;
  appShortName: string;
  tagline: string;
  logoUrl: string;
  logoDarkUrl: string;
  faviconUrl: string;
  supportEmail: string;
  supportPhone: string;
  defaultLocale: string;
  defaultTimezone: string;
  maintenance: {
    enabled: boolean;
    title: string;
    message: string;
    estimatedEndAt: Date | null;
    allowBypass: boolean;
  };
}

@Injectable()
export class AppConfigService implements OnModuleInit {
  private readonly cacheTtlMs = 5 * 60 * 1000;
  private cachedEntity: { value: AppConfigEntity; expiresAt: number } | null =
    null;
  private cachedPublic: {
    value: PublicAppConfigView;
    expiresAt: number;
  } | null = null;

  constructor(private readonly appConfigRepo: AppConfigRepository) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultConfig();
  }

  invalidateCache(): void {
    this.cachedEntity = null;
    this.cachedPublic = null;
  }

  async ensureDefaultConfig(): Promise<AppConfigEntity> {
    const existing = await this.appConfigRepo.findPrimary();
    if (existing) {
      return this.sanitizeNonEmptyFields(existing);
    }

    return this.appConfigRepo.createAndSave({
      ...DEFAULT_APP_CONFIG,
      maintenanceEstimatedEndAt: DEFAULT_APP_CONFIG.maintenanceEstimatedEndAt,
    });
  }

  async getPublicConfig(): Promise<PublicAppConfigView> {
    const now = Date.now();
    if (this.cachedPublic && this.cachedPublic.expiresAt > now) {
      return this.cachedPublic.value;
    }

    const cfg = await this.getAdminConfig();
    const publicView: PublicAppConfigView = {
      appName: cfg.appName,
      appShortName: cfg.appShortName,
      tagline: cfg.tagline,
      logoUrl: cfg.logoUrl,
      logoDarkUrl: cfg.logoDarkUrl,
      faviconUrl: cfg.faviconUrl,
      supportEmail: cfg.supportEmail,
      supportPhone: cfg.supportPhone,
      defaultLocale: cfg.defaultLocale,
      defaultTimezone: cfg.defaultTimezone,
      maintenance: {
        enabled: cfg.maintenanceMode,
        title: cfg.maintenanceTitle,
        message: cfg.maintenanceMessage,
        estimatedEndAt: cfg.maintenanceEstimatedEndAt ?? null,
        allowBypass: cfg.maintenanceAllowBypass,
      },
    };

    this.cachedPublic = {
      value: publicView,
      expiresAt: now + this.cacheTtlMs,
    };

    return publicView;
  }

  async getAdminConfig(): Promise<AppConfigEntity> {
    const now = Date.now();
    if (this.cachedEntity && this.cachedEntity.expiresAt > now) {
      return this.cachedEntity.value;
    }

    const cfg = await this.ensureDefaultConfig();
    this.cachedEntity = {
      value: cfg,
      expiresAt: now + this.cacheTtlMs,
    };
    return cfg;
  }

  async updateConfig(input: UpdateAppConfigInput): Promise<AppConfigEntity> {
    const cfg = await this.ensureDefaultConfig();

    if (input.appName !== undefined)
      cfg.appName = input.appName || DEFAULT_APP_CONFIG.appName;
    if (input.appShortName !== undefined)
      cfg.appShortName = input.appShortName || DEFAULT_APP_CONFIG.appShortName;
    if (input.tagline !== undefined)
      cfg.tagline = input.tagline || DEFAULT_APP_CONFIG.tagline;
    if (input.logoUrl !== undefined)
      cfg.logoUrl = input.logoUrl || DEFAULT_APP_CONFIG.logoUrl;
    if (input.logoDarkUrl !== undefined)
      cfg.logoDarkUrl = input.logoDarkUrl || DEFAULT_APP_CONFIG.logoDarkUrl;
    if (input.faviconUrl !== undefined)
      cfg.faviconUrl = input.faviconUrl || DEFAULT_APP_CONFIG.faviconUrl;
    if (input.supportEmail !== undefined)
      cfg.supportEmail = input.supportEmail || DEFAULT_APP_CONFIG.supportEmail;
    if (input.supportPhone !== undefined)
      cfg.supportPhone = input.supportPhone || DEFAULT_APP_CONFIG.supportPhone;
    if (input.defaultLocale !== undefined)
      cfg.defaultLocale = input.defaultLocale || DEFAULT_APP_CONFIG.defaultLocale;
    if (input.defaultTimezone !== undefined)
      cfg.defaultTimezone =
        input.defaultTimezone || DEFAULT_APP_CONFIG.defaultTimezone;

    if (input.maintenanceMode !== undefined) {
      cfg.maintenanceMode = input.maintenanceMode;
    }
    if (input.maintenanceTitle !== undefined) {
      cfg.maintenanceTitle =
        input.maintenanceTitle || DEFAULT_APP_CONFIG.maintenanceTitle;
    }
    if (input.maintenanceMessage !== undefined) {
      cfg.maintenanceMessage =
        input.maintenanceMessage || DEFAULT_APP_CONFIG.maintenanceMessage;
    }
    if (input.maintenanceEstimatedEndAt !== undefined) {
      cfg.maintenanceEstimatedEndAt = input.maintenanceEstimatedEndAt
        ? new Date(input.maintenanceEstimatedEndAt)
        : null;
    }
    if (input.maintenanceAllowBypass !== undefined) {
      cfg.maintenanceAllowBypass = input.maintenanceAllowBypass;
    }

    cfg.isLockedDefault = true;
    const saved = await this.appConfigRepo.createAndSave(cfg);
    this.invalidateCache();
    return saved;
  }

  async resetToDefault(): Promise<AppConfigEntity> {
    const cfg = await this.ensureDefaultConfig();
    Object.assign(cfg, {
      appName: DEFAULT_APP_CONFIG.appName,
      appShortName: DEFAULT_APP_CONFIG.appShortName,
      tagline: DEFAULT_APP_CONFIG.tagline,
      logoUrl: DEFAULT_APP_CONFIG.logoUrl,
      logoDarkUrl: DEFAULT_APP_CONFIG.logoDarkUrl,
      faviconUrl: DEFAULT_APP_CONFIG.faviconUrl,
      supportEmail: DEFAULT_APP_CONFIG.supportEmail,
      supportPhone: DEFAULT_APP_CONFIG.supportPhone,
      defaultLocale: DEFAULT_APP_CONFIG.defaultLocale,
      defaultTimezone: DEFAULT_APP_CONFIG.defaultTimezone,
      maintenanceMode: DEFAULT_APP_CONFIG.maintenanceMode,
      maintenanceTitle: DEFAULT_APP_CONFIG.maintenanceTitle,
      maintenanceMessage: DEFAULT_APP_CONFIG.maintenanceMessage,
      maintenanceEstimatedEndAt: DEFAULT_APP_CONFIG.maintenanceEstimatedEndAt,
      maintenanceAllowBypass: DEFAULT_APP_CONFIG.maintenanceAllowBypass,
      isLockedDefault: true,
    });
    const saved = await this.appConfigRepo.createAndSave(cfg);
    this.invalidateCache();
    return saved;
  }

  async preventDeleteConfig(): Promise<never> {
    throw new DomainException({
      code: ERROR_CODES.FORBIDDEN,
      message: 'Konfigurasi utama aplikasi tidak boleh dihapus',
      statusCode: HttpStatus.FORBIDDEN,
    });
  }

  private async sanitizeNonEmptyFields(
    cfg: AppConfigEntity,
  ): Promise<AppConfigEntity> {
    let changed = false;
    if (!cfg.appName?.trim()) {
      cfg.appName = DEFAULT_APP_CONFIG.appName;
      changed = true;
    }
    if (!cfg.logoUrl?.trim()) {
      cfg.logoUrl = DEFAULT_APP_CONFIG.logoUrl;
      changed = true;
    }
    if (!cfg.maintenanceTitle?.trim()) {
      cfg.maintenanceTitle = DEFAULT_APP_CONFIG.maintenanceTitle;
      changed = true;
    }
    if (!cfg.maintenanceMessage?.trim()) {
      cfg.maintenanceMessage = DEFAULT_APP_CONFIG.maintenanceMessage;
      changed = true;
    }
    if (!cfg.isLockedDefault) {
      cfg.isLockedDefault = true;
      changed = true;
    }
    return changed ? this.appConfigRepo.createAndSave(cfg) : cfg;
  }
}
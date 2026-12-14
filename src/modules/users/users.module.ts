import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersController } from './controllers/users.controller';
import { UserEntity } from './entities/user.entity';
import { UsersRepository } from './repositories/users.repository';
import { UsersService } from './services/users.service';
import { UserProfileEntity } from '@modules/users/entities/user-profile.entity';
import { PortfolioProjectEntity } from '@modules/users/entities/portfolio-project.entity';
import { PortfolioProjectMemberEntity } from '@modules/users/entities/portfolio-project-member.entity';
import { UserProfileController } from '@modules/users/controllers/user-profile.controller';
import { PortfolioController } from '@modules/users/controllers/portfolio.controller';
import { PublicPortfolioController } from '@modules/users/controllers/public-portfolio.controller';
import { UserProfilesRepository } from '@modules/users/repositories/user-profiles.repository';
import { PortfolioProjectsRepository } from '@modules/users/repositories/portfolio-projects.repository';
import { UserProfileService } from '@modules/users/services/user-profile.service';
import { PortfolioService } from '@modules/users/services/portfolio.service';
import { FilesModule } from '@modules/files/files.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      UserProfileEntity,
      PortfolioProjectEntity,
      PortfolioProjectMemberEntity,
    ]),
    RbacModule,
    FilesModule
  ],
  controllers: [
    UsersController,
    UserProfileController,
    PortfolioController,
    PublicPortfolioController,
  ],
  providers: [
    UsersRepository,
    UserProfilesRepository,
    PortfolioProjectsRepository,
    UsersService,
    UserProfileService,
    PortfolioService,
  ],
  exports: [
    UsersRepository,
    UserProfilesRepository,
    PortfolioProjectsRepository,
    UsersService,
    UserProfileService,
    PortfolioService,
  ],
})
export class UsersModule {}

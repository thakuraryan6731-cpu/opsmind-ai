import { Test, TestingModule } from '@nestjs/testing';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { UserRole } from '../generated/prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('OrganizationsController', () => {
  let controller: OrganizationsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrganizationsController],
      providers: [
        {
          provide: OrganizationsService,
          useValue: { create: jest.fn() },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<OrganizationsController>(OrganizationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('passes the validated organization name to the service', async () => {
    const organizationsService = {
      create: jest.fn().mockResolvedValue({ id: 'org-new' }),
    };
    const scopedModule = await Test.createTestingModule({
      controllers: [OrganizationsController],
      providers: [
        {
          provide: OrganizationsService,
          useValue: organizationsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    const scopedController =
      scopedModule.get<OrganizationsController>(OrganizationsController);

    await scopedController.create({ name: 'New organization' });

    expect(organizationsService.create).toHaveBeenCalledWith(
      'New organization',
    );
  });

  it('requires the administrator role for organization creation', () => {
    const roles = Reflect.getMetadata('roles', controller.create);

    expect(roles).toEqual([UserRole.ADMIN]);
  });
});

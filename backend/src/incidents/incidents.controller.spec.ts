import { Test, TestingModule } from '@nestjs/testing';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('IncidentsController', () => {
  let controller: IncidentsController;
  let incidentsService: {
    investigate: ReturnType<typeof jest.fn>;
    findInvestigations: ReturnType<typeof jest.fn>;
  };

  beforeEach(async () => {
    incidentsService = {
      investigate: jest.fn(),
      findInvestigations: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [IncidentsController],
      providers: [
        {
          provide: IncidentsService,
          useValue: incidentsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<IncidentsController>(IncidentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('forwards the route incident ID and authenticated organization ID', async () => {
    incidentsService.investigate.mockResolvedValue({ result: 'ok' });

    await expect(
      controller.investigate(
        'incident-1',
        { organizationId: 'organization-1' },
      ),
    ).resolves.toEqual({ result: 'ok' });

    expect(incidentsService.investigate).toHaveBeenCalledWith(
      'incident-1',
      'organization-1',
    );
  });

  it('forwards history requests and returns the service result unchanged', async () => {
    const investigations = [{ id: 'investigation-1' }];
    incidentsService.findInvestigations.mockResolvedValue(investigations);

    await expect(
      controller.findInvestigations(
        'incident-1',
        { organizationId: 'organization-1' },
      ),
    ).resolves.toBe(investigations);

    expect(incidentsService.findInvestigations).toHaveBeenCalledWith(
      'incident-1',
      'organization-1',
    );
  });
});

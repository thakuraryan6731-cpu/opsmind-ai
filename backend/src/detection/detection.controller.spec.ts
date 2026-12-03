import { Test, TestingModule } from '@nestjs/testing';
import { DetectionController } from './detection.controller';
import { DetectionService } from './detection.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { beforeEach, describe, expect, it } from '@jest/globals';

describe('DetectionController', () => {
  let controller: DetectionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DetectionController],
      providers: [
        {
          provide: DetectionService,
          useValue: {},
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<DetectionController>(DetectionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { DetectionService } from './detection.service';
import { PrismaService } from '../prisma/prisma.service';
import { IncidentsService } from '../incidents/incidents.service';
import { beforeEach, describe, expect, it } from '@jest/globals';

describe('DetectionService', () => {
  let service: DetectionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DetectionService,
        {
          provide: PrismaService,
          useValue: {},
        },
        {
          provide: IncidentsService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<DetectionService>(DetectionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

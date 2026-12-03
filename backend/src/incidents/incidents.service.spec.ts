import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { IncidentsService } from './incidents.service';
import { PrismaService } from '../prisma/prisma.service';

describe('IncidentsService', () => {
  let service: IncidentsService;
  let prisma: {
    incident: {
      findFirst: ReturnType<typeof jest.fn>;
    };
    event: {
      findMany: ReturnType<typeof jest.fn>;
    };
    investigation: {
      create: ReturnType<typeof jest.fn>;
      findMany: ReturnType<typeof jest.fn>;
    };
  };

  const now = new Date('2026-11-02T10:00:00.000Z');
  const incident = {
    id: 'incident-1',
    title: 'Payment Failure Spike',
    status: 'OPEN',
    severity: 'HIGH',
    organizationId: 'organization-1',
    totalPayments: 100,
    failedPayments: 20,
    failureRate: 20,
    createdAt: new Date('2026-11-02T09:00:00.000Z'),
  };

  beforeEach(async () => {
    prisma = {
      incident: {
        findFirst: jest.fn().mockResolvedValue(incident),
      },
      event: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      investigation: {
        create: jest.fn().mockResolvedValue({ id: 'investigation-1' }),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<IncidentsService>(IncidentsService);
    jest.useFakeTimers();
    jest.setSystemTime(now);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('persists a successful investigation with the computed evidence and window', async () => {
    prisma.event.findMany.mockResolvedValue([
      {
        type: 'payment.failed',
        source: 'gateway',
        message: 'timeout',
      },
      {
        type: 'payment.failed',
        source: 'gateway',
        message: 'timeout',
      },
      {
        type: 'payment.success',
        source: 'gateway',
        message: 'ok',
      },
    ]);

    const response = await service.investigate(
      'incident-1',
      'organization-1',
    );

    expect(prisma.investigation.create).toHaveBeenCalledWith({
      data: {
        incidentId: 'incident-1',
        generatedAt: now,
        windowStart: new Date('2026-11-02T08:55:00.000Z'),
        windowEnd: new Date('2026-11-02T10:00:00.000Z'),
        analysisWindows: [
          {
            start: '2026-11-02T09:45:00.000Z',
            end: '2026-11-02T10:00:00.000Z',
            source: 'recent',
          },
          {
            start: '2026-11-02T08:55:00.000Z',
            end: '2026-11-02T09:05:00.000Z',
            source: 'incident',
          },
        ],
        eventsExamined: 3,
        failedPayments: 2,
        successfulPayments: 1,
        evidence: {
          incidentTotalPayments: 100,
          incidentFailedPayments: 20,
          incidentFailureRate: 20,
          recentFailedEvents: 2,
          recentSuccessfulEvents: 1,
        },
        recurringErrors: [
          {
            pattern: 'gateway: timeout',
            count: 2,
          },
        ],
        suspectedCauses: [
          'Payment failures occurred during the investigation window. Inspect the recurring errors and their sources.',
          'Repeated failure messages may indicate a shared issue with a payment source or dependency.',
        ],
        recommendations: [
          'Inspect the most frequent failure message and its source first.',
          'Check payment gateway health, timeout rates, and recent deployments before confirming a root cause.',
        ],
        confidence: 'Preliminary — requires verification',
        algorithmVersion: 'v1',
      },
    });
    expect(response.investigation.generatedAt).toBe(
      now.toISOString(),
    );
  });

  it('does not query events or persist when the incident is outside the organization', async () => {
    prisma.incident.findFirst.mockResolvedValue(null);

    await expect(
      service.investigate('incident-1', 'other-organization'),
    ).rejects.toThrow('Incident not found');

    expect(prisma.event.findMany).not.toHaveBeenCalled();
    expect(prisma.investigation.create).not.toHaveBeenCalled();
  });

  it('persists an investigation when no events are found', async () => {
    await service.investigate('incident-1', 'organization-1');

    expect(prisma.investigation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventsExamined: 0,
        failedPayments: 0,
        successfulPayments: 0,
        confidence: 'Insufficient recent evidence',
        algorithmVersion: 'v1',
      }),
    });
  });

  it('propagates investigation persistence failures', async () => {
    const error = new Error('investigation insert failed');
    prisma.investigation.create.mockRejectedValue(error);

    await expect(
      service.investigate('incident-1', 'organization-1'),
    ).rejects.toBe(error);
  });

  it('creates a separate history record for each successful call', async () => {
    await service.investigate('incident-1', 'organization-1');
    await service.investigate('incident-1', 'organization-1');

    expect(prisma.investigation.create).toHaveBeenCalledTimes(2);
  });

  it('stores separate analysis windows when the intervals have a gap', async () => {
    const gapIncident = {
      ...incident,
      createdAt: new Date('2026-11-02T08:00:00.000Z'),
    };
    prisma.incident.findFirst.mockResolvedValue(gapIncident);

    await service.investigate('incident-1', 'organization-1');

    expect(prisma.investigation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        analysisWindows: [
          {
            start: '2026-11-02T09:45:00.000Z',
            end: '2026-11-02T10:00:00.000Z',
            source: 'recent',
          },
          {
            start: '2026-11-02T07:55:00.000Z',
            end: '2026-11-02T08:05:00.000Z',
            source: 'incident',
          },
        ],
      }),
    });
  });

  it('retrieves investigations for the verified incident in descending order', async () => {
    const investigations = [
      { id: 'investigation-2', generatedAt: new Date('2026-11-02T10:00:00.000Z') },
      { id: 'investigation-1', generatedAt: new Date('2026-11-02T09:00:00.000Z') },
    ];
    prisma.investigation.findMany.mockResolvedValue(investigations);

    await expect(
      service.findInvestigations('incident-1', 'organization-1'),
    ).resolves.toBe(investigations);

    expect(prisma.investigation.findMany).toHaveBeenCalledWith({
      where: { incidentId: 'incident-1' },
      orderBy: { generatedAt: 'desc' },
    });
  });

  it('returns an empty array when the verified incident has no history', async () => {
    await expect(
      service.findInvestigations('incident-1', 'organization-1'),
    ).resolves.toEqual([]);
  });

  it('does not query investigation history for an inaccessible incident', async () => {
    prisma.incident.findFirst.mockResolvedValue(null);

    await expect(
      service.findInvestigations('incident-1', 'other-organization'),
    ).rejects.toThrow('Incident not found');

    expect(prisma.investigation.findMany).not.toHaveBeenCalled();
  });

  it('propagates investigation history query failures', async () => {
    const error = new Error('investigation history query failed');
    prisma.investigation.findMany.mockRejectedValue(error);

    await expect(
      service.findInvestigations('incident-1', 'organization-1'),
    ).rejects.toBe(error);
  });
});

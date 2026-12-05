import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { PrismaService } from '../../prisma/prisma.service.js';

export type ApprovalEntity = 'BOM' | 'PO' | 'PR' | 'VendorPayment';
export type ApprovalActionName = 'Submitted' | 'Approved' | 'Rejected';

export async function recordApproval(
  prisma: PrismaService,
  input: {
    entityType: ApprovalEntity;
    entityId: number;
    action: ApprovalActionName;
    actor: string;
    remarks?: string;
  },
): Promise<void> {
  await prisma.approvalHistory.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actor: input.actor,
      remarks: input.remarks ?? null,
    },
  });
}

/**
 * Oracle guard -20002: the approver must not be the submitter.
 * Throws a ForbiddenException whose message keeps the -20002 wording so the
 * frontend can match on it.
 */
export function assertApproverNotSubmitter(
  submittedBy: string | null | undefined,
  actor: string,
): void {
  if (submittedBy && submittedBy === actor) {
    throw new ForbiddenException(
      'Approver cannot be the submitter (-20002)',
    );
  }
}

export function assertStatus(
  actual: string,
  expected: string[],
  what: string,
): void {
  if (!expected.includes(actual)) {
    throw new BadRequestException(
      `${what} must be ${expected.join(' or ')} (current: ${actual})`,
    );
  }
}

export function actorOf(user: unknown): string {
  const u = user as { email?: string; name?: string } | undefined;
  return u?.email ?? u?.name ?? 'system';
}

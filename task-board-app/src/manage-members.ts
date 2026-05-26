/**
 * Demonstrates page member management.
 *
 * Beam pages support a member list — each member has a role and metadata.
 * This is used for access control and collaboration features:
 *   - beamCore.page.addMember() — invite a user to the board.
 *   - beamCore.page.getMembers() — list current members.
 *   - beamCore.page.updateMember() — change a member's role.
 *   - beamCore.page.removeMember() — remove a member.
 *
 * When a page is bridged to a Matrix room, member changes are
 * synchronized — adding a Beam page member invites them to the Matrix
 * room (via matrix-bridge), and vice versa.
 */

import type { BeamCoreClient } from '@beaml1ve/app-sdk';

interface MembersResponse {
  data?: Array<{ userId?: string; role?: string; [key: string]: unknown }>;
  [key: string]: unknown;
}

export async function manageMembers(
  beamCore: BeamCoreClient,
  pageId: string,
): Promise<void> {
  console.log('\nManaging board members...');

  // Add a new member to the board.
  try {
    await beamCore.page.addMember({
      pageId,
      userId: 'dave',
      role: 'editor',
      metadata: { joinedAt: Date.now(), invitedBy: 'alice' },
    });
    console.log('  Added member: dave (editor)');
  } catch (err) {
    console.log(`  addMember: ${(err as Error).message}`);
  }

  // Update a member's role.
  try {
    await beamCore.page.updateMember({
      pageId,
      userId: 'charlie',
      role: 'admin',
    });
    console.log('  Updated member: charlie → admin');
  } catch (err) {
    console.log(`  updateMember: ${(err as Error).message}`);
  }

  // List all members.
  try {
    const members = await beamCore.page.getMembers<MembersResponse>({
      pageId,
    });
    const list = members.data ?? [];
    console.log(`  Current members (${list.length}):`);
    for (const m of list) {
      console.log(`    ${m.userId} — ${m.role}`);
    }
  } catch (err) {
    console.log(`  getMembers: ${(err as Error).message}`);
  }

  // Remove a member.
  try {
    await beamCore.page.removeMember({
      pageId,
      userId: 'dave',
    });
    console.log('  Removed member: dave');
  } catch (err) {
    console.log(`  removeMember: ${(err as Error).message}`);
  }
}

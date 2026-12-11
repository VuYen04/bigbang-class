import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';
import { Assignment } from '../models/Assignment';

const dataFile = new URL('../data/assignments.json', import.meta.url);
let pendingWrite = Promise.resolve();

export function syncAssignmentData(): Promise<void> {
  pendingWrite = pendingWrite.then(async () => {
    const temporaryFile = new URL(`assignments-${randomUUID()}.tmp`, dataFile);
    try {
      const assignments = await Assignment.find().sort({ _id: 1 }).lean();
      await writeFile(temporaryFile, JSON.stringify(assignments, null, 2) + '\n', 'utf8');
      await rename(temporaryFile, dataFile);
    } catch (error) {
      console.error('[Assignments] Không thể cập nhật file JSON:', error);
      await rm(temporaryFile, { force: true }).catch(console.error);
    }
  });
  return pendingWrite;
}

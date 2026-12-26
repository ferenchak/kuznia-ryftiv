// v98: rooms with a task, the Deep run's week, and a guardian's first move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { raceTime, taskAt, TASK_S } from '../src/tasks98.ts';
import { STYLES } from '../src/foeai.ts';
import { roomKind, floorRooms } from '../src/rooms.ts';
test('the fourth room of every ten is a plain one, so a task can stand there', () => { for (let r = 4; r < floorRooms(false, true); r += 10) assert.equal(roomKind(r, false, true), ''); });
test('neighbouring floors and tens never ask the same', () => { for (let d = 1; d <= 30; d++) for (let k = 0; k < 4; k++) { assert.notEqual(taskAt(d, k), taskAt(d + 1, k)); assert.notEqual(taskAt(d, k), taskAt(d, k + 1)); } });
test('a task is short, and more foes give more time', () => { assert.ok(TASK_S.stand <= 20 && TASK_S.circle <= 15); assert.ok(raceTime(20) > raceTime(8) && raceTime(34) <= 60); });
test('ten guardians open with ten different attacks', () => { const first = STYLES.map(s => s.seq[0]); assert.equal(new Set(first).size, first.length); });

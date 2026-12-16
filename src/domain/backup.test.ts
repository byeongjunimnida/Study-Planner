import { describe, expect, it } from 'vitest';
import { BACKUP_TABLES, parseBackup } from './backup';

const tables = () => Object.fromEntries(Object.keys(BACKUP_TABLES).map((t) => [t, [] as object[]])) as Record<string, object[]>;
const file = (over: object = {}) => JSON.stringify({ app: 'study-planner', version: 3, exportedAt: '', tables: tables(), ...over });

describe('백업 파일 확인', () => {
  it('올바른 파일', () => {
    const t = { ...tables(), dayCells: [{ date: '2026-12-16', cells: { 60: { cat: 'a' } } }] };
    expect(parseBackup(file({ tables: t }), 3).tables.dayCells).toHaveLength(1);
  });
  it('요일 구분이 없던 백업의 템플릿은 모든 요일에 들어간다', () => {
    const t = { ...tables(), templateBlocks: [{ id: 'a', start: 36, end: 42, categoryId: 'sleep', label: '' }] };
    expect(parseBackup(file({ tables: t }), 4).tables.templateBlocks).toHaveLength(7);
    expect(() => parseBackup(file({ version: 4, tables: t }), 4)).toThrow('올바르지 않아');
  });
  it('정산이 없던 백업도 가져올 수 있다', () => {
    const { settlements: _none, ...old } = tables();
    expect(parseBackup(file({ version: 4, tables: old }), 5).tables.settlements).toEqual([]);
    expect(() => parseBackup(file({ version: 5, tables: old }), 5)).toThrow('올바르지 않아');
  });
  it('깨진 파일, 다른 파일, 더 새로운 버전', () => {
    expect(() => parseBackup('{', 3)).toThrow('읽을 수 없어요');
    expect(() => parseBackup('[]', 3)).toThrow('백업 파일이 아니에요');
    expect(() => parseBackup(file({ app: 'other' }), 3)).toThrow('백업 파일이 아니에요');
    expect(() => parseBackup(file({ version: 4 }), 3)).toThrow('새로운 버전');
  });
  it('표가 빠졌거나 행이 잘못되었거나 키가 겹치면 거부한다', () => {
    const bad = (patch: object) => () => parseBackup(file({ tables: { ...tables(), ...patch } }), 3);
    expect(bad({ strokes: undefined })).toThrow('올바르지 않아');
    expect(bad({ days: [{ date: 1 }] })).toThrow('올바르지 않아');
    expect(bad({ strokes: [{ id: 's', surface: 'day:x', points: ['1'] }] })).toThrow('올바르지 않아');
    expect(bad({ distractions: [{ id: 'a' }, { id: 'a' }] })).toThrow('올바르지 않아');
  });
});

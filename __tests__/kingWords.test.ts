import {describe, it, expect} from '@jest/globals';
import {allWords} from '../src/data/wordDatabase';
import {kingWords, kingStats, searchKingWords} from '../src/data/kingWords';

describe('王中王词汇', () => {
  const wordIds = new Set(allWords.map(w => w.id));

  it('精选数量在 200-300 之间', () => {
    expect(kingWords.length).toBeGreaterThanOrEqual(200);
    expect(kingWords.length).toBeLessThanOrEqual(300);
  });

  it('每个王中王词都真实发散出词，且按发散量降序', () => {
    for (const king of kingWords) {
      expect(king.leverage).toBeGreaterThanOrEqual(1);
      expect(king.derivedWords.length).toBe(king.leverage);
    }
    for (let i = 1; i < kingWords.length; i++) {
      expect(kingWords[i - 1].leverage).toBeGreaterThanOrEqual(
        kingWords[i].leverage,
      );
    }
  });

  it('发散词全是词库内真实词且无重复、不含锚点自身', () => {
    for (const king of kingWords) {
      const ids = king.derivedWords.map(w => w.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain(king.anchor.id);
      for (const id of ids) {
        expect(wordIds.has(id)).toBe(true);
      }
    }
  });

  it('统计数据自洽', () => {
    expect(kingStats.totalKings).toBe(kingWords.length);
    expect(kingStats.maxLeverage).toBe(kingWords[0].leverage);
    expect(kingStats.totalDerived).toBeGreaterThan(kingStats.maxLeverage);
  });

  it('搜索可按核心词命中', () => {
    expect(searchKingWords('').length).toBe(kingWords.length);
    const first = kingWords[0];
    expect(searchKingWords(first.core).some(k => k.key === first.key)).toBe(
      true,
    );
  });
});

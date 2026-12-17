import {Word} from './types';
import {
  allWords,
  coreRoots,
  getWordsByRoot,
  prefixes,
  suffixes,
} from './wordDatabase';
import {getFamilyWords} from './wordFamilies';

// ==================== 王中王词汇 ====================
// 从现有词库算法精选「学会 1 个、看懂一串」的高杠杆核心词：
//  1) 词根型：149 个核心词根，用家族中最短的单词做锚点；
//  2) 基词型：词库里本身能靠前后缀裂变出其他词的基词（happy→happiness/unhappy）。
// 发散词数不是手工填写，而是从 5876 词真实词库反查：
//  同根家族 ∪ 词素命中 ∪ 后缀派生 ∪ 前缀派生 ∪ 派生词家族，去重后计数。

export type KingCategory = 'root' | 'base';

export interface KingWord {
  key: string;
  core: string;
  meaning: string;
  origin: string;
  anchor: Word;
  category: KingCategory;
  leverage: number;
  derivedWords: Word[];
  tip: string;
}

const STOP_CHARS = new Set('的地得者性化人物使有是不在为与和或'.split(''));

const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/^-+|-+$/g, '')
    .replace(/[^a-z]/g, '');

// 语义校验：后缀只是衣服，词义没变——两词中文释义必须共享实义字，挡住纯拼写巧合。
const meaningRelated = (a: Word, b: Word): boolean => {
  const charsA = new Set(
    a.meaning.split('').filter(c => /[一-鿿]/.test(c) && !STOP_CHARS.has(c)),
  );
  for (const c of b.meaning) {
    if (charsA.has(c) && !STOP_CHARS.has(c)) {
      return true;
    }
  }
  return false;
};

const wordById = new Map<number, Word>();
const wordByText = new Map<string, Word>();
for (const w of allWords) {
  wordById.set(w.id, w);
  const key = w.word.toLowerCase();
  if (!wordByText.has(key)) {
    wordByText.set(key, w);
  }
}

// 词素反查表：某个词素出现在哪些词里（root:spect → inspect/spectator/…）
const morphemeIndex = new Map<string, Set<number>>();
for (const w of allWords) {
  for (const m of w.morphemes) {
    for (const variant of m.text.split('/')) {
      const key = normalize(variant);
      if (key.length < 2) {
        continue;
      }
      let ids = morphemeIndex.get(key);
      if (!ids) {
        ids = new Set<number>();
        morphemeIndex.set(key, ids);
      }
      ids.add(w.id);
    }
  }
}

const suffixVariants: string[] = [
  's',
  'es',
  'ed',
  'ing',
  'er',
  'or',
  'est',
  'ly',
  'ness',
  'ment',
  'tion',
  'sion',
  'ation',
  'ition',
  'ication',
  'al',
  'ial',
  'ous',
  'ive',
  'able',
  'ible',
  'ful',
  'less',
  'ish',
  'ity',
  'ty',
  'acy',
  'ancy',
  'ency',
  'age',
  'ery',
  'ory',
  'en',
  'ize',
  'ise',
  'ization',
  'isation',
  'ship',
  'hood',
  'dom',
  'ward',
  'wards',
  'like',
  'y',
];
for (const s of suffixes) {
  for (const v of s.suffix.split('/')) {
    const key = normalize(v);
    if (key && !suffixVariants.includes(key)) {
      suffixVariants.push(key);
    }
  }
}

const prefixVariants: string[] = [];
for (const p of prefixes) {
  for (const v of p.prefix.split('/')) {
    const key = normalize(v);
    if (key && !prefixVariants.includes(key)) {
      prefixVariants.push(key);
    }
  }
}

// base + 后缀的候选拼写：直接拼接 / 去尾 e / y→i
const derivedForms = (base: string, suffix: string): string[] => {
  const forms = [base + suffix];
  if (base.endsWith('e')) {
    forms.push(base.slice(0, -1) + suffix);
  }
  if (base.endsWith('y')) {
    forms.push(base.slice(0, -1) + 'i' + suffix);
  }
  return forms;
};

const computeDerived = (
  coreKey: string,
  anchor: Word,
  rootId?: string,
): Word[] => {
  const ids = new Set<number>();

  if (rootId) {
    for (const w of getWordsByRoot(rootId)) {
      ids.add(w.id);
    }
  }

  for (const variant of coreKey.split('/')) {
    const key = normalize(variant);
    if (key.length < 2) {
      continue;
    }
    const matched = morphemeIndex.get(key);
    if (matched) {
      for (const id of matched) {
        const candidate = wordById.get(id);
        // 词素命中可能来自自动拆解的噪音（ver 命中 fever），用释义共字再过滤一层
        if (candidate && meaningRelated(anchor, candidate)) {
          ids.add(id);
        }
      }
    }
  }

  for (const w of getFamilyWords(anchor.id)) {
    ids.add(w.id);
  }

  const base = anchor.word.toLowerCase();
  for (const s of suffixVariants) {
    for (const form of derivedForms(base, s)) {
      const derived = wordByText.get(form);
      if (
        derived &&
        derived.id !== anchor.id &&
        meaningRelated(anchor, derived)
      ) {
        ids.add(derived.id);
      }
    }
  }
  for (const p of prefixVariants) {
    const derived = wordByText.get(p + base);
    if (
      derived &&
      derived.id !== anchor.id &&
      meaningRelated(anchor, derived)
    ) {
      ids.add(derived.id);
    }
  }

  ids.delete(anchor.id);
  return Array.from(ids)
    .map(id => wordById.get(id))
    .filter((w): w is Word => !!w)
    .sort((a, b) => b.frequency - a.frequency);
};

const candidates = new Map<string, KingWord>();
const register = (king: KingWord) => {
  const prev = candidates.get(king.key);
  if (!prev || king.leverage > prev.leverage) {
    candidates.set(king.key, king);
  }
};

// 词根型：每个核心词根派生出的整族词
for (const root of coreRoots) {
  const family = getWordsByRoot(root.id);
  if (family.length === 0) {
    continue;
  }
  const anchor = [...family].sort(
    (a, b) => a.word.length - b.word.length || b.frequency - a.frequency,
  )[0];
  const derived = computeDerived(root.root, anchor, root.id);
  const samples = derived
    .slice(0, 3)
    .map(w => w.word)
    .join(' / ');
  register({
    key: normalize(root.root.split('/')[0]) || root.id,
    core: root.root,
    meaning: root.meaning,
    origin: root.origin,
    anchor,
    category: 'root',
    leverage: derived.length,
    derivedWords: derived,
    tip: samples
      ? `记住 ${root.root}=${root.meaning}，${samples} 一通百通`
      : `记住 ${root.root}=${root.meaning}，整族词一起拿下`,
  });
}

// 基词型：本身能靠词缀裂变的短基词
for (const w of allWords) {
  const len = w.word.length;
  const key = normalize(w.word);
  if (len < 3 || len > 14 || key.length < 3) {
    continue;
  }
  if (w.morphemes.length > 2) {
    continue;
  }
  if (candidates.has(key)) {
    continue;
  }
  const derived = computeDerived(key, w);
  if (derived.length < 1) {
    continue;
  }
  const samples = derived
    .slice(0, 3)
    .map(d => d.word)
    .join(' / ');
  register({
    key,
    core: w.word,
    meaning: w.meaning,
    origin: '基词 + 词缀',
    anchor: w,
    category: 'base',
    leverage: derived.length,
    derivedWords: derived,
    tip: `先记 ${w.word}，再加词缀裂变出 ${samples} 等 ${derived.length} 词`,
  });
}

const ranked = Array.from(candidates.values()).sort(
  (a, b) => b.leverage - a.leverage || b.anchor.frequency - a.anchor.frequency,
);

const TARGET_COUNT = 260;
export const kingWords: KingWord[] = ranked.slice(0, TARGET_COUNT);

const derivedIdSet = new Set<number>();
let leverageSum = 0;
for (const king of kingWords) {
  leverageSum += king.leverage;
  for (const w of king.derivedWords) {
    derivedIdSet.add(w.id);
  }
}

export const kingStats = {
  totalKings: kingWords.length,
  totalDerived: derivedIdSet.size,
  maxLeverage: kingWords[0]?.leverage ?? 0,
  avgLeverage: kingWords.length
    ? Math.round(leverageSum / kingWords.length)
    : 0,
};

export const searchKingWords = (query: string): KingWord[] => {
  const q = query.trim().toLowerCase();
  if (!q) {
    return kingWords;
  }
  return kingWords.filter(
    king =>
      king.core.toLowerCase().includes(q) ||
      king.meaning.includes(query.trim()) ||
      king.anchor.word.toLowerCase().includes(q) ||
      king.derivedWords.some(w => w.word.toLowerCase().includes(q)),
  );
};

import React, {useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {theme, useAppTheme, ThemeColors} from '../theme';
import {Word} from '../data/types';
import {kingStats, KingWord, searchKingWords} from '../data/kingWords';
import {useResponsive} from '../utils/responsive';
import {speak} from '../utils/speech';

type Nav = NativeStackNavigationProp<{WordDetail: {word: Word}}>;
type SortKey = 'leverage' | 'name' | 'level';
type CategoryFilter = 'all' | KingWord['category'];

const SORTS: {key: SortKey; label: string}[] = [
  {key: 'leverage', label: '发散量'},
  {key: 'name', label: '字母序'},
  {key: 'level', label: '难度'},
];

const CATEGORIES: {key: CategoryFilter; label: string}[] = [
  {key: 'all', label: '全部'},
  {key: 'root', label: '词根之王'},
  {key: 'base', label: '基词之王'},
];

const PAGE_SIZE = 24;

export const KingWordsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {colors} = useAppTheme();
  const responsive = useResponsive();
  const styles = useMemo(
    () => createStyles(colors, responsive.contentMaxWidth),
    [colors, responsive.contentMaxWidth],
  );
  const navigation = useNavigation<Nav>();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('leverage');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<KingWord | null>(null);

  const filtered = useMemo(() => {
    const base = searchKingWords(query).filter(
      king => category === 'all' || king.category === category,
    );
    if (sort === 'leverage') {
      return base;
    }
    return [...base].sort((a, b) =>
      sort === 'name'
        ? a.core.localeCompare(b.core)
        : a.anchor.level - b.anchor.level,
    );
  }, [query, sort, category]);

  const visible = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );
  const hasMore = visibleCount < filtered.length;

  const applyFilter = (updater: () => void) => {
    updater();
    setVisibleCount(PAGE_SIZE);
  };

  const renderCard = ({item}: {item: KingWord}) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setSelected(item)}
      activeOpacity={0.7}
      accessibilityLabel={`${item.core}，${item.meaning}，可发散 ${item.leverage} 词`}
      accessibilityRole="button">
      <View style={styles.cardHead}>
        <Text
          style={[
            styles.categoryTag,
            {
              backgroundColor:
                item.category === 'root'
                  ? colors.primaryLight
                  : colors.secondaryLight,
              color:
                item.category === 'root' ? colors.primary : colors.secondary,
            },
          ]}>
          {item.category === 'root' ? '词根' : '基词'}
        </Text>
        <Text style={styles.leverageTag}>×{item.leverage}</Text>
      </View>
      <Text style={styles.cardWord}>{item.core}</Text>
      <Text style={styles.cardMeaning} numberOfLines={1}>
        {item.meaning}
      </Text>
      <Text style={styles.cardSample} numberOfLines={1}>
        {item.derivedWords
          .slice(0, 3)
          .map(w => w.word)
          .join(' · ')}
      </Text>
    </TouchableOpacity>
  );

  const ListHeader = (
    <View style={styles.header}>
      <Text style={styles.title}>王中王词汇</Text>
      <Text style={styles.subtitle}>
        学会 1 个核心词，看懂一串派生词 —— 以小搏大
      </Text>

      <View style={styles.statsCard}>
        <View style={styles.stat}>
          <Text style={[styles.statNum, {color: colors.primary}]}>
            {kingStats.totalKings}
          </Text>
          <Text style={styles.statLabel}>王中王词</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, {color: colors.secondary}]}>
            {kingStats.totalDerived}
          </Text>
          <Text style={styles.statLabel}>可发散词</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, styles.statNumWarm]}>
            ×{kingStats.avgLeverage}
          </Text>
          <Text style={styles.statLabel}>平均杠杆</Text>
        </View>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="搜核心词或派生词..."
          placeholderTextColor={colors.textTertiary}
          value={query}
          onChangeText={text => applyFilter(() => setQuery(text))}
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="搜索王中王词汇"
          accessibilityHint="可搜核心词、中文释义或它发散出的词"
        />
        {query.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => applyFilter(() => setQuery(''))}
            accessibilityLabel="清除搜索"
            accessibilityRole="button">
            <Text style={styles.clearText}>{'\u2715'}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterRow}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat.key}
            style={[
              styles.filterChip,
              category === cat.key && styles.filterChipActive,
            ]}
            onPress={() => applyFilter(() => setCategory(cat.key))}
            accessibilityRole="tab"
            accessibilityState={{selected: category === cat.key}}>
            <Text
              style={[
                styles.filterText,
                category === cat.key && styles.filterTextActive,
              ]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>排序</Text>
        {SORTS.map(s => (
          <TouchableOpacity
            key={s.key}
            style={[styles.sortChip, sort === s.key && styles.sortChipActive]}
            onPress={() => applyFilter(() => setSort(s.key))}
            accessibilityRole="tab"
            accessibilityState={{selected: sort === s.key}}>
            <Text
              style={[
                styles.sortText,
                sort === s.key && styles.sortTextActive,
              ]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.resultCount}>
        共 {filtered.length} 个 · 已显示 {visible.length} 个
      </Text>
    </View>
  );

  const ListFooter = hasMore ? (
    <TouchableOpacity
      style={styles.loadMore}
      onPress={() => setVisibleCount(c => c + PAGE_SIZE)}
      accessibilityLabel="加载更多王中王词汇"
      accessibilityRole="button">
      <Text style={styles.loadMoreText}>
        加载更多（还有 {filtered.length - visible.length} 个）↓
      </Text>
    </TouchableOpacity>
  ) : filtered.length > PAGE_SIZE ? (
    <Text style={styles.endText}>
      已经到底了 · 共 {filtered.length} 个王中王
    </Text>
  ) : null;

  return (
    <View style={styles.container}>
      {/* 固定返回栏：Stack 全局 headerShown=false，必须自己做 */}
      <View style={[styles.topBar, {paddingTop: insets.top + 8}]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          accessibilityLabel="返回"
          accessibilityRole="button">
          <Text style={styles.backText}>‹ 返回</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>王中王</Text>
        <View style={styles.backBtn} />
      </View>

      <FlatList
        data={visible}
        key={responsive.columns}
        numColumns={responsive.columns}
        renderItem={renderCard}
        keyExtractor={item => item.key}
        columnWrapperStyle={
          responsive.columns > 1 ? styles.columnWrapper : undefined
        }
        contentContainerStyle={[
          styles.listContent,
          {paddingBottom: insets.bottom + 40},
        ]}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>没有匹配的王中王词</Text>
          </View>
        }
      />

      <Modal
        visible={selected !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}>
        {selected && (
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              onPress={() => setSelected(null)}
              activeOpacity={1}
              accessibilityLabel="关闭详情"
              accessibilityRole="button"
            />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalTopBar}>
                <TouchableOpacity
                  onPress={() => setSelected(null)}
                  accessibilityLabel="收起详情"
                  accessibilityRole="button">
                  <Text style={styles.modalClose}>✕ 收起</Text>
                </TouchableOpacity>
              </View>
              <ScrollView
                contentContainerStyle={[
                  styles.modalContent,
                  {paddingBottom: insets.bottom + 24},
                ]}>
                <View style={styles.modalHead}>
                  <View style={styles.modalHeadLeft}>
                    <Text style={styles.modalCategory}>
                      {selected.category === 'root'
                        ? '👑 词根之王'
                        : '🧱 基词之王'}
                    </Text>
                    <Text style={styles.modalWord}>{selected.core}</Text>
                    <Text style={styles.modalMeaning}>{selected.meaning}</Text>
                    <Text style={styles.modalOrigin}>{selected.origin}</Text>
                  </View>
                  <View style={styles.modalLeverage}>
                    <Text style={styles.modalLeverageNum}>
                      {selected.leverage}
                    </Text>
                    <Text style={styles.modalLeverageLabel}>发散词</Text>
                  </View>
                </View>

                <View style={styles.tipCard}>
                  <Text style={styles.tipText}>{selected.tip}</Text>
                </View>

                <TouchableOpacity
                  style={styles.anchorRow}
                  onPress={() => speak(selected.anchor.word)}
                  activeOpacity={0.6}
                  accessibilityLabel={`朗读锚点词 ${selected.anchor.word}`}
                  accessibilityRole="button">
                  <Text style={styles.anchorLabel}>代表词</Text>
                  <Text style={styles.anchorWord}>
                    {selected.anchor.word}{' '}
                    <Text style={styles.speaker}>{'\uD83D\uDD0A'}</Text>
                  </Text>
                  <Text style={styles.anchorMeaning}>
                    {selected.anchor.phonetic} {selected.anchor.meaning}
                  </Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>
                  发散引申 · {selected.derivedWords.length} 词
                </Text>
                {selected.derivedWords.map(word => (
                  <TouchableOpacity
                    key={word.id}
                    style={styles.derivedRow}
                    onPress={() => {
                      setSelected(null);
                      navigation.navigate('WordDetail', {word});
                    }}
                    activeOpacity={0.7}
                    accessibilityLabel={`${word.word}，${word.meaning}`}
                    accessibilityRole="button">
                    <View style={styles.derivedLeft}>
                      <Text style={styles.derivedWord}>{word.word}</Text>
                      <Text style={styles.derivedPos}>{word.partOfSpeech}</Text>
                    </View>
                    <Text style={styles.derivedMeaning} numberOfLines={1}>
                      {word.meaning}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
};

const createStyles = (colors: ThemeColors, contentMaxWidth: number) =>
  StyleSheet.create({
    container: {flex: 1, backgroundColor: colors.background},
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingBottom: 10,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    },
    backBtn: {minWidth: 60},
    backText: {fontSize: 15, color: colors.primary, fontWeight: '600'},
    topBarTitle: {fontSize: 17, fontWeight: '700', color: colors.textPrimary},
    listContent: {
      width: '100%',
      maxWidth: contentMaxWidth,
      alignSelf: 'center',
      paddingHorizontal: 20,
      paddingTop: 16,
    },
    header: {marginBottom: 14},
    title: {
      fontSize: 26,
      fontWeight: '800',
      color: colors.textPrimary,
      marginBottom: 2,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 12,
    },
    statsCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: theme.borderRadius.lg,
      paddingVertical: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      ...theme.shadow.sm,
    },
    stat: {flex: 1, alignItems: 'center'},
    statDivider: {width: 1, height: 28, backgroundColor: colors.divider},
    statNum: {fontSize: 21, fontWeight: '800', marginBottom: 2},
    statNumWarm: {color: '#F59E0B'},
    statLabel: {fontSize: 11, color: colors.textTertiary},
    searchRow: {position: 'relative', marginBottom: 10},
    searchInput: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: 11,
      paddingHorizontal: 14,
      paddingRight: 40,
      fontSize: 14,
      color: colors.textPrimary,
      borderWidth: 1,
      borderColor: colors.divider,
      ...theme.shadow.sm,
    },
    clearButton: {position: 'absolute', right: 12, top: 11},
    clearText: {fontSize: 14, color: colors.textTertiary},
    filterRow: {flexDirection: 'row', gap: 8, marginBottom: 10},
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: colors.surfaceLight,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
      ...theme.shadow.colored(colors.primary),
    },
    filterText: {fontSize: 12, color: colors.textSecondary, fontWeight: '600'},
    filterTextActive: {color: '#FFFFFF'},
    sortRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 10,
    },
    sortLabel: {fontSize: 11, color: colors.textTertiary, marginRight: 2},
    sortChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: colors.surfaceLight,
    },
    sortChipActive: {backgroundColor: colors.secondaryLight},
    sortText: {fontSize: 12, color: colors.textSecondary, fontWeight: '600'},
    sortTextActive: {color: colors.secondary},
    resultCount: {fontSize: 11, color: colors.textTertiary},
    columnWrapper: {gap: 10},
    card: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: theme.borderRadius.md,
      padding: 12,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      ...theme.shadow.sm,
    },
    cardHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    categoryTag: {
      fontSize: 10,
      fontWeight: '700',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
    },
    leverageTag: {
      fontSize: 12,
      fontWeight: '800',
      color: '#F59E0B',
    },
    cardWord: {
      fontSize: 21,
      fontWeight: '800',
      color: colors.textPrimary,
      marginBottom: 2,
    },
    cardMeaning: {fontSize: 13, color: colors.textSecondary, marginBottom: 6},
    cardSample: {fontSize: 11, color: colors.textTertiary},
    loadMore: {
      backgroundColor: colors.surface,
      borderRadius: theme.borderRadius.md,
      paddingVertical: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.primary + '40',
      marginBottom: 20,
    },
    loadMoreText: {fontSize: 14, color: colors.primary, fontWeight: '700'},
    endText: {
      fontSize: 12,
      color: colors.textTertiary,
      textAlign: 'center',
      paddingVertical: 20,
    },
    empty: {paddingVertical: 60, alignItems: 'center'},
    emptyText: {fontSize: 14, color: colors.textTertiary},

    modalOverlay: {flex: 1, justifyContent: 'flex-end'},
    modalBackdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.45)'},
    modalSheet: {
      maxHeight: '88%',
      backgroundColor: colors.background,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      width: '100%',
      maxWidth: contentMaxWidth,
      alignSelf: 'center',
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.divider,
      alignSelf: 'center',
      marginTop: 8,
    },
    modalTopBar: {paddingHorizontal: 16, paddingVertical: 8},
    modalClose: {fontSize: 14, color: colors.primary, fontWeight: '600'},
    modalContent: {paddingHorizontal: 20, paddingTop: 8},
    modalHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    modalHeadLeft: {flex: 1, marginRight: 12},
    modalCategory: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary,
      marginBottom: 4,
    },
    modalWord: {
      fontSize: 32,
      fontWeight: '800',
      color: colors.textPrimary,
      marginBottom: 2,
    },
    modalMeaning: {fontSize: 15, color: colors.textSecondary},
    modalOrigin: {fontSize: 11, color: colors.textTertiary, marginTop: 4},
    modalLeverage: {alignItems: 'center'},
    modalLeverageNum: {fontSize: 34, fontWeight: '800', color: '#F59E0B'},
    modalLeverageLabel: {fontSize: 11, color: colors.textTertiary},
    tipCard: {
      backgroundColor: colors.primaryLight,
      borderRadius: theme.borderRadius.md,
      padding: 14,
      marginBottom: 14,
    },
    tipText: {
      fontSize: 13,
      color: colors.primary,
      lineHeight: 20,
      fontWeight: '600',
    },
    anchorRow: {
      backgroundColor: colors.surface,
      borderRadius: theme.borderRadius.md,
      padding: 14,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: colors.cardBorder,
    },
    anchorLabel: {
      fontSize: 10,
      color: colors.textTertiary,
      fontWeight: '700',
      marginBottom: 2,
    },
    anchorWord: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.textPrimary,
      marginBottom: 2,
    },
    speaker: {fontSize: 14},
    anchorMeaning: {fontSize: 12, color: colors.textSecondary},
    sectionTitle: {
      fontSize: 11,
      color: colors.primary,
      fontWeight: '700',
      letterSpacing: 1,
      marginBottom: 10,
    },
    derivedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      marginBottom: 8,
      ...theme.shadow.sm,
    },
    derivedLeft: {flex: 1, marginRight: 12},
    derivedWord: {fontSize: 16, fontWeight: '600', color: colors.textPrimary},
    derivedPos: {fontSize: 10, color: colors.textTertiary, marginTop: 2},
    derivedMeaning: {
      fontSize: 13,
      color: colors.textSecondary,
      maxWidth: '50%',
      textAlign: 'right',
    },
  });

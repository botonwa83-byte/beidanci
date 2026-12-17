import {useWindowDimensions} from 'react-native';

// iPhone Duo 逻辑宽度（pt）：闭合外屏 ≈466，展开内屏 ≈626，展开横屏 ≈890。
// 开合时窗口宽度会实时变化，useWindowDimensions 会触发重渲染，布局随之切换。
export const BREAKPOINTS = {
  compact: 500,
  regular: 700,
} as const;

export type ScreenClass = 'compact' | 'regular' | 'expanded';

export const getScreenClass = (width: number): ScreenClass => {
  if (width < BREAKPOINTS.compact) {
    return 'compact';
  }
  if (width < BREAKPOINTS.regular) {
    return 'regular';
  }
  return 'expanded';
};

// 王中王网格列数：折叠态 1 列，展开内屏 2 列，展开横屏 / iPad 3~4 列。
export const getColumns = (width: number): number => {
  const screenClass = getScreenClass(width);
  if (screenClass === 'compact') {
    return 1;
  }
  if (screenClass === 'regular') {
    return 2;
  }
  return width >= 1000 ? 4 : 3;
};

// 内容区最大宽度：折叠态铺满，展开内屏用满，横屏留出舒适边距但充分利用画布。
export const getContentMaxWidth = (width: number): number => {
  const screenClass = getScreenClass(width);
  if (screenClass === 'compact') {
    return width;
  }
  if (screenClass === 'regular') {
    return Math.min(width, 660);
  }
  return Math.min(width - 48, 1080);
};

export const getHorizontalPadding = (width: number): number => {
  const screenClass = getScreenClass(width);
  if (screenClass === 'compact') {
    return 20;
  }
  if (screenClass === 'regular') {
    return 24;
  }
  return 32;
};

export interface Responsive {
  width: number;
  height: number;
  screenClass: ScreenClass;
  isCompact: boolean;
  isRegular: boolean;
  isExpanded: boolean;
  isLandscape: boolean;
  // width >= 500 对应 iPhone Duo 展开内屏及以上
  isUnfolded: boolean;
  columns: number;
  contentMaxWidth: number;
  horizontalPadding: number;
}

export const useResponsive = (): Responsive => {
  const {width, height} = useWindowDimensions();
  const screenClass = getScreenClass(width);
  return {
    width,
    height,
    screenClass,
    isCompact: screenClass === 'compact',
    isRegular: screenClass === 'regular',
    isExpanded: screenClass === 'expanded',
    isUnfolded: screenClass !== 'compact',
    isLandscape: width > height,
    columns: getColumns(width),
    contentMaxWidth: getContentMaxWidth(width),
    horizontalPadding:
      screenClass === 'compact' ? 20 : screenClass === 'regular' ? 24 : 32,
  };
};

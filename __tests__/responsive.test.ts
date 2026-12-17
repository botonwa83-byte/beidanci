import {describe, it, expect} from '@jest/globals';
import {
  BREAKPOINTS,
  getColumns,
  getContentMaxWidth,
  getHorizontalPadding,
  getScreenClass,
} from '../src/utils/responsive';

describe('iPhone Duo 折叠屏响应式断点', () => {
  it('折叠外屏 / 展开内屏 / 展开横屏分别命中三档', () => {
    expect(getScreenClass(466)).toBe('compact');
    expect(getScreenClass(626)).toBe('regular');
    expect(getScreenClass(890)).toBe('expanded');
  });

  it('断点边界正确', () => {
    expect(getScreenClass(BREAKPOINTS.compact - 1)).toBe('compact');
    expect(getScreenClass(BREAKPOINTS.compact)).toBe('regular');
    expect(getScreenClass(BREAKPOINTS.regular - 1)).toBe('regular');
    expect(getScreenClass(BREAKPOINTS.regular)).toBe('expanded');
  });

  it('网格列数随屏幕展开增加', () => {
    expect(getColumns(466)).toBe(1);
    expect(getColumns(626)).toBe(2);
    expect(getColumns(890)).toBe(3);
    expect(getColumns(1200)).toBe(4);
  });

  it('内容宽度不会超过屏幕宽度且随档位增长', () => {
    expect(getContentMaxWidth(466)).toBe(466);
    expect(getContentMaxWidth(626)).toBe(626);
    expect(getContentMaxWidth(890)).toBeLessThan(890);
    expect(getContentMaxWidth(890)).toBeGreaterThan(getContentMaxWidth(626));
    expect(getHorizontalPadding(890)).toBeGreaterThan(
      getHorizontalPadding(466),
    );
  });
});

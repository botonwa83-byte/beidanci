import 'react-native';
import React from 'react';
import {describe, it, expect, jest} from '@jest/globals';
import renderer, {act} from 'react-test-renderer';

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({goBack: mockGoBack, navigate: jest.fn()}),
}));

jest.mock('../src/utils/speech', () => ({speak: jest.fn()}));

import {KingWordsScreen} from '../src/screens/KingWordsScreen';

const findAllByType = (root: renderer.ReactTestInstance, type: string) =>
  root.findAll(node => node.type === type);

const flatten = (children: any): string =>
  Array.isArray(children)
    ? children.map(flatten).join('')
    : children == null
    ? ''
    : String(children);

const textContent = (root: renderer.ReactTestInstance): string[] =>
  findAllByType(root, 'Text').map(node => flatten(node.props.children));

describe('王中王词汇页面 UX', () => {
  it('渲染固定返回栏', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<KingWordsScreen />);
    });
    const texts = textContent(tree.root);
    expect(texts).toContain('‹ 返回');
    tree.unmount();
  });

  it('默认只显示第一页 24 个词，并提供加载更多', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<KingWordsScreen />);
    });
    const texts = textContent(tree.root);
    expect(texts.some(t => t.includes('已显示 24 个'))).toBe(true);
    expect(texts.some(t => t.includes('加载更多'))).toBe(true);
    tree.unmount();
  });

  it('有分类筛选：全部 / 词根之王 / 基词之王', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<KingWordsScreen />);
    });
    const texts = textContent(tree.root);
    expect(texts).toContain('全部');
    expect(texts).toContain('词根之王');
    expect(texts).toContain('基词之王');
    tree.unmount();
  });
});

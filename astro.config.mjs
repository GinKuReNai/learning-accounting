import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const base = (process.env.SITE_BASE ?? '').replace(/\/$/, '');

export default defineConfig({
  base: base || '/',
  site: process.env.SITE_ORIGIN,
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: '日商簿記の学習室',
      defaultLocale: 'root',
      locales: { root: { label: '日本語', lang: 'ja' } },
      customCss: ['./src/styles/learning.css'],
      pagination: false,
      components: { Search: './src/components/EditionHeaderSearch.astro' },
      sidebar: [
        { label: 'ホーム', slug: '' },
        { label: '第0章 はじめに', slug: 'introduction' },
        { label: '90日ロードマップ', slug: 'roadmap' },
        { label: '60分模試', link: '/grade-3/common/mock/' },
        { label: '学習進捗', link: '/grade-3/common/progress/' },
        { label: '日商簿記3級', items: [
          { label: '試験概要', slug: 'exam' },
          { label: '共通ルート', link: '/grade-3/common/' },
          { label: '2026年度', link: '/grade-3/2026/' },
          { label: '2027年度', link: '/grade-3/2027/' },
          { label: '出題範囲との対応', link: '/grade-3/common/coverage/' },
        ] },
        { label: '日商簿記2級・1級', slug: 'future' },
      ],
    }),
  ],
});

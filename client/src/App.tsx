import React, { useEffect } from 'react';
import { Home } from './Home';
import { Booking, Staff } from './Journey';

export type UI = (english: string, arabic: string) => string;
export type PageProps = { ui: UI; base: string };
export const pageRoutes = ['/', '/book', '/staff', '/pass', '/ar', '/ar/book', '/ar/staff', '/ar/pass'];

export function Brand({ base = '' }: { base?: string }) {
  return <a className="brand" href={base || '/'} aria-label="Waves home">
    <img src="/assets/waves-mark-small.png" alt="" width="52" height="52" />
    <span lang="en" dir="ltr">WAVES<small>BEACH & ISLAND</small></span>
  </a>;
}

export function App({ pathname }: { pathname: string }) {
  const url = new URL(pathname, 'http://waves.invalid');
  const path = url.pathname.replace(/\/$/, '') || '/';
  const arabic = path === '/ar' || path.startsWith('/ar/');
  const base = arabic ? '/ar' : '';
  const page = arabic ? path.slice(3) || '/' : path;
  const ui: UI = (en, ar) => arabic ? ar : en;
  const equivalent = (arabic ? page : `/ar${page === '/' ? '' : page}`) + url.search;
  const known = pageRoutes.includes(path);
  useEffect(() => {
    document.documentElement.lang = arabic ? 'ar' : 'en';
    document.documentElement.dir = arabic ? 'rtl' : 'ltr';
    document.title = ui('Waves Beach & Island — Design preview', 'Waves — معاينة تصميم الشاطئ والجزيرة');
  }, [arabic]);
  return <div className="site" lang={arabic ? 'ar' : 'en'} dir={arabic ? 'rtl' : 'ltr'}>
    <a href="#main" className="skip-link">{ui('Skip to content', 'انتقل للمحتوى')}</a>
    <div className="preview-bar">{ui('DESIGN PREVIEW', 'معاينة التصميم')}<span>{ui('Bookings are not live', 'الحجز مش متاح حاليًا')}</span></div>
    <header className="site-header wrap">
      <Brand base={base} />
      <nav className="desktop-nav" aria-label={ui('Main navigation', 'التنقل الرئيسي')}>
        <a href={`${base || '/'}#experiences`}>{ui('The experiences', 'التجربتين')}</a>
        <a href={`${base || '/'}#journey`}>{ui('Your day, made simple', 'يومك ببساطة')}</a>
        <a href={`${base || '/'}#faq`}>{ui('Good to know', 'قبل ما تيجي')}</a>
      </nav>
      <div className="header-actions">
        <a className="language-link" href={known ? equivalent : arabic ? '/' : '/ar'} lang={arabic ? 'en' : 'ar'} dir={arabic ? 'ltr' : 'rtl'}>{arabic ? 'EN' : 'العربية'}</a>
        <a className="button button-small" href={`${base}/book`}>{ui('Choose your day', 'اختار يومك')}<span aria-hidden="true">↗</span></a>
      </div>
    </header>
    {!known ? <main id="main" className="empty-page wrap"><p className="eyebrow">404</p><h1>{ui('Page not found', 'الصفحة مش موجودة')}</h1><a className="button" href={base || '/'}>{ui('Back to Waves', 'ارجع لـ Waves')}</a></main>
      : page === '/' ? <Home ui={ui} base={base} />
      : page === '/book' ? <Booking ui={ui} base={base} initialExperience={url.searchParams.get('experience')} />
      : page === '/staff' ? <Staff ui={ui} base={base} />
      : <main id="main" className="empty-page wrap"><p className="eyebrow">{ui('YOUR GUEST PASS', 'تذكرة يومك')}</p><h1>{ui('No guest pass issued', 'لسه مفيش تذكرة ضيف')}</h1><p>{ui('A real confirmed reservation is required before a QR pass can be issued. This design preview does not create bookings or passes.', 'لازم حجز مؤكد فعليًا قبل إصدار تذكرة QR. معاينة التصميم دي مش بتعمل حجوزات أو تذاكر.')}</p><a className="button" href={`${base}/book`}>{ui('See the booking direction', 'شوف شكل الحجز')}</a></main>}
    <footer className="site-footer"><div className="wrap footer-inner"><Brand base={base} /><p>{ui('Two experiences. One Waves.', 'تجربتين، وروح Waves واحدة.')}</p><div className="footer-links"><a href={`${base}/pass`}>{ui('Guest pass', 'تذكرة الضيف')}</a><a href={`${base}/staff`}>{ui('Staff check-in', 'تسجيل الوصول للموظفين')}</a><span>{ui('Visual v0 · Not a live service', 'معاينة أولية · مش خدمة فعلية')}</span></div></div></footer>
  </div>;
}

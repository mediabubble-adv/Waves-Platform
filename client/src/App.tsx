import React, { useEffect, useState } from 'react';
import { Home } from './Home';
import { Staff } from './Staff';
import { Pass } from './Pass';
import { Booking } from './Booking';
import { DestinationPage } from './Destination';
import { AboutPage, ContactPage, EventsPage, NewsPage } from './Pages';
import { Icon } from './Icon';

export type UI = (english: string, arabic: string) => string;
export type PageProps = { ui: UI; base: string };
export const pageRoutes = ['/', '/book', '/staff', '/pass', '/beach', '/island', '/about', '/contact', '/events', '/news', '/ar', '/ar/book', '/ar/staff', '/ar/pass', '/ar/beach', '/ar/island', '/ar/about', '/ar/contact', '/ar/events', '/ar/news'];

export function Brand({ base = '' }: { base?: string }) {
  return <a className="brand" href={base || '/'} aria-label="Waves home">
    <img src="/assets/waves-mark-small.png" alt="" width="52" height="52" />
    <span lang="en" dir="ltr">WAVES<small>BEACH & ISLAND</small></span>
  </a>;
}

export function App({ pathname }: { pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const url = new URL(pathname, 'http://waves.invalid');
  const path = url.pathname.replace(/\/$/, '') || '/';
  const arabic = path === '/ar' || path.startsWith('/ar/');
  const base = arabic ? '/ar' : '';
  const page = arabic ? path.slice(3) || '/' : path;
  const ui: UI = (en, ar) => arabic ? ar : en;
  const equivalent = (arabic ? page : `/ar${page === '/' ? '' : page}`) + url.search;
  const known = pageRoutes.includes(path);
  const entering = url.searchParams.get('enter') === '1';
  useEffect(() => {
    document.documentElement.lang = arabic ? 'ar' : 'en';
    document.documentElement.dir = arabic ? 'rtl' : 'ltr';
    document.title = ui('Waves Beach & Island — Design preview', 'Waves — معاينة تصميم الشاطئ والجزيرة');
  }, [arabic]);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  const heroPage = page === '/beach' || page === '/island';
  const links = [
    { href: `${base}/beach`, en: 'Beach', ar: 'الشاطئ' },
    { href: `${base}/island`, en: 'Island', ar: 'الجزيرة' },
    { href: `${base}/events`, en: 'Events', ar: 'الفعاليات' },
    { href: `${base}/news`, en: 'News', ar: 'الأخبار' },
    { href: `${base}/about`, en: 'About', ar: 'عننا' },
    { href: `${base}/contact`, en: 'Contact', ar: 'تواصل' },
  ];
  return <div className={`site${entering ? ' is-entering' : ''}${heroPage ? ' site-hero' : ''}`} lang={arabic ? 'ar' : 'en'} dir={arabic ? 'rtl' : 'ltr'}>
    <a href="#main" className="skip-link">{ui('Skip to content', 'انتقل للمحتوى')}</a>
    <div className="site-chrome">
      <div className="preview-bar">{ui('DESIGN PREVIEW', 'معاينة التصميم')}<span>{ui('Bookings are not live', 'الحجز مش متاح حاليًا')}</span></div>
      <header className="site-header wrap">
        <Brand base={base} />
        <nav className="desktop-nav" aria-label={ui('Main navigation', 'التنقل الرئيسي')}>
          {links.map(link => <a key={link.href} href={link.href} aria-current={path === link.href ? 'page' : undefined}>{ui(link.en, link.ar)}</a>)}
        </nav>
        <div className="header-actions">
          <a className="language-link" href={known ? equivalent : arabic ? '/' : '/ar'} lang={arabic ? 'en' : 'ar'} dir={arabic ? 'ltr' : 'rtl'}>{arabic ? 'EN' : 'العربية'}</a>
          <a className="button button-small" href={`${base}/book`}>{ui('Choose your day', 'اختار يومك')}<span aria-hidden="true">↗</span></a>
          <button type="button" className="menu-toggle" aria-expanded={menuOpen} aria-controls="mobile-nav" aria-label={menuOpen ? ui('Close menu', 'اقفل القائمة') : ui('Open menu', 'افتح القائمة')} onClick={() => setMenuOpen(open => !open)}>
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </header>
      <div className="scroll-progress" aria-hidden="true" />
    </div>
    <div className="site-chrome-spacer" aria-hidden="true" />

    <nav id="mobile-nav" className={`mobile-nav${menuOpen ? ' is-open' : ''}`} aria-label={ui('Mobile navigation', 'القائمة')} aria-hidden={!menuOpen}>
      {links.map(link => <a key={link.href} href={link.href} tabIndex={menuOpen ? 0 : -1} aria-current={path === link.href ? 'page' : undefined}>{ui(link.en, link.ar)}</a>)}
      <a className="mobile-nav-cta" href={`${base}/book`} tabIndex={menuOpen ? 0 : -1}>{ui('Choose your day', 'اختار يومك')}<span aria-hidden="true">↗</span></a>
    </nav>

    {!known ? <main id="main" className="empty-page wrap"><p className="eyebrow">404</p><h1>{ui('Page not found', 'الصفحة مش موجودة')}</h1><a className="button" href={base || '/'}>{ui('Back to Waves', 'ارجع لـ Waves')}</a></main>
      : page === '/' ? <Home ui={ui} base={base} />
      : page === '/book' ? <Booking ui={ui} base={base} initialExperience={url.searchParams.get('experience')} />
      : page === '/beach' ? <DestinationPage ui={ui} base={base} experience="beach" />
      : page === '/island' ? <DestinationPage ui={ui} base={base} experience="island" />
      : page === '/staff' ? <Staff ui={ui} base={base} />
      : page === '/about' ? <AboutPage ui={ui} base={base} />
      : page === '/contact' ? <ContactPage ui={ui} base={base} />
      : page === '/events' ? <EventsPage ui={ui} base={base} />
      : page === '/news' ? <NewsPage ui={ui} base={base} />
      : <Pass ui={ui} base={base} />}
    <footer className="site-footer"><div className="wrap footer-inner"><Brand base={base} /><p>{ui('Two experiences. One Waves.', 'تجربتين، وروح Waves واحدة.')}</p><div className="footer-links"><a href={`${base}/about`}>{ui('About', 'عننا')}</a><a href={`${base}/contact`}>{ui('Contact', 'تواصل')}</a><a href={`${base}/news`}>{ui('News', 'الأخبار')}</a><a href={`${base}/events`}>{ui('Events', 'الفعاليات')}</a><a href={`${base}/pass`}>{ui('Guest pass', 'تذكرة الضيف')}</a><a href={`${base}/staff`}>{ui('Staff check-in', 'تسجيل الوصول للموظفين')}</a><span>{ui('Visual v0 · Not a live service', 'معاينة أولية · مش خدمة فعلية')}</span></div></div></footer>
  </div>;
}

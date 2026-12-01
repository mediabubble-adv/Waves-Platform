import React from 'react';
import type { PageProps } from './App';
import { Icon, type IconName } from './Icon';
import { Reveal, Stagger, StaggerItem } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
// No contact details, event dates, news posts or operator facts are invented here: each is shown as pending until Waves confirms it.

function PageHeader({ eyebrow, title, lead }: { eyebrow: string; title: React.ReactNode; lead: string }) {
  return <Reveal className="page-header">
    <p className="eyebrow">{eyebrow}</p>
    <h1>{title}</h1>
    <p className="page-lead">{lead}</p>
  </Reveal>;
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="hm-tag page-tag">{children}</span>;
}

function InfoCard({ icon, tone, title, text, tag, href, linkLabel }: { icon: IconName; tone: string; title: string; text: string; tag?: string; href?: string; linkLabel?: string }) {
  return <StaggerItem className="info-card page-card">
    <div className={`icon-tile tone-${tone}`}><Icon name={icon} /></div>
    <h2>{title}</h2>
    <p>{text}</p>
    {tag ? <Tag>{tag}</Tag> : null}
    {href && linkLabel ? <a className="text-link" href={href}>{linkLabel}<span aria-hidden="true">↗</span></a> : null}
  </StaggerItem>;
}

export function AboutPage({ ui, base }: PageProps) {
  const pillars = [
    { icon: 'sun' as const, tone: 'sea', en: ['Sea first', 'Every plan starts from the water and the kind of day you want.'], ar: ['البحر الأول', 'كل خطة بتبدأ من المية ومن نوع اليوم اللي إنت عايزه.'] },
    { icon: 'ticket' as const, tone: 'sand', en: ['Clear before you commit', 'Prices and terms are shown only once Waves confirms them.'], ar: ['واضح قبل ما تقرر', 'الأسعار والشروط بتظهر بس بعد ما Waves تأكدها.'] },
    { icon: 'wave' as const, tone: 'foam', en: ['One way to book', 'Two experiences, one simple path from choice to arrival.'], ar: ['طريقة واحدة للحجز', 'تجربتين، وطريق بسيط من الاختيار لحد الوصول.'] },
  ];
  const steps = [
    { icon: 'sun' as const, en: 'Choose your experience', ar: 'اختار تجربتك' },
    { icon: 'calendar' as const, en: 'Confirm the details', ar: 'أكد التفاصيل' },
    { icon: 'qr' as const, en: 'Arrive with your pass', ar: 'وصل ومعاك تذكرتك' },
  ];
  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>
    <PageHeader
      eyebrow={ui('ABOUT WAVES', 'عن Waves')}
      title={<>{ui('Two experiences.', 'تجربتين.')}<br /><em>{ui('One Waves.', 'وروح Waves واحدة.')}</em></>}
      lead={ui('Waves offers a day on the Hurghada coast and an island experience. This site shows the direction; the full details are added once Waves confirms them.', 'Waves بتقدم يوم على ساحل الغردقة وتجربة في الجزيرة. الموقع ده بيوضح الاتجاه؛ التفاصيل الكاملة هتتضاف بعد ما Waves تأكدها.')} />

    <Stagger className="card-grid card-grid-3" step={0.12}>
      {pillars.map(item => <InfoCard key={item.icon} icon={item.icon} tone={item.tone} title={ui(item.en[0], item.ar[0])} text={ui(item.en[1], item.ar[1])} />)}
    </Stagger>

    <section className="page-section" aria-labelledby="experiences-title">
      <Reveal><p className="eyebrow">{ui('THE TWO EXPERIENCES', 'التجربتين')}</p><h2 id="experiences-title" className="section-title">{ui('Pick the one that fits your day.', 'اختار اللي يناسب يومك.')}</h2></Reveal>
      <Stagger className="card-grid card-grid-2" step={0.15}>
        <InfoCard icon="sun" tone="sea" title="Waves Beach" text={ui('A full day on the Hurghada coast.', 'يوم كامل على ساحل الغردقة.')} tag={ui('Details to be confirmed', 'التفاصيل لسه تحت التأكيد')} href={`${base}/beach`} linkLabel={ui('See Beach', 'شوف الشاطئ')} />
        <InfoCard icon="island" tone="foam" title="Waves Island" text={ui('The island experience, from arrival to the water.', 'تجربة الجزيرة من لحظة الوصول لحد المية.')} tag={ui('Details to be confirmed', 'التفاصيل لسه تحت التأكيد')} href={`${base}/island`} linkLabel={ui('See Island', 'شوف الجزيرة')} />
      </Stagger>
    </section>

    <section className="page-section" aria-labelledby="how-title">
      <Reveal><p className="eyebrow">{ui('HOW A WAVES DAY WORKS', 'إزاي يوم Waves بيشتغل')}</p><h2 id="how-title" className="section-title">{ui('Three steps, in order.', 'تلات خطوات، بالترتيب.')}</h2></Reveal>
      <ol className="timeline">
        {steps.map((step, i) => <Reveal as="li" key={step.icon} delay={i * 0.12} className="timeline-step">
          <span className="timeline-no">{String(i + 1).padStart(2, '0')}</span>
          <div className={`icon-tile tone-${i === 1 ? 'sand' : 'sea'}`}><Icon name={step.icon} /></div>
          <h3>{ui(step.en, step.ar)}</h3>
        </Reveal>)}
      </ol>
    </section>

    <p className="page-note">{ui('Details to be confirmed by the Waves team.', 'التفاصيل هتتأكد من فريق Waves.')}</p>
  </main>;
}

export function ContactPage({ ui, base }: PageProps) {
  const channels = [
    { icon: 'mail' as const, tone: 'sea', en: 'Email', ar: 'الإيميل' },
    { icon: 'phone' as const, tone: 'sand', en: 'Phone', ar: 'التليفون' },
    { icon: 'chat' as const, tone: 'foam', en: 'Messages', ar: 'الرسايل' },
  ];
  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>
    <PageHeader
      eyebrow={ui('CONTACT', 'تواصل')}
      title={<>{ui('Ask us', 'اسأل علينا')}<br /><em>{ui('before you come.', 'قبل ما تيجي.')}</em></>}
      lead={ui('Questions about the experiences, arrival or what to expect. Contact details will appear here once Waves confirms them.', 'أسئلة عن التجربتين أو الوصول أو اللي تتوقعه. بيانات التواصل هتظهر هنا بعد ما Waves تأكدها.')} />

    <Stagger className="card-grid card-grid-3" step={0.1}>
      {channels.map(item => <InfoCard key={item.icon} icon={item.icon} tone={item.tone} title={ui(item.en, item.ar)} text={ui('Contact details to be confirmed.', 'بيانات التواصل لسه تحت التأكيد.')} tag={ui('To be confirmed', 'لسه تحت التأكيد')} />)}
    </Stagger>

    <div className="contact-layout">
      <Reveal className="page-card contact-form-card">
        <h2 className="section-title small-title">{ui('Send a question', 'ابعت سؤال')}</h2>
        <form className="contact-form" aria-label={ui('Contact form preview', 'معاينة نموذج التواصل')} onSubmit={event => event.preventDefault()}>
          <label>{ui('Your name', 'اسمك')}<input type="text" name="name" disabled autoComplete="name" /></label>
          <label>{ui('Your question', 'سؤالك')}<textarea name="message" rows={5} disabled /></label>
          <button className="button button-full" type="submit" disabled>{ui('Sending is not live', 'الإرسال مش متاح حاليًا')}</button>
          <p className="small muted">{ui('This preview does not send messages.', 'المعاينة دي مش بتبعت رسائل.')}</p>
        </form>
      </Reveal>
      <Reveal className="page-card before-card" delay={0.1}>
        <h2 className="section-title small-title">{ui('Before you write', 'قبل ما تكتب')}</h2>
        <ul className="check-list">
          <li><Icon name="shield" /><span>{ui('Booking is not live in this preview.', 'الحجز مش متاح في المعاينة دي.')}</span></li>
          <li><Icon name="ticket" /><span>{ui('Prices come from Waves after they are confirmed.', 'الأسعار بتيجي من Waves بعد ما تتأكد.')}</span></li>
          <li><Icon name="pin" /><span>{ui('Arrival details are shared after confirmation.', 'تفاصيل الوصول بتتبعت بعد التأكيد.')}</span></li>
        </ul>
        <a className="text-link" href={`${base}/book`}>{ui('Open booking preview', 'افتح معاينة الحجز')}<span aria-hidden="true">↗</span></a>
      </Reveal>
    </div>
  </main>;
}

export function EventsPage({ ui, base }: PageProps) {
  const filters = [ui('All', 'الكل'), ui('Beach', 'الشاطئ'), ui('Island', 'الجزيرة')];
  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>
    <PageHeader
      eyebrow={ui('EVENTS', 'الفعاليات')}
      title={<>{ui('What is happening', 'اللي بيحصل')}<br /><em>{ui('on the coast.', 'على الساحل.')}</em></>}
      lead={ui('Special days and gatherings will be listed here once they are confirmed.', 'الأيام الخاصة والتجمعات هتتعرض هنا بعد ما تتأكد.')} />

    <Reveal className="chip-row" as="div">
      {filters.map((label, i) => <button key={label} type="button" className={`chip${i === 0 ? ' is-active' : ''}`} aria-pressed={i === 0} disabled>{label}</button>)}
    </Reveal>

    <Stagger className="card-grid card-grid-3" step={0.12}>
      {[0, 1, 2].map(i => <StaggerItem key={i} className="event-card page-card">
        <div className="event-date"><Icon name="calendar" /><span>{ui('Date to be announced', 'التاريخ هيتعلن قريب')}</span></div>
        <h2>{ui('Event title to be announced', 'اسم الفعالية هيتعلن')}</h2>
        <p>{ui('Details appear once Waves confirms the event.', 'التفاصيل بتظهر بعد ما Waves تأكد الفعالية.')}</p>
        <Tag>{ui('Not yet confirmed', 'لسه مش متأكدة')}</Tag>
      </StaggerItem>)}
    </Stagger>

    <Reveal className="page-card empty-state">
      <div className="icon-tile tone-sea"><Icon name="calendar" /></div>
      <p className="eyebrow">{ui('NO EVENTS YET', 'مفيش فعاليات لسه')}</p>
      <h2>{ui('We will not list dates until they are confirmed.', 'مش هنعرض مواعيد غير لما تتأكد.')}</h2>
      <a className="button" href={`${base}/book`}>{ui('Open booking preview', 'افتح معاينة الحجز')}<span aria-hidden="true">↗</span></a>
    </Reveal>
  </main>;
}

export function NewsPage({ ui, base }: PageProps) {
  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>
    <PageHeader
      eyebrow={ui('NEWS', 'الأخبار')}
      title={<>{ui('Latest from', 'آخر أخبار')}<br /><em>{ui('Waves.', 'Waves.')}</em></>}
      lead={ui('Updates about the experiences, bookings and arrivals will appear here.', 'التحديثات عن التجربتين والحجوزات والوصول هتظهر هنا.')} />

    <Reveal className="page-card news-feature">
      <div className="icon-tile tone-sea"><Icon name="news" /></div>
      <div>
        <p className="eyebrow">{ui('FEATURED', 'مميز')}</p>
        <h2>{ui('The first update is on its way.', 'أول تحديث في الطريق.')}</h2>
        <p>{ui('Check back once Waves publishes news.', 'ارجع بعد ما Waves تنشر أخبار.')}</p>
      </div>
    </Reveal>

    <Stagger className="card-grid card-grid-2" step={0.15}>
      {[0, 1].map(i => <StaggerItem key={i} className="news-card page-card">
        <div className="news-thumb" aria-hidden="true"><Icon name="wave" /></div>
        <p className="eyebrow">{ui('NOT PUBLISHED', 'مش منشور')}</p>
        <h2>{ui('Article title to be announced', 'عنوان المقال هيتعلن')}</h2>
        <Tag>{ui('Coming soon', 'قريب')}</Tag>
      </StaggerItem>)}
    </Stagger>

    <Reveal className="page-card newsletter">
      <h2 className="section-title small-title">{ui('Get the next update', 'اعرف التحديث الجاي')}</h2>
      <form className="newsletter-form" aria-label={ui('Newsletter preview', 'معاينة النشرة')} onSubmit={event => event.preventDefault()}>
        <input type="email" name="email" disabled placeholder={ui('Email address', 'الإيميل')} aria-label={ui('Email address', 'الإيميل')} />
        <button className="button" type="submit" disabled>{ui('Sign up is not live', 'التسجيل مش متاح حاليًا')}</button>
      </form>
      <p className="small muted">{ui('This preview does not collect email addresses.', 'المعاينة دي مش بتجمع إيميلات.')}</p>
    </Reveal>
    <p className="page-note"><a href={`${base}/events`}>{ui('See events', 'شوف الفعاليات')}</a></p>
  </main>;
}

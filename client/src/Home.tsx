import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PageProps } from './App';
import { navigate } from './router';
import { Icon } from './Icon';
import { HomeBackdrop } from './Backdrops';
import { Reveal, Stagger, StaggerItem, ease } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
type Side = 'beach' | 'island';

const wordIn = {
  hidden: { opacity: 0, y: '0.55em', filter: 'blur(10px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease } },
};

// Headline words rise in one after another, on page load.
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((word, i) => <React.Fragment key={`${word}-${i}`}>
    <motion.span className="mword" variants={wordIn}>{word}</motion.span>{' '}
  </React.Fragment>)}</>;
}

export function Home({ ui, base }: PageProps) {
  const reduce = useReducedMotion();

  // The chosen side swells briefly, then the router's wave transition carries the page change.
  // ?enter=1 tells the destination page to play its arrival reveal.
  const enter = (event: React.MouseEvent<HTMLAnchorElement>, side: Side) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    window.setTimeout(() => navigate(`${base}/${side}?enter=1`), 350);
  };

  const highlights = [
    { icon: 'sun' as const, tone: 'sea', en: ['Pick your mood', 'Beach for a slow, sunny day. Island for a bigger escape.'], ar: ['اختار مزاجك', 'شاطئ لليوم الهادي المشمس. جزيرة لهروب أكبر.'] },
    { icon: 'ticket' as const, tone: 'sand', en: ['Confirm before you go', 'Prices and details appear only once Waves confirms them.'], ar: ['اتأكد قبل ما تروح', 'الأسعار والتفاصيل تظهر بس بعد ما Waves تأكدها.'] },
    { icon: 'pin' as const, tone: 'foam', en: ['Know where you are going', 'Location and arrival details are shared after confirmation.'], ar: ['اعرف رايح فين', 'تفاصيل المكان والوصول بتتبعت بعد التأكيد.'] },
    { icon: 'wave' as const, tone: 'sea', en: ['Come back for more', 'Events and news appear as they are confirmed.'], ar: ['ارجع تاني', 'الفعاليات والأخبار بتظهر أول ما تتأكد.'] },
  ];

  return <main id="main" className="hm">
    <HomeBackdrop />
    <section className="hm-intro hm-wrap" aria-labelledby="home-heading">
      <Reveal>
        <p className="eyebrow">{ui('BEACH DAYS. ISLAND ESCAPES.', 'يوم على الشاطئ. تجربة في الجزيرة.')}</p>
        <motion.h1
          id="home-heading"
          className="hm-title"
          initial={reduce ? false : 'hidden'}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } } }}
        ><Words text={ui('Pick your side of the sea.', 'اختار جنب البحر اللي يعجبك.')} /></motion.h1>
      </Reveal>
      <Reveal as="p" className="hm-lede" delay={0.2}>{ui('The Hurghada coast or the Waves Island experience. Hover a side to look closer, then tap to step in.', 'ساحل الغردقة أو تجربة Waves Island. قرّب على أي جنب عشان تشوفه أقرب، وبعدين اضغط عشان تدخل.')}</Reveal>
    </section>

    <section className="hm-split" aria-label={ui('Choose Waves Beach or Waves Island', 'اختار Waves Beach أو Waves Island')}>
      <a className="hm-panel hm-beach" data-spot href={`${base}/beach`} onClick={event => enter(event, 'beach')}>
        <div className="hm-panel-copy">
          <p className="eyebrow">{ui('01 / THE COAST', '٠١ / الشاطئ')}</p>
          <h2>Waves Beach</h2>
          <p>{ui('A full day on the Hurghada coast.', 'يوم كامل على ساحل الغردقة.')}</p>
          <div className="hm-panel-meta"><span className="hm-tag">{ui('Photo pending', 'الصورة لسه مطلوبة')}</span></div>
        </div>
      </a>
      <a className="hm-panel hm-island" data-spot href={`${base}/island`} onClick={event => enter(event, 'island')}>
        <div className="hm-panel-copy">
          <p className="eyebrow">{ui('02 / THE ISLAND', '٠٢ / الجزيرة')}</p>
          <h2>Waves Island</h2>
          <p>{ui('The Waves Island experience, from arrival to the water.', 'تجربة Waves Island من لحظة الوصول لحد المية.')}</p>
          <div className="hm-panel-meta"><span className="hm-tag">{ui('Photo pending', 'الصورة لسه مطلوبة')}</span></div>
        </div>
      </a>
    </section>

    <section className="hm-compare hm-wrap" aria-labelledby="compare-heading">
      <Reveal className="hm-head">
        <div>
          <p className="eyebrow">{ui('ONE WAVES. TWO EXPERIENCES.', 'Waves واحدة. تجربتين.')}</p>
          <h2 id="compare-heading">{ui('Which way is your day?', 'يومك هيكون فين؟')}</h2>
        </div>
        <p>{ui('The same easy choice. A different setting.', 'اختيار بسيط، وتجربة مختلفة.')}</p>
      </Reveal>
      <Stagger className="hm-cards" step={0.14}>
        <StaggerItem as="article" className="hm-card" data-tilt>
          <div className="icon-tile tone-sea"><Icon name="sun" /></div>
          <p className="eyebrow">{ui('01 / THE COAST', '٠١ / الشاطئ')}</p>
          <h3>Waves Beach</h3>
          <p>{ui('Make a day of the Hurghada coast.', 'خلّي يومك على ساحل الغردقة.')}</p>
          <dl>
            <div><dt>{ui('Access, inclusions & rates', 'الوصول والتفاصيل والأسعار')}</dt><dd>{ui('To be confirmed', 'لسه تحت التأكيد')}</dd></div>
          </dl>
          <a className="text-link" href={`${base}/beach`}>{ui('Choose Beach', 'اختار الشاطئ')}<span aria-hidden="true">↗</span></a>
        </StaggerItem>
        <StaggerItem as="article" className="hm-card" data-tilt>
          <div className="icon-tile tone-foam"><Icon name="island" /></div>
          <p className="eyebrow">{ui('02 / THE ISLAND', '٠٢ / الجزيرة')}</p>
          <h3>Waves Island</h3>
          <p>{ui('Explore the Waves Island experience.', 'اكتشف تجربة Waves Island.')}</p>
          <dl>
            <div><dt>{ui('Destination, arrival & rates', 'المكان والوصول والأسعار')}</dt><dd>{ui('To be confirmed', 'لسه تحت التأكيد')}</dd></div>
          </dl>
          <a className="text-link" href={`${base}/island`}>{ui('Choose Island', 'اختار الجزيرة')}<span aria-hidden="true">↗</span></a>
        </StaggerItem>
      </Stagger>
    </section>

    <section className="hm-highlights hm-wrap" aria-labelledby="highlights-heading">
      <Reveal className="hm-head">
        <div>
          <p className="eyebrow">{ui('WHAT TO EXPECT', 'اللي تتوقعه')}</p>
          <h2 id="highlights-heading">{ui('Simple, clear, and easy to start.', 'بسيط وواضح وسهل تبدأه.')}</h2>
        </div>
        <p>{ui('Four things to know before you plan your day.', 'أربع حاجات تعرفها قبل ما تخطط ليومك.')}</p>
      </Reveal>
      <Stagger as="ul" className="hm-highlight-grid" step={0.1}>
        {highlights.map(item => <StaggerItem as="li" key={item.icon} className="highlight-card" data-tilt>
          <div className={`icon-tile tone-${item.tone}`}><Icon name={item.icon} /></div>
          <h3>{ui(item.en[0], item.ar[0])}</h3>
          <p>{ui(item.en[1], item.ar[1])}</p>
        </StaggerItem>)}
      </Stagger>
    </section>

    <section id="journey" className="hm-journey" aria-labelledby="journey-heading">
      <div className="hm-journey-inner hm-wrap">
        <Reveal>
          <p className="eyebrow">{ui('FROM FIRST CHOICE TO FIRST HELLO', 'من أول اختيار لأول وصول')}</p>
          <h2 id="journey-heading">{ui('From first pick', 'من أول اختيار')}<br /><em>{ui('to first splash.', 'لأول مويّة.')}</em></h2>
          <p className="hm-disclaimer">{ui('The planned guest journey — live operations still to be connected.', 'رحلة الضيف المخطط لها — التشغيل الفعلي لسه مش متصل.')}</p>
        </Reveal>
        <Stagger as="ol" className="hm-steps" step={0.14}>
          <StaggerItem as="li"><div className="icon-tile tone-sea"><Icon name="sun" /></div><div><h3>{ui('Choose your experience', 'اختار تجربتك')}</h3><p>{ui('Beach or Island. Start with your kind of day.', 'شاطئ أو جزيرة. ابدأ باليوم اللي يناسبك.')}</p></div></StaggerItem>
          <StaggerItem as="li"><div className="icon-tile tone-sand"><Icon name="calendar" /></div><div><h3>{ui('Reserve with clarity', 'احجز وكل التفاصيل واضحة')}</h3><p>{ui('Review availability, the full price and terms before committing.', 'شوف الإتاحة والسعر الكامل والشروط قبل التأكيد.')}</p></div></StaggerItem>
          <StaggerItem as="li"><div className="icon-tile tone-foam"><Icon name="qr" /></div><div><h3>{ui('Arrive with your guest pass', 'وصل ومعاك تذكرة يومك')}</h3><p>{ui('A QR pass after confirmed booking. A simple staff check-in on arrival.', 'تذكرة QR بعد تأكيد الحجز، وتسجيل وصول مع الموظفين.')}</p></div></StaggerItem>
        </Stagger>
      </div>
    </section>

    <section id="faq" className="hm-faq hm-wrap" aria-labelledby="faq-heading">
      <Reveal>
        <p className="eyebrow">{ui('A FEW THINGS BEFORE YOU GO', 'حاجات تعرفها قبل ما تيجي')}</p>
        <h2 id="faq-heading">{ui('Before you come.', 'قبل ما تيجي.')}</h2>
        <p className="muted">{ui('The details that matter, before you travel.', 'التفاصيل اللي تهمك قبل ما تسافر.')}</p>
      </Reveal>
      <Stagger className="hm-faq-items" step={0.08}>
        <StaggerItem><details><summary>{ui('Can I book through this preview?', 'أقدر أحجز من المعاينة دي؟')}<span aria-hidden="true">+</span></summary><p>{ui('Not yet. This is a visual design preview. It does not check availability, collect guest details, take payments or create reservations.', 'لسه. دي معاينة للتصميم بس، مش بتراجع الإتاحة أو تجمع بيانات الضيوف أو تقبل مدفوعات أو تعمل حجوزات.')}</p></details></StaggerItem>
        <StaggerItem><details><summary>{ui('Where are the prices and arrival details?', 'الأسعار وتفاصيل الوصول فين؟')}<span aria-hidden="true">+</span></summary><p>{ui('They will be added after the operator confirms the current offers, access arrangements, schedules and policies.', 'هتظهر بعد ما فريق التشغيل يؤكد العروض الحالية والوصول والمواعيد والسياسات.')}</p></details></StaggerItem>
        <StaggerItem><details><summary>{ui('When will I receive a QR guest pass?', 'إمتى أستلم تذكرة QR؟')}<span aria-hidden="true">+</span></summary><p>{ui('In the planned live service, a guest pass is issued only after a real reservation meets confirmation and payment rules. No passes are issued in this preview.', 'في الخدمة الفعلية المخطط لها، التذكرة بتصدر بعد حجز فعلي يستوفي قواعد التأكيد والدفع. المعاينة دي مش بتصدر تذاكر.')}</p></details></StaggerItem>
      </Stagger>
    </section>
  </main>;
}

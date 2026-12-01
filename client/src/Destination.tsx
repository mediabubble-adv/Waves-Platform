import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PageProps } from './App';
import { WaveEdge } from './Wave';
import { Icon } from './Icon';
import { HeroBackdrop } from './Backdrops';
import { Reveal, Stagger, StaggerItem, ease } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
type Experience = 'beach' | 'island';

// The hero plays once on arrival: eyebrow, title, lede and actions rise one after another.
const heroStagger = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } } };
const heroItem = {
  hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease } },
};

export function DestinationPage({ ui, base, experience }: PageProps & { experience: Experience }) {
  const reduce = useReducedMotion();
  const beach = experience === 'beach';
  const name = beach ? 'Waves Beach' : 'Waves Island';
  const other: Experience = beach ? 'island' : 'beach';
  const otherName = beach ? 'Waves Island' : 'Waves Beach';
  const bookingHref = `${base}/book?experience=${experience}`;
  const tone = beach ? 'sea' : 'foam';

  const facts = [
    { icon: 'ticket' as const, en: 'Access & inclusions', ar: 'الوصول والتفاصيل' },
    { icon: 'clock' as const, en: 'Schedule & arrival', ar: 'المواعيد والوصول' },
    { icon: 'shield' as const, en: 'Price & policies', ar: 'السعر والسياسات' },
  ];
  const gallery = [
    { en: 'Arrival', ar: 'الوصول', icon: 'pin' as const },
    { en: 'The water', ar: 'المية', icon: 'wave' as const },
    { en: 'Your day', ar: 'يومك', icon: 'sun' as const },
  ];

  const heroProps = {
    initial: reduce ? false : 'hidden',
    animate: 'show',
    variants: heroStagger,
  } as const;

  return <main id="main" className={`dst destination-page destination-${experience}`}>
    <section className="dst-hero" aria-labelledby="destination-title">
      <div className={`dst-bg dst-bg-${experience}`} aria-hidden="true" />
      <HeroBackdrop />
      <motion.div className="dst-hero-inner hm-wrap" {...heroProps}>
        <motion.div variants={heroItem}><a className="back-link dst-back" href={base || '/'}>{ui('Back to both experiences', 'ارجع للتجربتين')}</a></motion.div>
        <motion.p className="eyebrow" variants={heroItem}>{beach ? ui('WAVES / BEACH', 'WAVES / الشاطئ') : ui('WAVES / ISLAND', 'WAVES / الجزيرة')}</motion.p>
        <motion.h1 id="destination-title" className="dst-title" variants={heroItem}>{name}</motion.h1>
        <motion.p className="dst-lede" variants={heroItem}>{beach
          ? ui('A full day on the Hurghada coast, with the water at the centre.', 'يوم كامل على ساحل الغردقة، والمية في القلب منه.')
          : ui('The Waves Island experience, from arrival to the water.', 'تجربة Waves Island من لحظة الوصول لحد المية.')}</motion.p>
        <motion.div className="dst-actions" variants={heroItem}>
          <a className="button" data-magnetic href={bookingHref}>{ui('Open booking preview', 'افتح معاينة الحجز')}<span aria-hidden="true">↗</span></a>
          <p className="dst-pending"><span className="status-dot" aria-hidden="true" />{ui('Details to be confirmed. Photo pending.', 'التفاصيل محتاجة تأكيد. الصورة لسه مطلوبة.')}</p>
        </motion.div>
      </motion.div>
      <WaveEdge tone="shell" />
    </section>

    <section className="dst-facts hm-wrap" aria-labelledby="destination-facts-title">
      <Reveal className="dst-facts-head">
        <div>
          <p className="eyebrow">{ui('BEFORE YOU CHOOSE', 'قبل ما تختار')}</p>
          <h2 id="destination-facts-title">{ui('The details that matter.', 'التفاصيل اللي تهمك.')}</h2>
        </div>
        <p>{ui('We will add operating information only after the Waves team verifies it.', 'هنضيف تفاصيل التشغيل بعد ما فريق Waves يؤكدها.')}</p>
      </Reveal>
      <Stagger as="ul" className="dst-cards" step={0.12}>
        {facts.map(fact => <StaggerItem as="li" key={fact.icon} data-tilt>
          <div className={`icon-tile tone-${tone}`}><Icon name={fact.icon} /></div>
          <h3>{ui(fact.en, fact.ar)}</h3>
          <p><span className="hm-tag">{ui('To be confirmed', 'لسه تحت التأكيد')}</span></p>
        </StaggerItem>)}
      </Stagger>
    </section>

    <section className="dst-gallery hm-wrap" aria-labelledby="dst-gallery-title">
      <Reveal className="dst-facts-head">
        <div>
          <p className="eyebrow">{ui('A LOOK AT THE DAY', 'شوف اليوم')}</p>
          <h2 id="dst-gallery-title">{ui('Photos come with the real location.', 'الصور هتيجي مع المكان الحقيقي.')}</h2>
        </div>
        <p>{ui('Placeholders until licensed photos from the venue are ready.', 'مكان مؤقت لحد ما تبقى الصور المرخصة من المكان جاهزة.')}</p>
      </Reveal>
      <Stagger as="ul" className="dst-photo-grid" step={0.12}>
        {gallery.map((item, i) => <StaggerItem as="li" key={item.en} className={`photo-card photo-${i + 1}`} data-spot>
          <div className={`photo-art tone-${tone}`} aria-hidden="true"><Icon name={item.icon} /></div>
          <div className="photo-meta"><span className="hm-tag">{ui('Photo pending', 'الصورة لسه مطلوبة')}</span><strong>{ui(item.en, item.ar)}</strong></div>
        </StaggerItem>)}
      </Stagger>
    </section>

    <Reveal as="section" className="dst-next hm-wrap" aria-labelledby="dst-next-title">
      <div>
        <p className="eyebrow">{ui('ALSO IN WAVES', 'كمان في Waves')}</p>
        <h2 id="dst-next-title">{otherName}</h2>
      </div>
      <a className="button button-outline" data-magnetic href={`${base}/${other}`}>{ui(`See ${otherName}`, `شوف ${otherName}`)}<span aria-hidden="true">↗</span></a>
    </Reveal>
    <p className="dst-note hm-wrap">{ui('The booking preview does not check availability or create a reservation.', 'معاينة الحجز مش بتراجع الإتاحة ومش بتعمل حجز.')}</p>
  </main>;
}

import React, { useState } from 'react';
import { motion } from 'motion/react';
import type { PageProps } from './App';
import { Icon, type IconName } from './Icon';
import { Reveal, Stagger, StaggerItem } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
// This is a preview: nothing here checks availability, collects guest details, takes payment or creates a reservation.

type Experience = 'beach' | 'island';

const steps: { icon: IconName; en: string; ar: string }[] = [
  { icon: 'sun', en: 'Your day', ar: 'يومك' },
  { icon: 'ticket', en: 'Guest details', ar: 'بيانات الضيف' },
  { icon: 'shield', en: 'Review & confirm', ar: 'المراجعة والتأكيد' },
];

const options: { value: Experience; icon: IconName; tone: string; name: string; en: string; ar: string }[] = [
  { value: 'beach', icon: 'sun', tone: 'sea', name: 'Waves Beach', en: 'The coast', ar: 'الشاطئ' },
  { value: 'island', icon: 'island', tone: 'foam', name: 'Waves Island', en: 'The island experience', ar: 'تجربة الجزيرة' },
];

export function Booking({ ui, base, initialExperience }: PageProps & { initialExperience: string | null }) {
  const [experience, setExperience] = useState<Experience>(initialExperience === 'island' ? 'island' : 'beach');
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState('2');
  const selected = options.find(option => option.value === experience) ?? options[0];

  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>

    <Reveal className="page-header">
      <p className="eyebrow">{ui('PLAN YOUR WAVES DAY', 'خطط ليومك مع Waves')}</p>
      <h1>{ui('Choose your day.', 'اختار يومك.')}</h1>
      <p className="page-lead">{ui('A first look at the reservation journey. Your selections stay in this page only.', 'نظرة أولى على رحلة الحجز. اختياراتك بتفضل في الصفحة دي بس.')}</p>
    </Reveal>

    <Stagger as="ol" className="booking-steps" step={0.1} aria-label={ui('Planned booking steps', 'خطوات الحجز المخطط لها')}>
      {steps.map((step, i) => <StaggerItem as="li" key={step.icon} className={i === 0 ? 'is-current' : undefined} aria-current={i === 0 ? 'step' : undefined}>
        <span className="step-no">{String(i + 1).padStart(2, '0')}</span>
        <Icon name={step.icon} />
        <span>{ui(step.en, step.ar)}</span>
      </StaggerItem>)}
    </Stagger>

    <div className="booking-grid">
      <section className="booking-main" aria-labelledby="booking-choices">
        <Reveal>
          <p className="eyebrow">{ui('01 / CHOOSE AN EXPERIENCE', '٠١ / اختار التجربة')}</p>
          <h2 id="booking-choices" className="section-title small-title">{ui('A place for your kind of day.', 'مكان على مزاج يومك.')}</h2>
        </Reveal>

        <fieldset className="experience-field">
          <legend className="visually-hidden">{ui('Choose an experience', 'اختار التجربة')}</legend>
          <Stagger className="option-grid" step={0.12}>
            {options.map(option => <StaggerItem key={option.value} className={`option-card${option.value === experience ? ' is-selected' : ''}`} data-tilt>
              <label>
                <input type="radio" name="experience" value={option.value} checked={option.value === experience} onChange={() => setExperience(option.value)} />
                <div className={`icon-tile tone-${option.tone}`}><Icon name={option.icon} /></div>
                <h3>{option.name}</h3>
                <p>{ui(option.en, option.ar)}</p>
                <span className="option-check" aria-hidden="true">✓</span>
              </label>
            </StaggerItem>)}
          </Stagger>
        </fieldset>

        <Reveal className="field-grid">
          <label>
            <span>{ui('02 / Preferred date', '٠٢ / اليوم اللي تفضله')}</span>
            <input type="date" name="date" value={date} onChange={event => setDate(event.target.value)} aria-describedby="date-help" />
          </label>
          <label>
            <span>{ui('03 / Party size', '٠٣ / عدد الضيوف')}</span>
            <select name="guests" value={guests} onChange={event => setGuests(event.target.value)}>
              {Array.from({ length: 12 }, (_, n) => n + 1).map(n => <option key={n} value={n}>{n} {ui(n === 1 ? 'guest' : 'guests', n === 1 ? 'ضيف' : 'ضيوف')}</option>)}
            </select>
          </label>
        </Reveal>
        <p id="date-help" className="muted small">{ui('Preference only. No availability or capacity is checked.', 'اختيار مبدئي بس. مش بنراجع الإتاحة أو السعة هنا.')}</p>

        <Reveal className="page-card status-card">
          <div className="icon-tile tone-sand"><Icon name="shield" /></div>
          <div>
            <h3>{ui('Visual preview only', 'معاينة التصميم بس')}</h3>
            <p>{ui('No reservation is created. Prices, inclusions and policies still need operator confirmation.', 'مش بيتعمل أي حجز. الأسعار والتفاصيل والسياسات محتاجة تأكيد من فريق التشغيل.')}</p>
          </div>
        </Reveal>
      </section>

      <Reveal as="aside" className="day-summary" delay={0.15}>
        <p className="eyebrow">{ui('YOUR DAY, AT A GLANCE', 'نظرة على يومك')}</p>
        <h2 id="summary-heading">{selected.name}</h2>
        <dl>
          <div><dt>{ui('Preferred date', 'اليوم المفضل')}</dt><dd dir="ltr"><motion.span key={date} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{date || ui('Not selected', 'لسه مختارتش')}</motion.span></dd></div>
          <div><dt>{ui('Party', 'الضيوف')}</dt><dd><motion.span key={guests} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{guests} {ui('guests', 'ضيوف')}</motion.span></dd></div>
          <div><dt>{ui('Availability', 'الإتاحة')}</dt><dd>{ui('Not connected', 'مش متصلة')}</dd></div>
          <div><dt>{ui('Full price', 'السعر الكامل')}</dt><dd>{ui('To be confirmed', 'لسه تحت التأكيد')}</dd></div>
        </dl>
        <p className="small">{ui('No space is held. This is not a quote or a booking.', 'مش بنحجز مكان هنا. دي مش تسعيرة أو حجز.')}</p>
        <button className="button button-full" disabled>{ui('Live bookings unavailable', 'الحجز الفعلي مش متاح')}</button>
        <span className="summary-caption">{ui('Next: verified availability and clear terms', 'الخطوة الجاية: إتاحة مؤكدة وشروط واضحة')}</span>
      </Reveal>
    </div>
  </main>;
}

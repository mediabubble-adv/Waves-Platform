import React from 'react';
import type { PageProps } from './App';
import { Icon } from './Icon';
import { Reveal, Stagger, StaggerItem } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
// No QR code or pass is generated in this preview. The placeholder below is a drawing, not a pass.

export function Pass({ ui, base }: PageProps) {
  const steps = [
    { icon: 'ticket' as const, en: 'Reserve your day', ar: 'احجز يومك' },
    { icon: 'shield' as const, en: 'Get it confirmed', ar: 'اتأكد من التأكيد' },
    { icon: 'qr' as const, en: 'Arrive with your pass', ar: 'وصل ومعاك تذكرتك' },
  ];

  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to the experiences', 'ارجع للتجربتين')}</a>

    <Reveal className="page-header">
      <p className="eyebrow">{ui('YOUR GUEST PASS', 'تذكرة يومك')}</p>
      <h1>{ui('No guest pass issued', 'لسه مفيش تذكرة ضيف')}</h1>
      <p className="page-lead">{ui('A real confirmed reservation is required before a QR pass can be issued. This design preview does not create bookings or passes.', 'لازم حجز مؤكد فعليًا قبل إصدار تذكرة QR. معاينة التصميم دي مش بتعمل حجوزات أو تذاكر.')}</p>
    </Reveal>

    <Reveal as="section" className="pass-preview" delay={0.1} aria-label={ui('Pass placeholder', 'مكان التذكرة')}>
      <div className="pass-stub">
        <span className="hm-tag">{ui('Placeholder, not a pass', 'مكان مؤقت، مش تذكرة')}</span>
        <div className="pass-code" aria-hidden="true"><Icon name="qr" /></div>
        <p>{ui('Your pass appears here only after a confirmed reservation.', 'التذكرة بتظهر هنا بس بعد حجز مؤكد.')}</p>
      </div>
      <div className="pass-notch" aria-hidden="true" />
    </Reveal>

    <section className="page-section" aria-labelledby="pass-steps-title">
      <Reveal><p className="eyebrow">{ui('HOW A PASS IS ISSUED', 'إزاي التذكرة بتتصدر')}</p><h2 id="pass-steps-title" className="section-title small-title">{ui('Three steps, in order.', 'تلات خطوات، بالترتيب.')}</h2></Reveal>
      <Stagger as="ol" className="timeline" step={0.14}>
        {steps.map((step, i) => <StaggerItem as="li" key={step.icon} className="timeline-step">
          <span className="timeline-no">{String(i + 1).padStart(2, '0')}</span>
          <div className={`icon-tile tone-${i === 1 ? 'sand' : 'sea'}`}><Icon name={step.icon} /></div>
          <h3>{ui(step.en, step.ar)}</h3>
        </StaggerItem>)}
      </Stagger>
    </section>

    <Reveal className="page-card pass-cta">
      <div>
        <h2 className="section-title small-title">{ui('Want to see the booking direction?', 'عايز تشوف شكل الحجز؟')}</h2>
        <p>{ui('The booking preview shows how a day would be chosen. It does not issue passes.', 'معاينة الحجز بتوضح إزاي اليوم هيتختار. مش بتصدر تذاكر.')}</p>
      </div>
      <a className="button" href={`${base}/book`}>{ui('See the booking direction', 'شوف شكل الحجز')}<span aria-hidden="true">↗</span></a>
    </Reveal>
  </main>;
}

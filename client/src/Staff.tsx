import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PageProps } from './App';
import { Icon } from './Icon';
import { Reveal, Stagger, StaggerItem } from './Motion';

// Arabic copy in this file is a draft and needs native Egyptian editorial review before launch.
// Staff check-in is a direction only: no login, no camera, no guest data and no simulated scans.

// A soft ring that breathes around the scanner, to show it is waiting. Still when motion is reduced.
function ScannerRing() {
  const reduce = useReducedMotion();
  return <motion.span
    className="scan-ring"
    aria-hidden="true"
    animate={reduce ? undefined : { scale: [1, 1.08, 1], opacity: [0.5, 0.2, 0.5] }}
    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
  />;
}

export function Staff({ ui, base }: PageProps) {
  const rules = [
    { en: 'One confirmed booking, one check-in.', ar: 'حجز مؤكد واحد، وتسجيل وصول مرة واحدة.' },
    { en: 'Already-used and invalid passes stay distinct.', ar: 'التذكرة المستخدمة والتذكرة غير الصالحة لكل واحدة نتيجة واضحة.' },
    { en: 'No connection means no claimed success.', ar: 'لو مفيش اتصال، مفيش رسالة نجاح.' },
  ];

  return <main id="main" className="app-page page-shell wrap">
    <a className="back-link" href={base || '/'}>{ui('Back to guest website', 'ارجع لموقع الضيوف')}</a>

    <Reveal className="page-header">
      <p className="eyebrow">{ui('WAVES / OPERATIONS', 'Waves / التشغيل')}</p>
      <h1>{ui('A good day starts', 'اليوم الحلو بيبدأ')}<br /><em>{ui('with a good hello.', 'باستقبال حلو.')}</em></h1>
      <p className="page-lead">{ui('Staff check-in direction. Authentication and live reservation validation are not configured.', 'تصور لتسجيل وصول الضيوف. دخول الموظفين والتحقق من الحجوزات الفعلية لسه مش متجهزين.')}</p>
    </Reveal>

    <div className="staff-grid">
      <Reveal as="section" className="page-card scanner-card" delay={0.05}>
        <div className="locked-badge"><span className="status-dot" aria-hidden="true" />{ui('Staff access not configured', 'دخول الموظفين لسه مش متجهز')}</div>
        <div className="scanner">
          <ScannerRing />
          <div className="icon-tile tone-sea scanner-icon"><Icon name="qr" /></div>
          <p className="scanner-title">{ui('Scan the guest’s pass', 'امسح تذكرة الضيف')}</p>
          <small>{ui('Camera stays off in this preview', 'الكاميرا مقفلة في المعاينة دي')}</small>
        </div>
        <button className="button button-full" disabled>{ui('Scan QR', 'امسح QR')}</button>
        <div className="manual-lookup">
          <label htmlFor="reference">{ui('Or use a booking reference', 'أو استخدم رقم الحجز')}</label>
          <div>
            <input id="reference" dir="ltr" disabled placeholder="WAVES —" />
            <button className="button button-outline" disabled>{ui('Look up', 'ابحث')}</button>
          </div>
        </div>
      </Reveal>

      <Reveal as="aside" className="staff-side" delay={0.12}>
        <p className="eyebrow">{ui('CHECK IN WITH CONFIDENCE', 'استقبال بخطوات واضحة')}</p>
        <h2 className="section-title small-title">{ui('The right pass.', 'التذكرة الصح.')}<br />{ui('The right day.', 'في اليوم الصح.')}</h2>
        <p className="page-lead">{ui('Only an authenticated team member will be able to validate a real guest pass. The server will make the final check-in decision.', 'الموظف المصرح له بس يقدر يتحقق من تذكرة فعلية. السيرفر هو اللي بيحدد نتيجة تسجيل الوصول.')}</p>
        <Stagger as="ul" className="rule-list" step={0.12}>
          {rules.map((rule, i) => <StaggerItem as="li" key={i}>
            <Icon name="shield" />
            <span>{ui(rule.en, rule.ar)}</span>
          </StaggerItem>)}
        </Stagger>
        <p className="small muted">{ui('No guest records, login bypass or simulated successful scans are included in v0.', 'المعاينة دي مفيهاش بيانات ضيوف أو دخول وهمي أو نتائج مسح ناجحة وهمية.')}</p>
      </Reveal>
    </div>
  </main>;
}

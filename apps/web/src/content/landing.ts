/**
 * Landing-page copy for تجاوز / Tajawaz.
 *
 * This module is the single source of truth for the public page's Arabic and
 * English text. It is intentionally self-contained: the landing page does not
 * use `next-intl`, and both languages live here so they cannot drift into a
 * partial translation. The admin shell can adopt an i18n library separately.
 *
 * Source: Docs/Landing_Page/04_Copywriting_Guide.md
 */

export const LANGUAGES = ['ar', 'en'] as const;

export type Lang = (typeof LANGUAGES)[number];

export function isLang(value: unknown): value is Lang {
  return value === 'ar' || value === 'en';
}

export interface NavItem {
  href: string;
  label: string;
}

export interface ProgramCopy {
  /** Stable key used to pick the matching icon. */
  id:
    | 'piano'
    | 'guitar'
    | 'violin'
    | 'math'
    | 'arabic'
    | 'english'
    | 'physics'
    | 'chemistry'
    | 'agenda';
  name: string;
  description: string;
}

export interface ProgramGroupCopy {
  title: string;
  badge: string;
  programs: ProgramCopy[];
}

export interface CardCopy {
  title: string;
  body: string;
}

export interface StepCopy {
  title: string;
  body: string;
}

export interface FaqCopy {
  question: string;
  answer: string;
}

export interface DetailCopy {
  id: 'address' | 'hours' | 'phone' | 'payment' | 'enrollment';
  label: string;
  value: string;
}

export interface LandingContent {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  meta: {
    title: string;
    description: string;
  };
  skipLink: string;
  nav: {
    label: string;
    items: NavItem[];
  };
  header: {
    brand: string;
    subline: string;
    login: string;
    openMenu: string;
    closeMenu: string;
    /** Label of the *other* language, shown on the toggle. */
    languageLabel: string;
    languageAria: string;
  };
  hero: {
    badge: string;
    title: string;
    body: string;
    primaryCta: string;
    secondaryCta: string;
    note: string;
    imageAlt: string;
    factAges: string;
    factPlace: string;
  };
  valueStrip: CardCopy[];
  programs: {
    eyebrow: string;
    title: string;
    intro: string;
    music: ProgramGroupCopy;
    academics: ProgramGroupCopy;
    formatNote: string;
  };
  why: {
    eyebrow: string;
    title: string;
    intro: string;
    cards: CardCopy[];
    values: string[];
  };
  how: {
    eyebrow: string;
    title: string;
    intro: string;
    steps: StepCopy[];
  };
  about: {
    eyebrow: string;
    title: string;
    body: string;
    teacherNote: string;
    imageAlt: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    listLabel: string;
    items: FaqCopy[];
  };
  location: {
    eyebrow: string;
    title: string;
    intro: string;
    details: DetailCopy[];
    hoursNote: string;
    map: {
      title: string;
      body: string;
      show: string;
      open: string;
      iframeTitle: string;
      newTab: string;
      loading: string;
    };
    directions: string;
  };
  finalCta: {
    title: string;
    body: string;
    call: string;
    directions: string;
  };
  footer: {
    tagline: string;
    navLabel: string;
    credits: string;
    fontLicense: string;
    copyright: string;
  };
  phone: {
    display: string;
    href: string;
    aria: string;
  };
  address: string;
  mapQuery: string;
}

const phone = {
  display: '+961 03 123 456',
  href: 'tel:+96103123456',
} as const;

const mapQuery = 'Chiyeh, Lebanon';

const arabic: LandingContent = {
  lang: 'ar',
  dir: 'rtl',
  meta: {
    title: 'تجاوز | تعلّم، أبدع، وتقدّم',
    description:
      'مركز تجاوز في شيّاح: دروس موسيقى ودعم دراسي للأطفال والمراهقين من KG1 حتى Grade 12، مع استشارة أولى مجانية.',
  },
  skipLink: 'تخطَّ إلى المحتوى',
  nav: {
    label: 'التنقل الرئيسي',
    items: [
      { href: '#programs', label: 'البرامج' },
      { href: '#why', label: 'لماذا تجاوز' },
      { href: '#how', label: 'كيف نسجّل' },
      { href: '#faq', label: 'الأسئلة الشائعة' },
      { href: '#location', label: 'الموقع' },
    ],
  },
  header: {
    brand: 'تجاوز',
    subline: 'تعلّم، أبدع، وتقدّم',
    login: 'تسجيل الدخول',
    openMenu: 'القائمة',
    closeMenu: 'إغلاق',
    languageLabel: 'English',
    languageAria: 'التبديل إلى الإنكليزية',
  },
  hero: {
    badge: 'KG1 – Grade 12 · شيّاح',
    title: 'تجاوز... تعلّم، أبدع، وتقدّم',
    body: 'مركز تجاوز يجمع تعلّم الموسيقى والدعم الدراسي في مكان واحد، للأطفال والمراهقين من الروضة حتى الثانوية. بيانو، غيتار، كمان، ومواد دراسية، مع خطة واضحة ومتابعة للخطوة التالية.',
    primaryCta: 'تسجيل الدخول',
    secondaryCta: 'استكشف البرامج',
    note: 'الاستشارة الأولى ولقاء الأستاذ مجانيان، دون التزام.',
    imageAlt: 'يدان تعزفان على مفاتيح بيانو.',
    factAges: 'من KG1 حتى Grade 12',
    factPlace: 'شيّاح',
  },
  valueStrip: [
    {
      title: 'الموسيقى والدراسة معاً',
      body: 'لا حاجة لتنسيق مواعيد بين أساتذة وأماكن متفرقة.',
    },
    {
      title: 'من KG1 حتى Grade 12',
      body: 'برامج تناسب المرحلة العمرية والمنهج الدراسي.',
    },
    {
      title: 'استشارة أولى مجانية',
      body: 'تعرّفوا على الأستاذ والمركز قبل التسجيل.',
    },
  ],
  programs: {
    eyebrow: 'البرامج',
    title: 'مساران، مركز واحد',
    intro:
      'اختاروا آلة موسيقية أو مادة دراسية. الدروس متاحة بشكل فردي أو جماعي، ضمن جدول أسبوعي واضح.',
    music: {
      title: 'الموسيقى',
      badge: 'آلات',
      programs: [
        {
          id: 'piano',
          name: 'بيانو',
          description: 'تقنية العزف، قراءة النوتة، وقطع موسيقية من الدرس الأول.',
        },
        {
          id: 'guitar',
          name: 'غيتار',
          description: 'الكوردات والإيقاع والأغاني، مع مساحة لاختيار ما تحب أن تعزفه.',
        },
        {
          id: 'violin',
          name: 'كمان',
          description: 'ضبط القوس والنغمة، وعادات العزف الجماعي منذ البداية.',
        },
      ],
    },
    academics: {
      title: 'المواد الدراسية',
      badge: 'دعم مدرسي',
      programs: [
        {
          id: 'math',
          name: 'رياضيات',
          description: 'الحساب والجبر وحل المسائل، بما يوافق المرحلة الدراسية.',
        },
        {
          id: 'arabic',
          name: 'عربي',
          description: 'قراءة وكتابة وقواعد، بمتابعة المنهج المدرسي.',
        },
        {
          id: 'english',
          name: 'إنكليزي',
          description: 'قراءة وكتابة ومحادثة، حسب مستوى الطالب.',
        },
        {
          id: 'physics',
          name: 'فيزياء',
          description: 'الميكانيكا والكهرباء وتدريبات على نمط الامتحانات.',
        },
        {
          id: 'chemistry',
          name: 'كيمياء',
          description: 'المفاهيم الأساسية والمعادلات والتفكير العلمي.',
        },
        {
          id: 'agenda',
          name: 'أجندة',
          description: 'تنظيم الخطة الدراسية ومتابعة أسبوعية لواجبات المدرسة.',
        },
      ],
    },
    formatNote: 'الدروس فردية أو جماعية حسب المادة وحاجة الطالب.',
  },
  why: {
    eyebrow: 'لماذا تجاوز',
    title: 'لأن الأهل يريدون مكاناً واحداً يطمئنّون إليه',
    intro: 'جمعنا ما يحتاجه الطفل في مكان واحد، بدل توزيع المواعيد بين أساتذة ومراكز متفرقة.',
    cards: [
      {
        title: 'موسيقى ودراسة معاً',
        body: 'يمكن ترتيب الآلات والمواد ضمن أسبوع واحد، بدل التنقل بين أماكن متفرقة.',
      },
      {
        title: 'متابعة واضحة',
        body: 'نتابع تقدّم الطالب ونوضّح للأهل الخطوة التالية.',
      },
      {
        title: 'تعرّفوا على الأستاذ أولاً',
        body: 'الاستشارة الأولى ولقاء الأستاذ مجانيان، لتقرّروا بثقة.',
      },
      {
        title: 'قريب منكم',
        body: 'في شيّاح، من الاثنين إلى السبت، 9:00–21:00.',
      },
    ],
    values: ['الثقة', 'التقدّم', 'الاستمرارية', 'الاهتمام', 'الإتقان'],
  },
  how: {
    eyebrow: 'كيف نسجّل',
    title: 'من الزيارة الأولى إلى الدرس الأول',
    intro: 'خطوات بسيطة، سواء كنتم تعرفون الآلة أو المادة التي تريدونها أو ما زلتم تختارون.',
    steps: [
      {
        title: 'زوروا المركز أو اتصلوا',
        body: 'تعرّفوا على المكان والبرامج، واسألوا عن كل ما يهمكم.',
      },
      {
        title: 'استشارة أولى ولقاء الأستاذ',
        body: 'نناقش مستوى الطالب واهتماماته، ونقترح المسار المناسب، دون التزام.',
      },
      {
        title: 'اختاروا الجدول وسجّلوا',
        body: 'نحدّد الموعد الأسبوعي ونبدأ. الدفع نقداً أو بالبطاقة في المركز.',
      },
    ],
  },
  about: {
    eyebrow: 'عن تجاوز',
    title: 'تعلّم يحتاج وقتاً واهتماماً',
    body: 'تجاوز مركز في شيّاح للأطفال والمراهقين. نؤمن أن التعلّم يحتاج وقتاً، وأستاذاً يعرف الطالب، وبيئة تشجّع على المحاولة. لهذا نجمع الموسيقى والمواد الدراسية تحت سقف واحد، ونُبقي التواصل مع الأهل واضحاً ومباشراً.',
    teacherNote: 'تعرّفوا على الأستاذ أثناء الاستشارة الأولى.',
    imageAlt: 'آلات وترية على طاولة خشبية.',
  },
  faq: {
    eyebrow: 'الأسئلة الشائعة',
    title: 'أسئلة يطرحها الأهل',
    listLabel: 'الأسئلة الشائعة',
    items: [
      {
        question: 'ما الأعمار التي تستقبلونها؟',
        answer: 'من KG1 حتى Grade 12، أي من الروضة حتى الثانوية. المركز مخصص للأطفال والمراهقين.',
      },
      {
        question: 'هل يمكنني مقابلة الأستاذ قبل التسجيل؟',
        answer: 'نعم. الاستشارة الأولى ولقاء الأستاذ مجانيان، دون أي التزام.',
      },
      {
        question: 'كيف أسجّل ابني أو ابنتي؟',
        answer:
          'بالزيارة إلى المركز في شيّاح أو بالاتصال هاتفياً. لا يوجد تسجيل إلكتروني على هذه الصفحة.',
      },
      {
        question: 'ما البرامج المتاحة؟',
        answer: 'بيانو، غيتار، وكمان؛ ورياضيات، عربي، إنكليزي، فيزياء، كيمياء، وأجندة.',
      },
      {
        question: 'هل الدروس فردية أم جماعية؟',
        answer: 'الاثنان متاحان، حسب المادة وحاجة الطالب.',
      },
      {
        question: 'ما مواعيد الدوام؟',
        answer: 'من الاثنين إلى السبت، من 9:00 إلى 21:00. الأحد مغلق.',
      },
      {
        question: 'أين تقعونه؟',
        answer: 'في شيّاح، لبنان. الخريطة موجودة في قسم الموقع أدناه، ويمكنكم الاتصال قبل الزيارة.',
      },
      {
        question: 'هل يمكنني الدفع بالبطاقة؟',
        answer: 'نعم، نقبل النقد والبطاقة عند الدفع في المركز.',
      },
    ],
  },
  location: {
    eyebrow: 'الموقع والتواصل',
    title: 'زورونا في شيّاح',
    intro: 'نحن هنا للإجابة على أسئلتكم ومساعدتكم في اختيار البرنامج المناسب.',
    details: [
      { id: 'address', label: 'العنوان', value: 'شيّاح، لبنان' },
      { id: 'hours', label: 'الدوام', value: 'الاثنين–السبت، 9:00–21:00' },
      { id: 'phone', label: 'الهاتف', value: '+961 03 123 456' },
      { id: 'payment', label: 'الدفع', value: 'نقداً أو بالبطاقة في المركز' },
      { id: 'enrollment', label: 'التسجيل', value: 'بالزيارة أو الاتصال' },
    ],
    hoursNote: 'الأحد مغلق',
    map: {
      title: 'شيّاح على الخريطة',
      body: 'افتحوا الخريطة لرؤية الموقع. يتم تحميلها من Google Maps عند الطلب.',
      show: 'عرض الخريطة',
      open: 'افتح في خرائط Google',
      iframeTitle: 'خريطة شيّاح',
      newTab: 'يفتح الخريطة في نافذة جديدة',
      loading: 'جارٍ تحميل الخريطة…',
    },
    directions: 'الحصول على الاتجاهات',
  },
  finalCta: {
    title: 'ابدأوا بالاستشارة الأولى',
    body: 'زيارة أو مكالمة واحدة تكفي للتعرّف على المركز والأستاذ، واختيار الخطوة التالية.',
    call: 'اتصلوا بنا',
    directions: 'الحصول على الاتجاهات',
  },
  footer: {
    tagline: 'تعلّم، أبدع، وتقدّم',
    navLabel: 'روابط التذييل',
    credits: 'حقوق الصور',
    fontLicense: 'ترخيص الخط',
    copyright: '© 2026 تجاوز. جميع الحقوق محفوظة.',
  },
  phone: {
    ...phone,
    aria: 'اتصلوا بمركز تجاوز على +961 03 123 456',
  },
  address: 'شيّاح، لبنان',
  mapQuery,
};

const english: LandingContent = {
  lang: 'en',
  dir: 'ltr',
  meta: {
    title: 'Tajawaz | Learn, create, and move forward',
    description:
      'Tajawaz center in Chiyeh: music lessons and academic support for children and teenagers from KG1 to Grade 12, with a free first consultation.',
  },
  skipLink: 'Skip to content',
  nav: {
    label: 'Primary',
    items: [
      { href: '#programs', label: 'Programs' },
      { href: '#why', label: 'Why Tajawaz' },
      { href: '#how', label: 'How to enroll' },
      { href: '#faq', label: 'FAQ' },
      { href: '#location', label: 'Location' },
    ],
  },
  header: {
    brand: 'Tajawaz',
    subline: 'Learn, create, move forward',
    login: 'Log in',
    openMenu: 'Menu',
    closeMenu: 'Close',
    languageLabel: 'العربية',
    languageAria: 'Switch to Arabic',
  },
  hero: {
    badge: 'KG1 – Grade 12 · Chiyeh',
    title: 'Tajawaz... learn, create, and move forward.',
    body: 'Tajawaz brings music learning and academic support together in one place, for children and teenagers from kindergarten through Grade 12. Piano, guitar, violin, and school subjects, with a clear plan and a clear next step.',
    primaryCta: 'Log in',
    secondaryCta: 'Explore programs',
    note: 'The first consultation and teacher meeting are free, with no obligation.',
    imageAlt: 'Two hands playing piano keys.',
    factAges: 'KG1 to Grade 12',
    factPlace: 'Chiyeh',
  },
  valueStrip: [
    {
      title: 'Music and schoolwork together',
      body: 'No need to juggle schedules across different tutors and places.',
    },
    {
      title: 'KG1 to Grade 12',
      body: "Programs that fit the student's age and school year.",
    },
    {
      title: 'Free first consultation',
      body: 'Meet the teacher and see the center before you enroll.',
    },
  ],
  programs: {
    eyebrow: 'Programs',
    title: 'Two tracks, one center',
    intro:
      'Choose an instrument or a school subject. Lessons are available one-to-one or in groups, on a clear weekly schedule.',
    music: {
      title: 'Music',
      badge: 'Instruments',
      programs: [
        {
          id: 'piano',
          name: 'Piano',
          description: 'Technique, note reading, and pieces from the first lesson.',
        },
        {
          id: 'guitar',
          name: 'Guitar',
          description: 'Chords, rhythm, and songs, with room to choose what you play.',
        },
        {
          id: 'violin',
          name: 'Violin',
          description: 'Bow control, pitch, and ensemble habits from the start.',
        },
      ],
    },
    academics: {
      title: 'Academics',
      badge: 'School support',
      programs: [
        {
          id: 'math',
          name: 'Math',
          description: "Number sense, algebra, and problem solving for the student's grade.",
        },
        {
          id: 'arabic',
          name: 'Arabic',
          description: 'Reading, writing, and grammar support that follows the school year.',
        },
        {
          id: 'english',
          name: 'English',
          description: "Reading, writing, and conversation practice at the student's level.",
        },
        {
          id: 'physics',
          name: 'Physics',
          description: 'Mechanics, electricity, and exam-style practice.',
        },
        {
          id: 'chemistry',
          name: 'Chemistry',
          description: 'Core concepts, equations, and scientific reasoning.',
        },
        {
          id: 'agenda',
          name: 'Agenda',
          description: 'Study planning and weekly follow-up for school assignments.',
        },
      ],
    },
    formatNote: 'Lessons are one-to-one or in groups, depending on the subject and the student.',
  },
  why: {
    eyebrow: 'Why Tajawaz',
    title: 'Because parents want one place they can trust',
    intro:
      'We brought together what a child needs in one place, instead of splitting schedules between tutors and centers.',
    cards: [
      {
        title: 'Music and schoolwork together',
        body: 'Instruments and subjects can be arranged across one week, instead of moving between different places.',
      },
      {
        title: 'Clear follow-up',
        body: "We follow the student's progress and explain the next step to parents.",
      },
      {
        title: 'Meet the teacher first',
        body: 'The first consultation and teacher meeting are free, so you can decide with confidence.',
      },
      {
        title: 'Close to home',
        body: 'In Chiyeh, Monday to Saturday, 9:00–21:00.',
      },
    ],
    values: ['Trust', 'Progress', 'Consistency', 'Care', 'Craft'],
  },
  how: {
    eyebrow: 'How to enroll',
    title: 'From the first visit to the first lesson',
    intro:
      'A simple start, whether you already know the instrument or subject you want, or you are still choosing.',
    steps: [
      {
        title: 'Visit or call',
        body: 'See the place and the programs, and ask anything you need to know.',
      },
      {
        title: 'Free consultation and teacher meeting',
        body: "We discuss the student's level and interests, and suggest a suitable path, with no obligation.",
      },
      {
        title: 'Choose a schedule and enroll',
        body: 'We agree on the weekly time and begin. Payment is cash or card at the center.',
      },
    ],
  },
  about: {
    eyebrow: 'About Tajawaz',
    title: 'Learning needs time and care',
    body: 'Tajawaz is a center in Chiyeh for children and teenagers. We believe learning needs time, a teacher who knows the student, and an environment that encourages trying. That is why we bring music and school subjects under one roof, and keep communication with parents clear and direct.',
    teacherNote: 'Meet the teacher during the first consultation.',
    imageAlt: 'String instruments on a wooden table.',
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Questions parents ask',
    listLabel: 'Frequently asked questions',
    items: [
      {
        question: 'What ages do you accept?',
        answer:
          'KG1 to Grade 12, from kindergarten through secondary school. The center is for children and teenagers.',
      },
      {
        question: 'Can I meet the teacher before enrolling?',
        answer: 'Yes. The first consultation and teacher meeting are free, with no obligation.',
      },
      {
        question: 'How do I enroll my child?',
        answer:
          'Visit the center in Chiyeh or call us. There is no online enrollment on this page.',
      },
      {
        question: 'What programs are available?',
        answer:
          'Piano, guitar, and violin; plus math, Arabic, English, physics, chemistry, and Agenda.',
      },
      {
        question: 'Are lessons one-to-one or in groups?',
        answer: "Both are available, depending on the subject and the student's needs.",
      },
      {
        question: 'What are your hours?',
        answer: 'Monday to Saturday, 9:00–21:00. Sunday is closed.',
      },
      {
        question: 'Where are you located?',
        answer:
          'In Chiyeh, Lebanon. The map is in the location section below, and you can call before visiting.',
      },
      {
        question: 'Can I pay by card?',
        answer: 'Yes, we accept cash and card at the center.',
      },
    ],
  },
  location: {
    eyebrow: 'Location and contact',
    title: 'Visit us in Chiyeh',
    intro: 'We are here to answer your questions and help you choose the right program.',
    details: [
      { id: 'address', label: 'Address', value: 'Chiyeh, Lebanon' },
      { id: 'hours', label: 'Hours', value: 'Monday–Saturday, 9:00–21:00' },
      { id: 'phone', label: 'Phone', value: '+961 03 123 456' },
      { id: 'payment', label: 'Payment', value: 'Cash or card at the center' },
      { id: 'enrollment', label: 'Enrollment', value: 'Visit or call' },
    ],
    hoursNote: 'Sunday closed',
    map: {
      title: 'Chiyeh on the map',
      body: 'Open the map to see the location. It loads from Google Maps on request.',
      show: 'Show map',
      open: 'Open in Google Maps',
      iframeTitle: 'Map of Chiyeh',
      newTab: 'Opens the map in a new tab',
      loading: 'Loading map…',
    },
    directions: 'Get directions',
  },
  finalCta: {
    title: 'Start with the first consultation',
    body: 'One visit or call is enough to meet the center and the teacher, and choose the next step.',
    call: 'Call us',
    directions: 'Get directions',
  },
  footer: {
    tagline: 'Learn, create, and move forward.',
    navLabel: 'Footer',
    credits: 'Image credits',
    fontLicense: 'Font license',
    copyright: '© 2026 Tajawaz. All rights reserved.',
  },
  phone: {
    ...phone,
    aria: 'Call Tajawaz center on +961 03 123 456',
  },
  address: 'Chiyeh, Lebanon',
  mapQuery,
};

export const landingContent: Record<Lang, LandingContent> = {
  ar: arabic,
  en: english,
};

/** Google Maps embed URL for the click-to-load facade. */
export function mapEmbedUrl(query: string = mapQuery): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

/** Google Maps deep link used by the directions and "open" actions. */
export function mapLinkUrl(query: string = mapQuery): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

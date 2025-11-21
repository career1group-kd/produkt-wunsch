export type Category = {
  id: string;
  label: string;
  icon?: string;
  children?: Category[];
  items?: string[];
};

export const productHierarchy: Category[] = [
  {
    id: "management",
    label: "Management & Agile",
    icon: "Briefcase",
    children: [
      {
        id: "agile",
        label: "Agile & Scrum",
        items: [
          "Scrum Product Owner",
          "Agiler Projektmanager - Digitale Transformation",
          "Agiles Coaching",
          "Design Thinking & KI im PM",
          "Interkulturelles Projektmanagement"
        ]
      },
      {
        id: "classic-pm",
        label: "Projektmanagement (Klassisch)",
        items: [
          "Projektmanagement Zertifizierungen (GPM, IPMA, Prince2, ITIL4)",
          "IPMA Level D",
          "IPMA Level C",
          "Prince, IPM",
          "MS Project, diverse Tools",
          "Jira & Confluence Kurs"
        ]
      },
      {
        id: "leadership",
        label: "Leadership & Strategy",
        items: [
          "Leadership Kurs",
          "Change und Lean Management Kurs",
          "Business Development Kurs",
          "Digitale Transformation Kurs",
          "Nachhaltigkeitsmanagement CSR Kurs",
          "Digitale Management Strategien",
          "Strategie-Berater",
          "Feedbackmethoden für Führungskräfte"
        ]
      }
    ]
  },
  {
    id: "it-dev",
    label: "IT & Entwicklung",
    icon: "Code",
    children: [
      {
        id: "coding",
        label: "Programmierung",
        items: [
          "Python Kurs",
          "Java Kurs",
          "C++ Kurs",
          "Programmiersprache C#",
          "Frontend-Entwicklung mit betreuter Projektarbeit",
          "Fortgeschritteneres HTML & CSS",
          "NumPy und SciPy in Python",
          "Praktische Programmieranwendung",
          "APP Entwicklung, Java, C++",
          "Node.js",
          "React Schulung"
        ]
      },
      {
        id: "data",
        label: "Data & AI",
        items: [
          "Data-Analyst Kurs",
          "Data Science",
          "Big Data, AI, Change Management",
          "Datenbanken Kurs",
          "Machine Learning",
          "Deep Learning",
          "Power BI",
          "KI - Kurs zum Thema Online Marketing",
          "Programmierung einer KI",
          "KI Kurs Prompting",
          "AI-Promting"
        ]
      },
      {
        id: "cloud-ops",
        label: "Cloud & DevOps",
        items: [
          "Docker",
          "Ansible",
          "Azure",
          "Cloud Automatisierung AWS",
          "Cloud architecture",
          "AZ-305 - Microsoft-Zertifizierungsprüfung",
          "Zertifikat AZ-104"
        ]
      },
      {
        id: "security",
        label: "Cyber Security",
        items: [
          "Cyber Security Kurs",
          "Penetration Tester",
          "Datenschutz und Compliance in der Datensicherheit",
          "Zertifizierung ISO 27001",
          "Comptia Security+",
          "CSID-Zertifizierung",
          "Embedded/Automotive Security"
        ]
      },
      {
        id: "infrastructure",
        label: "Infrastruktur & Admin",
        items: [
          "Netzwerkadministration",
          "Embedded Linux, Linux, C++",
          "Mikrocontroller",
          "Cisco",
          "Comptia N+",
          "CompTIA A+",
          "ITIL 4 Foundation"
        ]
      }
    ]
  },
  {
    id: "marketing",
    label: "Marketing & Design",
    icon: "Megaphone",
    children: [
      {
        id: "social",
        label: "Social Media",
        items: [
          "Instagram Kurs",
          "TikTok Kurs",
          "Facebook Kurs",
          "LinkedIn, Xing Marketing Kurs",
          "Influencer-Marketing",
          "Tieferes Social Media"
        ]
      },
      {
        id: "content",
        label: "Content & Design",
        items: [
          "Content Erstellung Kurs (Adobe)",
          "Photoshop & Indesign Kurs",
          "UX/UI Design Kurs",
          "Videoproduktion",
          "Podcasts Kurs",
          "Pressearbeit, Journalismus",
          "Redaktion",
          "3D/Blender"
        ]
      },
      {
        id: "performance",
        label: "Performance & Analytics",
        items: [
          "E-Commerce Kurs",
          "Marketing Automation Kurs",
          "Analytics, KPI, Tools im Marketing Kurs",
          "Expertenkurs SEO SEA",
          "CRO Inhalte Experten Optimierung",
          "Google Analytics"
        ]
      }
    ]
  },
  {
    id: "business",
    label: "Business & Administration",
    icon: "Building2",
    children: [
      {
        id: "finance",
        label: "Finanzen & Controlling",
        items: [
          "Finanz- und Rechnungswesen Kurs",
          "Controlling",
          "Bilanzbuchhaltung",
          "Personalcontrolling"
        ]
      },
      {
        id: "hr",
        label: "HR & Personal",
        items: [
          "HR-Weiterbildung (Recruiting/Arbeitsrecht)",
          "Bewerber Coaching",
          "Aktive Jobvermittlung"
        ]
      },
      {
        id: "office",
        label: "Office & Organisation",
        items: [
          "Büromanagement",
          "Datenschutzbeauftragter Kurs",
          "Qualitätsmanagement",
          "Business Process Modeling Notation Kurs",
          "Serienbriefe erstellen",
          "KI im Bezug auf office management"
        ]
      },
      {
        id: "sales",
        label: "Vertrieb",
        items: [
          "Vertriebsmanagement Kurs",
          "Vertriebskomponente",
          "Kommunikationsexperte Kurs"
        ]
      }
    ]
  },
  {
    id: "specialized",
    label: "Spezialisierungen",
    icon: "GraduationCap",
    children: [
      {
        id: "industry",
        label: "Industrie & Technik",
        items: [
          "SAP Kurs",
          "SAP Foundation",
          "Revit BIM Kurs",
          "Industrie 4.0, Robotik",
          "Microsoft Robotics",
          "Erneuerbare Energie Beratung"
        ]
      },
      {
        id: "soft-skills",
        label: "Sprachen & Soft Skills",
        items: [
          "Business Englisch Kurs",
          "Deutsch Kurs",
          "Englisch Kurs",
          "Systemisches Coaching"
        ]
      },
      {
        id: "health",
        label: "Gesundheit & Soziales",
        items: [
          "Gesundheitsmanagement Kurs",
          "Umschulung IHK IT im Gesundheitswesen",
          "Pädagogik"
        ]
      }
    ]
  },
  {
    id: "formats",
    label: "Unterrichtsformen & Features",
    icon: "LayoutGrid",
    children: [
      {
        id: "delivery-format",
        label: "Unterrichtsform",
        items: [
          "Präsenzveranstaltung / Vor-Ort-Unterricht",
          "Online-Live-Unterricht",
          "Hybrid (Online + Präsenz)",
          "Selbstlernkurs / E-Learning",
          "Blended Learning"
        ]
      },
      {
        id: "special-features",
        label: "Besondere Anforderungen",
        items: [
          "Kleingruppen-Unterricht",
          "Einzelcoaching / 1:1",
          "Firmeninternes Training",
          "Individuelles Tempo",
          "Barrierefreier Zugang"
        ]
      }
    ]
  }
];

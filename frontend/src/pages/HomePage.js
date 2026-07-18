import { useState, useEffect, useRef } from 'react';
import { SimpleDialog } from '../components/SharedComponents';
import logo from '../assets/logo-cyberbox.png';
import api from '../api';

const HOMEPAGE_DEFAULTS = {
  title: 'Cibersegurança para organizações que não podem parar',
  description:
    'Num contexto em que os ataques cibernéticos aumentam todos os dias, as organizações precisam de proteger os seus sistemas, dados e serviços críticos. Apoiamos empresas e entidades públicas na redução do risco cibernético, no cumprimento de requisitos regulatórios, incluindo a Diretiva Europeia NIS2, e no reforço da sua postura de segurança.',
};

const SERVICES_FALLBACK = [
  {
    icon: 'bi-folder-check',
    title: 'Implementação NIS2',
    description:
      'Análise de enquadramento, definição de políticas de segurança e implementação de controlos técnicos obrigatórios.',
    items: ['Gap Analysis', 'Governação de Risco'],
  },
  {
    icon: 'bi-graph-up-arrow',
    title: 'Auditorias Técnicas',
    description:
      'Avaliação profunda de sistemas, testes de intrusão e análise de vulnerabilidades em arquiteturas críticas.',
    items: ['Pentesting', 'Cloud Security Audit'],
  },
  {
    icon: 'bi-mortarboard',
    title: 'Formação & Awareness',
    description:
      'Capacitação das equipas através de workshops e simulações de phishing para mitigar o risco humano.',
    items: ['Phishing Simulado', 'Workshops Board-Level'],
  },
];
// THREATS list removed

const STANDARDS = ['ISO/IEC 27001', 'NIST Framework', 'CIS Controls', 'ENISA Guidelines', 'OWASP'];

// NIS2_DETAILS list removed



/* ─── Scroll-reveal hook ─── */
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('cb-visible');
          obs.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/* ─── Sub-components ─── */
function NavBar({ onOpenLogin }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`cb-navbar fixed-top ${scrolled ? 'cb-navbar--scrolled' : ''}`}
    >
      <nav className="container-xl py-3">
        <div className="row align-items-center w-100 m-0">
          <div className="col-4 d-flex align-items-center gap-2 p-0">
            <img src={logo} alt="CyberBoxSecurity" width={44} height={44} />
            <span className="cb-brand">CyberBox<span style={{ color: 'var(--cb-primary)' }}>Security</span></span>
          </div>

          <div className="col-4 d-none d-md-flex justify-content-center gap-4 align-items-center p-0">
            {['#inicio', '#empresa', '#servicos', '#nis2', '#contactos'].map((href, i) => (
              <a
                key={href}
                href={href}
                className="cb-nav-link"
              >
                {['Início', 'Apresentação', 'Serviços', 'Diretiva NIS2', 'Contactos'][i]}
              </a>
            ))}
          </div>

          <div className="col-8 col-md-4 d-flex justify-content-end align-items-center p-0">
            <button className="btn cb-btn-primary" onClick={onOpenLogin}>
              Entrar
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}

function HeroSection({ title, description }) {
  const ref = useReveal();
  return (
    <section id="inicio" className="cb-hero d-flex align-items-center" ref={ref}>
      <div className="cb-hero__glow" />
      <div className="container-xl position-relative">
        <div className="row align-items-center g-5">
          <div className="col-lg-7 cb-reveal">
            <span className="cb-eyebrow mb-3 d-inline-block">SEGURANÇA ESTRATÉGICA</span>
            <h1 className="cb-hero__title mb-4">
              {title.split('não podem parar').map((part, i, arr) =>
                i < arr.length - 1 ? (
                  <span key={i}>
                    {part}
                    <span className="cb-accent">não podem parar</span>
                  </span>
                ) : (
                  <span key={i}>{part}</span>
                )
              )}
            </h1>
            <p className="cb-hero__desc mb-5">{description}</p>
            <div className="d-flex flex-wrap gap-3">
              <a href="#servicos" className="btn cb-btn-primary cb-btn-glow">
                Nossos Serviços
              </a>
            </div>
          </div>

          <div className="col-lg-5 d-none d-lg-flex justify-content-center">
            <div className="cb-hero__visual">
              <div className="cb-hero__pulse" />
              <i className="bi bi-shield-lock cb-hero__icon" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AboutSection({ missao, visao, valores }) {
  const ref = useReveal();
  return (
    <section id="empresa" className="py-5 cb-section-dark" ref={ref}>
      <div className="container-xl">
        <div className="text-center mb-5 cb-reveal">
          <h2 className="cb-section-title">Apresentação da Empresa</h2>
          <p className="cb-section-sub mx-auto" style={{ maxWidth: 560 }}>
            Conheça o nosso compromisso, visão de futuro e valores fundamentais de cibersegurança.
          </p>
        </div>
        <div className="row g-4">
          {[
            { title: 'Missão', text: missao, icon: 'bi-shield-check' },
            { title: 'Visão', text: visao, icon: 'bi-eye' },
            { title: 'Valores', text: valores, icon: 'bi-gem' }
          ].map(({ title, text, icon }) => (
            <div key={title} className="col-md-4 cb-reveal">
              <div className="cb-about-card h-100">
                <i className={`bi ${icon} cb-about-icon`} />
                <h3 className="cb-card-title mb-3">{title}</h3>
                <p className="cb-card-body mb-0" style={{ fontSize: '0.95rem' }}>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContextSection() {
  const ref = useReveal();
  return (
    <section id="contexto" className="py-5" ref={ref}>
      <div className="container-xl">
        <div className="text-start mb-4 cb-reveal">
          <h2 className="cb-section-title">O Contexto Atual</h2>
        </div>
        
        <div className="cb-reveal text-start">
          <p className="lead mb-4" style={{ lineHeight: '1.7', color: 'var(--cb-muted)' }}>
            A cibersegurança tornou-se uma prioridade estratégica para organizações públicas e privadas.
          </p>
          
          <ul className="mb-4 ps-3" style={{ lineHeight: '2.0', fontSize: '1.05rem', color: 'var(--cb-muted)' }}>
            <li>Ataques de ransomware</li>
            <li>Exploração de vulnerabilidades</li>
            <li>Ataques a infraestruturas críticas</li>
            <li>Campanhas de phishing direcionado</li>
          </ul>
          
          <p className="mb-0" style={{ lineHeight: '1.7', fontSize: '1rem', color: 'var(--cb-muted)' }}>
            Muitas organizações descobrem tarde demais que não estavam preparadas para um incidente de segurança. Além do impacto operacional, existem hoje obrigações legais e regulatórias que exigem a implementação de medidas adequadas de cibersegurança.
          </p>
        </div>
      </div>
    </section>
  );
}

function Nis2Section({ onShowNis2 }) {
  const ref = useReveal();
  return (
    <section id="nis2" className="py-5 cb-section-border" ref={ref}>
      <div className="container-xl">
        <div className="cb-reveal text-start">
          <h2 className="cb-section-title mb-4">Regulamentação Europeia: Diretiva NIS2</h2>
          <p className="cb-section-sub mb-4">
            A NIS2 estabelece a base para medidas de gestão de riscos de cibersegurança e obrigações de reporte
            para setores críticos. Em Portugal, o{' '}
            <strong className="text-white">CNCS (Centro Nacional de Cibersegurança)</strong> atua como autoridade.
          </p>

          <div className="d-flex flex-column gap-3 mb-4">
            {[
              { icon: 'bi-bank', title: 'Conformidade Obrigatória', sub: 'Sancionamentos pesados e responsabilidade direta da gestão.' },
              { icon: 'bi-buildings', title: 'Entidades Abrangidas', sub: 'Energia, Saúde, Banca, Água, Transportes e Administrações Públicas.' },
            ].map(({ icon, title, sub }) => (
              <div key={title} className="d-flex gap-3 align-items-start text-start">
                <div className="cb-icon-box flex-shrink-0">
                  <i className={`bi ${icon} cb-icon-primary`} />
                </div>
                <div>
                  <strong className="text-white d-block">{title}</strong>
                  <span className="cb-card-body">{sub}</span>
                </div>
              </div>
            ))}
          </div>

          <button className="btn cb-btn-primary" onClick={onShowNis2}>
            NIS2 em Portugal — Saiba Mais
          </button>
        </div>
      </div>
    </section>
  );
}

function ServicesSection({ services }) {
  const ref = useReveal();
  return (
    <section id="servicos" className="py-5 cb-section-dark" ref={ref}>
      <div className="container-xl">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-end mb-5 gap-3">
          <div>
            <h2 className="cb-section-title mb-2">Serviços Especializados</h2>
            <p className="cb-section-sub mb-0">Abordagem holística para garantir a resiliência digital da sua organização.</p>
          </div>
        </div>

        <div className="row g-4">
          {services.map((s) => (
            <div key={s.title} className="col-md-4 cb-reveal">
              <div className="cb-service-card h-100 p-4">
                <div className="cb-service-icon mb-4">
                  <i className={`bi ${s.icon}`} />
                </div>
                <h3 className="cb-card-title mb-3">{s.title}</h3>
                <p className="cb-card-body mb-4">{s.description}</p>
                <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                  {s.items && s.items.map((item) => (
                    <li key={item} className="d-flex align-items-center gap-2 cb-card-body">
                      <i className="bi bi-check-circle-fill cb-icon-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MetricsSection() {
  const ref = useReveal();
  return (
    <section className="py-5 cb-section-border" ref={ref}>
      <div className="container-xl">
        <div className="row g-5 align-items-center">
          <div className="col-lg-6 cb-reveal">
            <h2 className="cb-section-title mb-3">Continuidade de Negócio</h2>
            <p className="cb-section-sub mb-4">
              A cibersegurança não é apenas uma barreira técnica; é o alicerce que garante que a sua operação não para face a incidentes inesperados.
            </p>
            <div className="row g-3">
              {[
                { value: '99.9%', label: 'DISPONIBILIDADE ALVO' },
                { value: '< 2h', label: 'TEMPO DE RECUPERAÇÃO' },
              ].map(({ value, label }) => (
                <div key={label} className="col-6">
                  <div className="cb-metric-card p-3">
                    <div className="cb-metric-value">{value}</div>
                    <div className="cb-badge mt-1">{label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="col-lg-6 cb-reveal">
            <h4 className="text-white fw-bold mb-3">Nossas Metodologias & Standards</h4>
            <div className="d-flex flex-wrap gap-2">
              {STANDARDS.map((s) => (
                <span key={s} className="cb-tag">{s}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}



// ContactSection removed, content moved to Footer

function Footer() {
  return (
    <footer className="cb-footer border-top">
      <div className="container-xl py-5">
        <div className="row g-4">
          <div className="col-md-4" id="contactos">
            <h6 className="text-white fw-bold mb-3">Contactos</h6>
            <p className="cb-card-body mb-0" style={{ fontSize: '0.85rem', lineHeight: '1.6' }}>
              Se pretende avaliar o nível de segurança da sua organização ou preparar-se para os requisitos da Diretiva NIS2, entre em contacto connosco para uma avaliação inicial de maturidade de cibersegurança.
            </p>
          </div>

          <div className="col-6 col-md-2 offset-md-2">
            <h6 className="text-white fw-bold mb-3">Navegação</h6>
            <ul className="list-unstyled d-flex flex-column gap-2">
              {[['#inicio', 'Início'], ['#servicos', 'Serviços'], ['#nis2', 'Diretiva NIS2']].map(([href, label]) => (
                <li key={href}><a href={href} className="cb-footer-link">{label}</a></li>
              ))}
            </ul>
          </div>

          <div className="col-6 col-md-2">
            <h6 className="text-white fw-bold mb-3">Legal</h6>
            <ul className="list-unstyled d-flex flex-column gap-2">
              <li><a href="#" className="cb-footer-link">Privacidade</a></li>
              <li><a href="#" className="cb-footer-link">Termos de Serviço</a></li>
            </ul>
          </div>

          <div className="col-6 col-md-2">
            <h6 className="text-white fw-bold mb-3">Social</h6>
            <ul className="list-unstyled d-flex flex-column gap-2">
              {['LinkedIn', 'Twitter', 'YouTube'].map((s) => (
                <li key={s}><a href="#" className="cb-footer-link">{s}</a></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Main export ─── */
export default function HomeScreen({ onOpenLogin }) {
  const [showNis2, setShowNis2] = useState(false);
  const [dbContents, setDbContents] = useState(null);

  useEffect(() => {
    const loadContents = async () => {
      try {
        const res = await api.get('/homepage');
        if (res.data && res.data.success && res.data.data) {
          setDbContents(res.data.data);
        }
      } catch (err) {
        console.error('Erro ao obter conteúdos dinâmicos:', err);
      }
    };
    loadContents();
  }, []);

  const homepageTitle = dbContents?.hero_title || HOMEPAGE_DEFAULTS.title;
  const homepageDesc  = dbContents?.hero_desc  || HOMEPAGE_DEFAULTS.description;
  const missao = dbContents?.missao || 'Garantir a resiliência e continuidade das operações críticas através de serviços de cibersegurança especializados.';
  const visao = dbContents?.visao || 'Ser a principal referência nacional na implementação de conformidades de cibersegurança e gestão de incidentes.';
  const valores = dbContents?.valores || 'Excelência técnica, ética profissional rigorosa, compromisso de conformidade e integridade.';

  // Parse dynamic services or news from DB if updated by admin
  let services = SERVICES_FALLBACK;
  if (dbContents?.servicos) {
    try {
      services = JSON.parse(dbContents.servicos);
    } catch {
      services = SERVICES_FALLBACK;
    }
  }



  return (
    <>
      {/* ── Global styles injected once ── */}
      <style>{`
        :root {
          --cb-bg:          #051424;
          --cb-surface:     #0d1c2d;
          --cb-surface-2:   #122131;
          --cb-border:      #1e2f42;
          --cb-primary:     #00a3ff;
          --cb-primary-dim: #98cbff;
          --cb-text:        #d4e4fa;
          --cb-muted:       #7a95b0;
          --cb-error:       #ff6b6b;
        }

        body {
          background: radial-gradient(at 0% 0%, rgba(0,163,255,.12) 0, transparent 55%),
                      radial-gradient(at 100% 100%, rgba(152,203,255,.08) 0, transparent 55%),
                      var(--cb-bg);
          background-attachment: fixed;
          color: var(--cb-text);
        }

        /* Reveal animation */
        .cb-reveal { opacity: 0; transform: translateY(24px); transition: opacity .6s ease, transform .6s ease; }
        .cb-visible .cb-reveal, section.cb-visible { opacity: 1; transform: none; }

        /* Navbar */
        .cb-navbar { background: rgba(5,20,36,.85); backdrop-filter: blur(12px); border-bottom: 1px solid var(--cb-border); transition: background .3s; }
        .cb-navbar--scrolled { background: rgba(5,20,36,.97); }
        .cb-brand { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 1.25rem; font-weight: 700; color: #fff; letter-spacing: -.02em; }
        .cb-nav-link { color: var(--cb-muted); text-decoration: none; font-size: .9rem; transition: color .2s; }
        .cb-nav-link:hover { color: var(--cb-primary); }

        /* Buttons */
        .cb-btn-primary { background: var(--cb-primary); color: #003354; font-weight: 700; border: none; border-radius: 8px; }
        .cb-btn-primary:hover { background: var(--cb-primary-dim); color: #003354; transform: translateY(-1px); }
        .cb-btn-glow { box-shadow: 0 0 18px rgba(0,163,255,.35); }
        .cb-btn-glow:hover { box-shadow: 0 0 28px rgba(0,163,255,.55); }
        .cb-btn-outline { border: 1px solid var(--cb-border); color: var(--cb-text); background: transparent; border-radius: 8px; font-weight: 600; }
        .cb-btn-outline:hover { background: var(--cb-surface-2); color: var(--cb-text); }

        /* Hero */
        .cb-hero { min-height: 100vh; padding-top: 80px; background: transparent; }
        .cb-hero__glow { position: absolute; inset: 0; background: radial-gradient(circle at 70% 50%, rgba(0,163,255,.06) 0%, transparent 60%); pointer-events: none; }
        .cb-hero__title { font-size: clamp(2rem, 5vw, 3.5rem); font-weight: 700; line-height: 1.15; letter-spacing: -.02em; color: var(--cb-text); }
        .cb-hero__desc { font-size: 1.1rem; color: var(--cb-muted); max-width: 580px; line-height: 1.7; }
        .cb-accent { color: var(--cb-primary); }
        .cb-eyebrow { font-size: .75rem; font-weight: 600; letter-spacing: .08em; color: var(--cb-primary); border: 1px solid rgba(0,163,255,.3); background: rgba(0,163,255,.08); border-radius: 999px; padding: .25rem .75rem; }

        /* Hero visual */
        .cb-hero__visual { position: relative; width: 340px; height: 340px; display: flex; align-items: center; justify-content: center; }
        .cb-hero__pulse { position: absolute; inset: 0; border-radius: 50%; background: rgba(0,163,255,.12); animation: pulse 3s ease-in-out infinite; }
        .cb-hero__icon { font-size: 9rem; color: var(--cb-primary); opacity: .85; position: relative; z-index: 1; }
        @keyframes pulse { 0%,100%{ transform:scale(1); opacity:.6 } 50%{ transform:scale(1.12); opacity:1 } }

        /* Glass card */
        .cb-glass { background: rgba(18,33,49,.75); backdrop-filter: blur(12px); border: 1px solid var(--cb-border); border-radius: 12px; transition: border-color .3s, box-shadow .3s; }
        .cb-glass:hover { border-color: rgba(0,163,255,.35); box-shadow: 0 0 20px rgba(0,163,255,.1); }

        /* Sections */
        .cb-section-dark { background: transparent; }
        .cb-section-border { border-top: 1px solid var(--cb-border); border-bottom: 1px solid var(--cb-border); }

        /* Section typography */
        .cb-section-title { font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 700; color: var(--cb-text); letter-spacing: -.02em; }
        .cb-section-sub { color: var(--cb-muted); font-size: 1rem; line-height: 1.65; }

        /* Threat cards */
        .cb-threat-icon { font-size: 1.75rem; color: var(--cb-primary); display: block; }
        .cb-card-title { font-size: 1.1rem; font-weight: 600; color: var(--cb-text); }
        .cb-card-body { font-size: .9rem; color: var(--cb-muted); line-height: 1.6; }
        .cb-badge { font-size: .7rem; font-weight: 600; letter-spacing: .06em; color: var(--cb-primary); }
        .cb-divider { height: 1px; background: rgba(0,163,255,.2); }

        /* NIS2 */
        .cb-icon-box { width: 44px; height: 44px; background: var(--cb-surface-2); border: 1px solid var(--cb-border); border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .cb-icon-primary { font-size: 1.2rem; color: var(--cb-primary); }
        .cb-pulse-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--cb-error); animation: blink 1.4s ease-in-out infinite; }
        @keyframes blink { 0%,100%{ opacity:1 } 50%{ opacity:.2 } }
        .cb-bar { background: rgba(0,163,255,.25); border-top: 2px solid var(--cb-primary); border-radius: 3px 3px 0 0; }

        /* Services */
        .cb-service-card { background: var(--cb-surface); border: 1px solid var(--cb-border); border-radius: 12px; transition: background .25s, border-color .25s; cursor: pointer; }
        .cb-service-card:hover { background: var(--cb-surface-2); border-color: rgba(0,163,255,.4); }
        .cb-service-icon { width: 56px; height: 56px; background: rgba(0,163,255,.1); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; color: var(--cb-primary); transition: background .25s, color .25s; }
        .cb-service-card:hover .cb-service-icon { background: var(--cb-primary); color: #003354; }

        /* Metrics */
        .cb-metric-card { background: var(--cb-surface); border: 1px solid var(--cb-border); border-radius: 10px; }
        .cb-metric-value { font-size: 1.8rem; font-weight: 700; color: var(--cb-primary); }

        /* Tags */
        .cb-tag { background: var(--cb-surface-2); border: 1px solid var(--cb-border); border-radius: 6px; padding: .3rem .75rem; font-size: .82rem; color: var(--cb-text); }

        /* Contact */
        .cb-cta { max-width: 760px; }
        .cb-input { background: var(--cb-bg); border: 1px solid var(--cb-border); color: var(--cb-text); border-radius: 8px; min-width: 280px; }
        .cb-input::placeholder { color: var(--cb-muted); }
        .cb-input:focus { background: var(--cb-bg); border-color: var(--cb-primary); color: var(--cb-text); box-shadow: 0 0 0 .2rem rgba(0,163,255,.2); }

        /* About Section (Mission, Vision, Values) */
        .cb-about-card { background: rgba(18,33,49,.5); border: 1px solid var(--cb-border); border-radius: 12px; padding: 2rem; text-align: center; }
        .cb-about-icon { font-size: 2rem; color: var(--cb-primary); margin-bottom: 1rem; display: inline-block; }

        /* News Section */
        .cb-news-card { background: var(--cb-surface); border: 1px solid var(--cb-border); border-radius: 12px; transition: border-color .3s; }
        .cb-news-card:hover { border-color: var(--cb-primary); }
        .cb-news-date { font-size: 0.8rem; color: var(--cb-muted); }

        /* Footer */
        .cb-footer { background: transparent; border-color: var(--cb-border) !important; }
        .cb-footer-link { color: var(--cb-muted); text-decoration: none; font-size: .875rem; transition: color .2s; }
        .cb-footer-link:hover { color: var(--cb-text); }

        /* Link */
        .cb-link { color: var(--cb-primary); text-decoration: none; font-weight: 600; font-size: .9rem; transition: gap .2s; }
        .cb-link:hover { color: var(--cb-primary-dim); }
      `}</style>

      <NavBar onOpenLogin={onOpenLogin} />

      <main>
        <HeroSection title={homepageTitle} description={homepageDesc} />
        <AboutSection missao={missao} visao={visao} valores={valores} />
        <ContextSection />
        <Nis2Section onShowNis2={() => setShowNis2(true)} />
        <ServicesSection services={services} />
      </main>

      <Footer />

      {/* NIS2 Dialog */}
      <SimpleDialog
        show={showNis2}
        title="NIS2 em Portugal"
        description="Diretiva Europeia de Cibersegurança"
        onClose={() => setShowNis2(false)}
        size="modal-dialog modal-lg"
      >
        <div className="d-grid gap-4 text-start p-2" style={{ color: '#212529' }}>
          {/* Section 1: O que é */}
          <div className="border-bottom border-secondary pb-3">
            <h5 className="text-dark fw-bold d-flex align-items-center gap-2 mb-3" style={{ color: '#000000' }}>
              <i className="bi bi-info-circle text-primary"></i> O que é a Diretiva NIS2
            </h5>
            <p className="small text-muted mb-3" style={{ lineHeight: '1.6' }}>
              A Diretiva NIS2 (Network and Information Security Directive 2) é a legislação europeia destinada a reforçar a cibersegurança e a resiliência digital das organizações que prestam serviços essenciais ou importantes para a sociedade e economia.
            </p>
            <span className="small fw-semibold text-dark d-block mb-2">Foco principal de mitigação de ameaças:</span>
            <ul className="mb-3 ps-3 text-muted small" style={{ lineHeight: '1.8' }}>
              {[
                { title: 'Ransomware', text: 'Ataques de ransomware' },
                { title: 'Vulnerabilidades', text: 'Exploração de vulnerabilidades em infraestruturas críticas' },
                { title: 'Espionagem', text: 'Espionagem digital' },
                { title: 'Cadeias de Abastecimento', text: 'Ataques a serviços públicos e cadeias de abastecimento' }
              ].map((item, idx) => (
                <li key={idx}>
                  <strong className="text-black" style={{ color: '#000000' }}>{item.title}</strong> — {item.text}
                </li>
              ))}
            </ul>
            <div className="p-3 rounded border border-secondary small text-muted d-flex gap-2 align-items-start" style={{ background: 'rgba(0, 0, 0, 0.03)' }}>
              <i className="bi bi-calendar-event text-info mt-0.5"></i>
              <span>
                A diretiva entrou em vigor na União Europeia em 2023 e foi transposta para a legislação portuguesa através do <strong>Decreto-Lei n.º 125/2025</strong>.
              </span>
            </div>
          </div>

          {/* Section 2: A quem se aplica */}
          <div className="border-bottom border-secondary pb-3">
            <h5 className="text-dark fw-bold d-flex align-items-center gap-2 mb-3" style={{ color: '#000000' }}>
              <i className="bi bi-people text-primary"></i> A quem se aplica
            </h5>
            <p className="small text-muted mb-3">
              A NIS2 aplica-se a <strong>Entidades Essenciais</strong> e <strong>Entidades Importantes</strong> nos seguintes setores:
            </p>
            <ul className="mb-3 ps-3 text-muted small" style={{ lineHeight: '1.8' }}>
              {['Energia', 'Transportes', 'Saúde', 'Água potável e saneamento', 'Infraestruturas digitais', 'Administração pública'].map((sector) => (
                <li key={sector} style={{ color: '#212529' }}>
                  {sector}
                </li>
              ))}
            </ul>
            <div className="p-3 rounded border border-secondary small text-muted d-flex gap-2 align-items-start" style={{ background: 'rgba(0, 0, 0, 0.03)' }}>
              <i className="bi bi-building text-info mt-0.5"></i>
              <span>
                De forma geral aplica-se a organizações com mais de <strong>50 colaboradores</strong> ou com volume de negócios superior a <strong>10 milhões de euros</strong>. Em Portugal, a autoridade responsável é o <strong>Centro Nacional de Cibersegurança (CNCS)</strong>.
              </span>
            </div>
          </div>

          {/* Section 3: Sanções */}
          <div>
            <h5 className="text-dark fw-bold d-flex align-items-center gap-2 mb-3" style={{ color: '#000000' }}>
              <i className="bi bi-exclamation-triangle text-danger"></i> Sanções por incumprimento
            </h5>
            <ul className="mb-0 ps-3 text-muted small" style={{ lineHeight: '1.8' }}>
              {[
                'Até 10 milhões de euros ou 2% do volume de negócios (Entidades Essenciais)',
                'Até 7 milhões de euros ou 1,4% do volume de negócios (Entidades Importantes)',
                'Auditorias obrigatórias',
                'Ordens de implementação de medidas de segurança',
                'Responsabilização da gestão executiva'
              ].map((sanction, idx) => (
                <li key={idx} style={{ color: '#212529' }}>
                  {sanction}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SimpleDialog>
    </>
  );
}
import { Link } from "react-router-dom";
import { useRef, useEffect } from "react";

// ─── DONNÉES ──────────────────────────────────────────────────

const NAV_LINKS = ["Fonctionnalités", "Solutions", "Tarifs", "Ressources"];

const STATS = [
  { num: "10M+", label: "Mots-clés suivis" },
  { num: "800K", label: "Utilisateurs actifs" },
  { num: "190+", label: "Pays couverts" },
  { num: "99.9%", label: "Disponibilité" },
];

const FEATURES = [
  {
    title: "Recherche de mots-clés",
    desc: "Trouvez les meilleures opportunités SEO avec des données de volume et de difficulté en temps réel.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    title: "Analyse de la concurrence",
    desc: "Découvrez la stratégie SEO de vos concurrents et identifiez leurs mots-clés les plus performants.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    title: "Suivi de position",
    desc: "Suivez vos classements quotidiennement sur Google, Bing et Yahoo dans n'importe quelle région.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
  {
    title: "Audit de backlinks",
    desc: "Analysez votre profil de liens entrants et identifiez les opportunités de link building.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
  },
  {
    title: "Audit technique SEO",
    desc: "Détectez et corrigez les erreurs techniques qui freinent votre positionnement.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    title: "Rapports automatisés",
    desc: "Générez des rapports professionnels et planifiez leur envoi automatique à vos clients.",
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" strokeWidth="1.8">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
];

// ─── HERO ANIMÉ ───────────────────────────────────────────────

function HeroAnimation() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animId, t = 0;
    let particles = [], lines = [], chartPts = [];
    let W, H;
    const ACCENT = "var(--accent)";
    const ACCENT_LIGHT = "#a78bfa";

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = canvas.width = rect.width;
      H = canvas.height = rect.height;
      chartPts = [];
      for (let i = 0; i < 60; i++) {
        chartPts.push({
          x: W * 0.05 + (W * 0.9 / 59) * i,
          y: H * 0.75 - Math.sin(i * 0.18) * 40 - i * 1.1,
        });
      }
    }

    function drawGrid() {
      ctx.strokeStyle = "rgba(99,102,241,0.07)"; ctx.lineWidth = 0.5;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }

    function drawChart() {
      const progress = Math.min(1, t / 180);
      const visible = Math.floor(progress * chartPts.length);
      if (visible < 2) return;
      const pts = chartPts.slice(0, visible);
      ctx.beginPath(); ctx.moveTo(pts[0].x, H * 0.82);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, H * 0.82); ctx.closePath();
      ctx.fillStyle = "rgba(99,102,241,0.12)"; ctx.fill();
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const mx = (pts[i-1].x + pts[i].x) / 2, my = (pts[i-1].y + pts[i].y) / 2;
        ctx.quadraticCurveTo(pts[i-1].x, pts[i-1].y, mx, my);
      }
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.stroke();
      const last = pts[pts.length - 1];
      ctx.beginPath(); ctx.arc(last.x, last.y, 4, 0, Math.PI * 2); ctx.fillStyle = ACCENT; ctx.fill();
      ctx.beginPath(); ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(99,102,241,0.4)"; ctx.lineWidth = 1.5; ctx.stroke();
    }

    function drawBars() {
      const bars = [0.3, 0.5, 0.4, 0.7, 0.6, 0.85, 0.75, 0.9];
      const progress = Math.min(1, (t - 60) / 120);
      if (progress <= 0) return;
      bars.forEach((v, i) => {
        const bh = v * H * 0.32 * progress;
        const x = W * 0.62 + i * 28, y = H * 0.78 - bh;
        ctx.fillStyle = i === 7 ? ACCENT : "rgba(99,102,241,0.3)";
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, 18, bh, 2) : ctx.rect(x, y, 18, bh);
        ctx.fill();
        ctx.strokeStyle = "rgba(167,139,250,0.4)"; ctx.lineWidth = 0.5; ctx.stroke();
      });
    }

    function drawRing() {
      const cx = W * 0.15, cy = H * 0.38, r = 36;
      const progress = Math.min(1, (t - 30) / 100);
      if (progress <= 0) return;
      ctx.strokeStyle = "rgba(99,102,241,0.15)"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.74 * progress); ctx.stroke();
      ctx.fillStyle = "#c4b5fd"; ctx.font = "500 13px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(Math.round(74 * progress) + "%", cx, cy);
    }

    function drawPulse() {
      const cx = W * 0.5, cy = H * 0.72;
      [40, 70, 100].forEach((r, i) => {
        const pulse = Math.sin(t * 0.04 + i) * 0.5 + 0.5;
        ctx.strokeStyle = `rgba(99,102,241,${(0.15 - i * 0.04) * pulse})`;
        ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.arc(cx, cy, r + pulse * 8, 0, Math.PI * 2); ctx.stroke();
      });
    }

    function frame() {
      ctx.clearRect(0, 0, W, H);
      drawGrid(); drawPulse();
      if (t % 3 === 0) particles.push({ x: Math.random()*W, y: H+10, vx:(Math.random()-0.5)*0.6, vy:-(0.4+Math.random()*0.8), r:1+Math.random()*2, life:1, decay:0.004+Math.random()*0.003, col:Math.random()<0.6?ACCENT:ACCENT_LIGHT });
      if (t % 18 === 0) { const x1=Math.random()*W,y1=Math.random()*H,a=Math.random()*Math.PI*2,l=40+Math.random()*80; lines.push({x1,y1,x2:x1+Math.cos(a)*l,y2:y1+Math.sin(a)*l,life:1,decay:0.012}); }
      lines = lines.filter(l=>l.life>0);
      lines.forEach(l => { ctx.strokeStyle=`rgba(167,139,250,${l.life*0.25})`; ctx.lineWidth=0.5; ctx.beginPath(); ctx.moveTo(l.x1,l.y1); ctx.lineTo(l.x2,l.y2); ctx.stroke(); l.life-=l.decay; });
      particles = particles.filter(p=>p.life>0);
      particles.forEach(p => { ctx.fillStyle=`rgba(${p.col===ACCENT?"99,102,241":"167,139,250"},${p.life*0.8})`; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); p.x+=p.vx; p.y+=p.vy; p.life-=p.decay; });
      drawChart(); drawBars(); drawRing();
      t++; animId = requestAnimationFrame(frame);
    }

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas.parentElement);
    resize(); frame();
    return () => { cancelAnimationFrame(animId); observer.disconnect(); };
  }, []);

  return (
    <div style={{ position:"relative", width:"100%", height:480, overflow:"hidden", backgroundColor:"#0f172a" }}>
      <canvas ref={canvasRef} style={{ position:"absolute", inset:0, width:"100%", height:"100%", display:"block" }} />
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", pointerEvents:"none", zIndex:2, gap:10 }}>
        <span style={{ fontSize:13, fontWeight:500, color:"#a78bfa", letterSpacing:"0.18em", textTransform:"uppercase" }}>SeoMind</span>
        <h1 style={{ fontSize:42, fontWeight:500, color:"#e2e8f0", textAlign:"center", lineHeight:1.15, margin:0, maxWidth:900 }}>
          Outil SEO intelligent avec IA pour analyser et optimiser votre site web
        </h1>
        <p style={{ fontSize:14, color:"#94a3b8", letterSpacing:"0.04em", margin:0, maxWidth:680, textAlign:"center", lineHeight:1.6 }}>
          Analyse automatique du trafic, des mots-clés et génération de recommandations SEO avec intelligence artificielle.
        </p>
        <div style={{ display:"flex", gap:12, marginTop:16, pointerEvents:"all" }}>
          <Link to="/register" style={{ padding:"12px 24px", borderRadius:8, fontSize:14, fontWeight:500, backgroundColor:"var(--accent)", color:"#fff", border:"none", cursor:"pointer", textDecoration:"none" }}>
            Commencer gratuitement
          </Link>
          <Link to="/demo" style={{ padding:"12px 24px", borderRadius:8, fontSize:14, fontWeight:500, backgroundColor:"transparent", color:"#c4b5fd", border:"1px solid rgba(99,102,241,0.4)", cursor:"pointer", textDecoration:"none" }}>
            Voir une démo
          </Link>
        </div>
      </div>
      <div style={{ position:"absolute", bottom:28, left:0, right:0, display:"flex", justifyContent:"center", gap:48, zIndex:2 }}>
        {[["10M+","Mots-clés"],["800K","Utilisateurs"],["190+","Pays"]].map(([v,l]) => (
          <div key={l} style={{ textAlign:"center" }}>
            <div style={{ fontSize:22, fontWeight:500, color:"#c4b5fd" }}>{v}</div>
            <div style={{ fontSize:11, color:"#94a3b8", marginTop:2, letterSpacing:"0.06em" }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── STATS ────────────────────────────────────────────────────

function Stats() {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", borderTop:"1px solid var(--border)", borderBottom:"1px solid var(--border)" }}>
      {STATS.map((s, i) => (
        <div key={s.label} style={{ padding:"32px 24px", textAlign:"center", borderRight: i < 3 ? "1px solid var(--border)" : "none" }}>
          <div style={{ fontSize:32, fontWeight:600, color:"var(--accent)" }}>{s.num}</div>
          <div style={{ fontSize:14, color:"var(--text-secondary)", marginTop:4 }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── FEATURES ─────────────────────────────────────────────────

function Features() {
  return (
    <section style={{ padding:"64px 48px", backgroundColor:"var(--bg-primary)" }}>
      <div style={{ maxWidth:960, margin:"0 auto" }}>
        <p style={{ fontSize:12, fontWeight:600, color:"var(--accent)", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Fonctionnalités</p>
        <h2 style={{ fontSize:32, fontWeight:600, marginBottom:12, color:"var(--text-primary)" }}>Tout ce dont vous avez besoin</h2>
        <p style={{ fontSize:16, color:"var(--text-secondary)", maxWidth:500, marginBottom:40, lineHeight:1.6 }}>
          Des outils puissants pour analyser, optimiser et dominer votre marché digital.
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
          {FEATURES.map(f => (
            <div key={f.title} style={{ backgroundColor:"var(--bg-secondary)", border:"1px solid var(--border)", borderRadius:12, padding:24 }}>
              <div style={{ width:40, height:40, borderRadius:8, backgroundColor:"rgba(99,102,241,0.1)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:14 }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize:15, fontWeight:600, marginBottom:8, color:"var(--text-primary)" }}>{f.title}</h3>
              <p style={{ fontSize:14, color:"var(--text-secondary)", lineHeight:1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── CTA ──────────────────────────────────────────────────────

function CTA() {
  return (
    <section style={{ padding:"64px 48px", textAlign:"center", backgroundColor:"var(--bg-secondary)", borderTop:"1px solid var(--border)" }}>
      <h2 style={{ fontSize:36, fontWeight:600, marginBottom:16, color:"var(--text-primary)" }}>Prêt à passer au niveau supérieur ?</h2>
      <p style={{ fontSize:16, color:"var(--text-secondary)", marginBottom:32 }}>
        Rejoignez des milliers d'équipes qui utilisent SeoMind pour dominer leur marché.
      </p>
      <div style={{ display:"flex", gap:12, justifyContent:"center" }}>
        <Link to="/register" style={{ padding:"14px 28px", borderRadius:8, fontSize:16, fontWeight:500, backgroundColor:"var(--accent)", color:"#fff", border:"none", cursor:"pointer", textDecoration:"none" }}>
          Démarrer l'essai gratuit
        </Link>
        <Link to="/contact" style={{ padding:"14px 28px", borderRadius:8, fontSize:16, fontWeight:500, backgroundColor:"transparent", border:"1px solid var(--border)", color:"var(--text-primary)", cursor:"pointer", textDecoration:"none" }}>
          Contacter les ventes
        </Link>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────

function Footer() {
  return (
    <footer style={{ padding:"24px 48px", display:"flex", justifyContent:"space-between", alignItems:"center", borderTop:"1px solid var(--border)", fontSize:13, color:"var(--text-secondary)" }}>
      <span>© 2026 SeoMind. Tous droits réservés.</span>
      <div style={{ display:"flex", gap:20 }}>
        {["Confidentialité","CGU","Contact"].map(l => (
          <a key={l} href="#" style={{ color:"var(--text-secondary)", textDecoration:"none" }}>{l}</a>
        ))}
      </div>
    </footer>
  );
}

// ─── PAGE PRINCIPALE ──────────────────────────────────────────

export default function Home() {
  return (
    <div style={{ fontFamily:"'Segoe UI', sans-serif", color:"var(--text-primary)", backgroundColor:"var(--bg-primary)" }}>
      <HeroAnimation />
      <Stats />
      <Features />
      <CTA />
      <Footer />
    </div>
  );
}

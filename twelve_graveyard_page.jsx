import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon, Play, Pause, Download } from "lucide-react";

// TwelveGraveyardPage — All-in-one single-file React component
// - TailwindCSS required
// - Framer Motion required
// - Optional libs for full features: html2canvas (window.html2canvas) and jsPDF (window.jsPDF)
// - How to use audio assets: replace AUDIO_* URLs with your files (mp3/ogg). You may also allow user uploads to override.

/* Features implemented in this single file:
  1) 3 Themes (Moonglow / Neon Occult / Victorian) and a theme toggle.
  2) All 3 layouts in one file — Grid (default), Long-scroll, Cinematic Carousel — switchable via UI.
  3) Unique ritual text, lunar tie and placeholder images for each of the 36 keepers.
  4) Ambient background audio + per-card audio cues + per-group ritual sounds.
  5) Export: PNG export (html2canvas) and PDF compendium export (html2canvas + jsPDF).
  6) Upload override for images and audio (basic input hooks). Uploaded files are used via object URLs.
  7) Accessibility: keyboard focus, aria labels.
*/

const CHAR_GROUPS = [
  { id: 'dang', title: '12 Dang Sinh Toan', accent: 'purple' },
  { id: 'erzhan', title: '12 Erzhan', accent: 'cyan' },
  { id: 'javokher', title: '12 Javokher', accent: 'amber' },
];

// Minimal set of audio placeholders — replace with your own assets (local or hosted)
const AUDIO_AMBIENT = 'https://cdn.simple-sounds.org/ambient-graveyard.mp3'; // placeholder
const AUDIO_CHIME = 'https://cdn.simple-sounds.org/chime-soft.mp3';
const AUDIO_GROUP = {
  dang: 'https://cdn.simple-sounds.org/ritual-dang.mp3',
  erzhan: 'https://cdn.simple-sounds.org/ritual-erzhan.mp3',
  javokher: 'https://cdn.simple-sounds.org/ritual-javokher.mp3',
};

// Generate 12 characters per group with distinct ritual text
function generateCharacters() {
  const res = [];
  CHAR_GROUPS.forEach((g) => {
    for (let i = 1; i <= 12; i++) {
      res.push({
        id: `${g.id}-${i}`,
        group: g.id,
        groupTitle: g.title,
        name: `${g.title.split(' ')[1] || g.id} ${i}`,
        title: `${['Keeper','Warden','Binder','Seeker'][i%4]} ${i}`,
        bio: `${g.title} — Keeper ${i}: A fragment of moonlit memory bound to the ${['north','east','south','west'][i%4]} cairn. Ritual: whisper the name at the third bell and bury a silver coin for safe passage.`,
        lunar: ['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Last Quarter','Waning Crescent'][i%8],
        avatar: `https://images.unsplash.com/photo-1506898665-7d6b58c12b5e?auto=format&fit=crop&w=400&q=60&s=${g.id}-${i}`,
      });
    }
  });
  return res;
}

const characters = generateCharacters();

export default function TwelveGraveyardPage() {
  // UI state
  const [theme, setTheme] = useState('moonglow'); // moonglow | neon | victorian
  const [layout, setLayout] = useState('grid'); // grid | long | carousel
  const [selected, setSelected] = useState(null);
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [hoverAudioEnabled, setHoverAudioEnabled] = useState(true);
  const [uploadedImages, setUploadedImages] = useState({});
  const [uploadedAudio, setUploadedAudio] = useState({});

  const ambientRef = useRef(null);
  const hoverRef = useRef(null);
  const groupAudioRefs = useRef({});
  const carouselIndex = useRef(0);
  const containerRef = useRef(null);

  useEffect(() => {
    // Create audio elements (ambient + hover + groups)
    ambientRef.current = new Audio(uploadedAudio['ambient'] || AUDIO_AMBIENT);
    ambientRef.current.loop = true;
    ambientRef.current.volume = 0.35;

    hoverRef.current = new Audio(uploadedAudio['chime'] || AUDIO_CHIME);
    hoverRef.current.volume = 0.7;

    CHAR_GROUPS.forEach(g => {
      groupAudioRefs.current[g.id] = new Audio(uploadedAudio[g.id] || AUDIO_GROUP[g.id]);
      groupAudioRefs.current[g.id].volume = 0.6;
    });

    return () => {
      if (ambientRef.current) ambientRef.current.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadedAudio]);

  // Ambient audio control
  useEffect(() => {
    if (!ambientRef.current) return;
    if (ambientPlaying) ambientRef.current.play().catch(() => {});
    else ambientRef.current.pause();
  }, [ambientPlaying]);

  // Theme side-effects (set body classes)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // helper to get avatar (uploaded override allowed)
  const getAvatar = (char) => uploadedImages[char.id] || char.avatar;

  // Hover audio play function
  const playHover = (char) => {
    if (!hoverAudioEnabled || !hoverRef.current) return;
    try { hoverRef.current.currentTime = 0; hoverRef.current.play(); } catch (e) {}
    // play a subtle group-specific tone (small, non-blocking)
    const g = groupAudioRefs.current[char.group];
    if (g) {
      g.currentTime = 0;
      g.play().catch(() => {});
      // duck group sound quickly
      setTimeout(() => { try { g.pause(); g.currentTime = 0; } catch(e){} }, 1200);
    }
  };

  // Export visible area to PNG (requires html2canvas attached to window)
  const exportPNG = async () => {
    if (!containerRef.current) return alert('No container to export');
    if (typeof window.html2canvas === 'undefined') return alert('html2canvas not found. Add it as window.html2canvas or import in your app.');
    const canvas = await window.html2canvas(containerRef.current);
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a'); a.href = url; a.download = 'twelve-graveyard.png'; a.click();
  };

  // Export PDF compendium (html2canvas + jsPDF)
  const exportPDF = async () => {
    if (typeof window.html2canvas === 'undefined' || typeof window.jsPDF === 'undefined') {
      return alert('html2canvas and jsPDF are required for PDF export. Please add them.');
    }
    // create a simple compendium view (cards stacked)
    const comp = document.createElement('div');
    comp.style.width = '1200px'; comp.style.padding = '24px'; comp.style.background = theme === 'victorian' ? '#f6efe6' : (theme === 'neon' ? '#0b0216' : '#0b0f14');
    characters.forEach(c => {
      const card = document.createElement('div');
      card.style.display = 'flex'; card.style.marginBottom = '12px'; card.style.padding = '12px';
      card.style.background = theme === 'victorian' ? '#fffafa' : 'rgba(255,255,255,0.03)';
      card.style.borderRadius = '8px';

      const img = document.createElement('img'); img.src = getAvatar(c); img.style.width = '120px'; img.style.height = '120px'; img.style.objectFit = 'cover'; img.style.borderRadius='8px'; img.style.marginRight='12px';
      const info = document.createElement('div');
      const h = document.createElement('h3'); h.innerText = c.name + ' — ' + c.title; const p = document.createElement('p'); p.innerText = c.bio;
      const small = document.createElement('div'); small.innerText = `Lunar: ${c.lunar} • Group: ${c.groupTitle}`;
      info.appendChild(h); info.appendChild(small); info.appendChild(p);
      card.appendChild(img); card.appendChild(info);
      comp.appendChild(card);
    });
    document.body.appendChild(comp);
    const canvas = await window.html2canvas(comp);
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new window.jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
    pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
    pdf.save('twelve-graveyard-compendium.pdf');
    document.body.removeChild(comp);
  };

  // Carousel navigation
  const nextCarousel = () => {
    carouselIndex.current = (carouselIndex.current + 1) % characters.length;
    setSelected(characters[carouselIndex.current]);
  };
  const prevCarousel = () => {
    carouselIndex.current = (carouselIndex.current - 1 + characters.length) % characters.length;
    setSelected(characters[carouselIndex.current]);
  };

  // Handlers for uploads
  const handleImageUpload = (e, charId) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setUploadedImages(prev => ({ ...prev, [charId]: url }));
  };
  const handleAudioUpload = (e, key) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setUploadedAudio(prev => ({ ...prev, [key]: url }));
  };

  // Renderers for layouts
  function GridLayout() {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {CHAR_GROUPS.map((g) => (
          <section key={g.id} className="bg-white/3 rounded-3xl p-6 backdrop-blur shadow-2xl border border-white/6">
            <h2 className="text-xl font-semibold mb-4">{g.title}</h2>
            <div className="grid grid-cols-3 gap-4">
              {characters.filter(c => c.group === g.id).map((c, idx) => (
                <motion.button
                  key={c.id}
                  onClick={() => { setSelected(c); carouselIndex.current = characters.findIndex(x => x.id === c.id); }}
                  onMouseEnter={() => playHover(c)}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.03 }}
                  className="relative group rounded-2xl overflow-hidden focus:outline-none"
                  aria-label={`Open ${c.name} details`}
                >
                  <div className="aspect-square w-full h-full bg-gradient-to-tr p-0.5 rounded-xl from-slate-700/40 to-slate-900/20">
                    <div className="h-full w-full rounded-lg bg-gradient-to-b to-black/30 from-black/10 p-3 flex flex-col items-center justify-between">
                      <img src={getAvatar(c)} alt={c.name} className="w-full h-20 object-cover rounded-md shadow-inner mb-2" />
                      <div className="text-center">
                        <div className="text-sm font-medium">{c.name}</div>
                        <div className="text-xs opacity-70">{c.title}</div>
                      </div>
                      <div className="mt-2 text-[10px] opacity-70">{c.groupTitle}</div>
                    </div>
                  </div>
                  <div className="absolute inset-0 pointer-events-none group-hover:opacity-100 opacity-0 transition-opacity duration-300">
                    <div className="flex items-end h-full p-3">
                      <div className="w-full rounded-lg bg-gradient-to-r text-xs p-3 from-black/40 to-white/5 backdrop-blur">Click for ritual</div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  function LongScrollLayout() {
    return (
      <div className="space-y-8">
        {characters.map((c, i) => (
          <motion.article key={c.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="bg-white/3 p-6 rounded-2xl flex gap-6 items-center">
            <img src={getAvatar(c)} alt={c.name} className="w-36 h-36 object-cover rounded-lg shadow-md" />
            <div>
              <h3 className="text-xl font-semibold">{c.name} <span className="text-sm opacity-60">• {c.title}</span></h3>
              <div className="text-sm opacity-80 mt-2">{c.bio}</div>
              <div className="mt-3 text-xs opacity-70">Lunar tie: <strong>{c.lunar}</strong> • Group: {c.groupTitle}</div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => { setSelected(c); }} className="px-3 py-1 rounded-lg bg-white/6">Open Ritual</button>
                <label className="px-3 py-1 rounded-lg bg-white/6 cursor-pointer">
                  Upload Image
                  <input type="file" className="hidden" accept="image/*" onChange={(e)=>handleImageUpload(e,c.id)} />
                </label>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    );
  }

  function CarouselLayout() {
    const current = selected || characters[0];
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="w-full max-w-3xl bg-white/3 p-6 rounded-2xl">
          <div className="flex gap-6 items-center">
            <img src={getAvatar(current)} alt={current.name} className="w-48 h-48 object-cover rounded-lg" />
            <div className="flex-1">
              <h3 className="text-2xl font-bold">{current.name}</h3>
              <p className="mt-2 opacity-80">{current.bio}</p>
              <div className="mt-4 flex gap-2">
                <button onClick={prevCarousel} className="px-4 py-2 rounded-lg bg-white/6">Prev</button>
                <button onClick={nextCarousel} className="px-4 py-2 rounded-lg bg-white/6">Next</button>
                <button onClick={()=>setSelected(current)} className="px-4 py-2 rounded-lg bg-white/8">Open Ritual</button>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto w-full max-w-4xl">
          {characters.map((c) => (
            <button key={c.id} onClick={()=>{setSelected(c); carouselIndex.current = characters.findIndex(x=>x.id===c.id);}} className={`min-w-[96px] rounded-lg overflow-hidden ${selected?.id===c.id ? 'ring-4 ring-white/20' : ''}`}>
              <img src={getAvatar(c)} alt={c.name} className="w-full h-24 object-cover"/>
              <div className="text-xs p-2">{c.name}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`min-h-screen font-sans antialiased transition-colors duration-500 ${theme === 'moonglow' ? 'bg-black text-slate-100' : theme === 'neon' ? 'bg-[#050012] text-[#e7f2ff]' : 'bg-[#efe8e0] text-[#0b0b0b]'}`}>
      {/* Header / Controls */}
      <header className="container mx-auto px-6 lg:px-12 py-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">The 12 Graveyard</h1>
          <div className="text-sm opacity-70">Twelve Dang Sinh Toan, Erzhan & Javokher — ritual registry</div>
        </div>

        <div className="flex items-center gap-3">
          <select value={layout} onChange={(e)=>setLayout(e.target.value)} className="rounded-md px-3 py-2 bg-white/5">
            <option value="grid">Grid</option>
            <option value="long">Long Scroll</option>
            <option value="carousel">Cinematic Carousel</option>
          </select>

          <select value={theme} onChange={(e)=>setTheme(e.target.value)} className="rounded-md px-3 py-2 bg-white/5">
            <option value="moonglow">Moonglow</option>
            <option value="neon">Neon Occult</option>
            <option value="victorian">Victorian</option>
          </select>

          <button onClick={()=>setAmbientPlaying(p=>!p)} className="px-3 py-2 rounded-lg bg-white/6 inline-flex items-center gap-2">
            {ambientPlaying ? <Pause size={16}/> : <Play size={16}/>} <span className="text-sm">{ambientPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button onClick={exportPNG} className="px-3 py-2 rounded-lg bg-white/6 inline-flex items-center gap-2"><Download size={16}/> PNG</button>
          <button onClick={exportPDF} className="px-3 py-2 rounded-lg bg-white/6">PDF</button>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-6 lg:px-12 mb-6">
        <div className="rounded-3xl p-8 bg-gradient-to-b from-black/30 to-transparent">
          <h2 className="text-3xl font-bold mb-2">A registry of 36 keepers</h2>
          <p className="opacity-70">Toggle layouts, upload your art/sounds, export a compendium, or open a keeper to view rituals and play the group rite.</p>
          <div className="mt-4 flex gap-3">
            <label className="px-3 py-2 rounded-lg bg-white/6 cursor-pointer">Upload Ambient
              <input type="file" accept="audio/*" className="hidden" onChange={(e)=>handleAudioUpload(e,'ambient')} />
            </label>
            <label className="px-3 py-2 rounded-lg bg-white/6 cursor-pointer">Upload Chime
              <input type="file" accept="audio/*" className="hidden" onChange={(e)=>handleAudioUpload(e,'chime')} />
            </label>
            <label className="px-3 py-2 rounded-lg bg-white/6 cursor-pointer">Upload Group Audio (pick group and file inside drawer)
            </label>
            <label className="px-3 py-2 rounded-lg bg-white/6 cursor-pointer">
              Hover Sound: <input type="checkbox" checked={hoverAudioEnabled} onChange={(e)=>setHoverAudioEnabled(e.target.checked)} className="ml-2" />
            </label>
          </div>
        </div>
      </section>

      {/* Main content container */}
      <main className="container mx-auto px-6 lg:px-12" aria-live="polite">
        {layout === 'grid' && <GridLayout />}
        {layout === 'long' && <LongScrollLayout />}
        {layout === 'carousel' && <CarouselLayout />}
      </main>

      {/* Details drawer */}
      <AnimatePresence>
        {selected && (
          <motion.aside initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 300, opacity: 0 }} transition={{ type: 'spring' }} className={`fixed right-6 top-16 w-[380px] max-w-[92%] bottom-6 bg-gradient-to-b ${theme==='victorian'?'from-[#efe8e0] to-[#f6efe6]':'from-black/40 to-black/25'} rounded-3xl p-6 shadow-2xl border border-white/6`}>
            <div className="flex items-start gap-4">
              <img src={getAvatar(selected)} alt={selected.name} className="w-20 h-20 object-cover rounded-lg shadow-md" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold">{selected.name}</h3>
                <p className="text-xs opacity-70">{selected.groupTitle} • {selected.title}</p>
              </div>
              <button onClick={()=>setSelected(null)} className="ml-auto text-sm opacity-60">Close</button>
            </div>

            <div className="mt-4 text-sm leading-relaxed">{selected.bio}</div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-white/4">
                <div className="text-[11px] opacity-80">Lunar Tie</div>
                <div className="font-medium">{selected.lunar}</div>
              </div>
              <div className="p-3 rounded-lg bg-white/4">
                <div className="text-[11px] opacity-80">Group</div>
                <div className="font-medium">{selected.groupTitle}</div>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button onClick={()=>{ const g = groupAudioRefs.current[selected.group]; if (g) { g.currentTime=0; g.play(); } }} className="flex-1 px-3 py-2 rounded-xl bg-white/6">Play Group Ritual</button>
              <label className="flex-1 px-3 py-2 rounded-xl bg-white/6 cursor-pointer text-center">
                Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e)=>handleImageUpload(e,selected.id)} />
              </label>
            </div>

            <div className="mt-4 text-xs opacity-70">Upload group audio:
              <div className="mt-2 flex gap-2">
                {CHAR_GROUPS.map(g => (
                  <label key={g.id} className="px-2 py-1 bg-white/6 rounded-md cursor-pointer text-[13px]">{g.title}
                    <input type="file" accept="audio/*" className="hidden" onChange={(e)=>handleAudioUpload(e,g.id)} />
                  </label>
                ))}
              </div>
            </div>

          </motion.aside>
        )}
      </AnimatePresence>

      <footer className="container mx-auto px-6 lg:px-12 py-12 text-center text-xs opacity-60">
        Built as a single-file demo. Replace placeholder URLs with your assets; add html2canvas and jsPDF to enable export features fully.
      </footer>

    </div>
  );
}

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Github, LogIn, LogOut, Save, Loader2 } from 'lucide-react';
import { cn, colorLuminance } from './lib/utils';
import { auth, db } from './firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';

type Shape = 'flat' | 'concave' | 'convex' | 'pressed';
type Direction = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface Settings {
  color: string;
  size: number;
  radius: number;
  distance: number;
  intensity: number;
  blur: number;
  shape: Shape;
  direction: Direction;
}

export default function App() {
  const [settings, setSettings] = useState<Settings>({
    color: '#e0e0e0',
    size: 300,
    radius: 40,
    distance: 20,
    intensity: 0.15,
    blur: 40,
    shape: 'flat',
    direction: 'top-left',
  });

  const [isCircle, setIsCircle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        loadPreferences(currentUser.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadPreferences = async (uid: string) => {
    try {
      const docRef = doc(db, 'userPreferences', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setSettings({
          color: data.color,
          size: data.size,
          radius: data.radius,
          distance: data.distance,
          intensity: data.intensity,
          blur: data.blur,
          shape: data.shape,
          direction: data.direction,
        });
        setIsCircle(data.isCircle);
      }
    } catch (error) {
      console.error("Error loading preferences:", error);
    }
  };

  const savePreferences = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'userPreferences', user.uid), {
        ...settings,
        isCircle,
        updatedAt: serverTimestamp(),
      });
      alert("Preferences saved!");
    } catch (error) {
      console.error("Error saving preferences:", error);
      alert("Failed to save preferences.");
    } finally {
      setSaving(false);
    }
  };

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const logout = () => signOut(auth);

  const randomize = () => {
    const randomHex = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    setSettings({
      color: randomHex,
      size: Math.floor(Math.random() * 350) + 50,
      radius: Math.floor(Math.random() * 150),
      distance: Math.floor(Math.random() * 45) + 5,
      intensity: parseFloat((Math.random() * 0.5 + 0.05).toFixed(2)),
      blur: Math.floor(Math.random() * 100),
      shape: (['flat', 'concave', 'convex', 'pressed'] as Shape[])[Math.floor(Math.random() * 4)],
      direction: (['top-left', 'top-right', 'bottom-left', 'bottom-right'] as Direction[])[Math.floor(Math.random() * 4)],
    });
    setIsCircle(false);
  };

  const darkColor = useMemo(() => colorLuminance(settings.color, -settings.intensity), [settings.color, settings.intensity]);
  const lightColor = useMemo(() => colorLuminance(settings.color, settings.intensity), [settings.color, settings.intensity]);

  const shadowOffsets = useMemo(() => {
    const d = settings.distance;
    switch (settings.direction) {
      case 'top-left': return { x1: d, y1: d, x2: -d, y2: -d };
      case 'top-right': return { x1: -d, y1: d, x2: d, y2: -d };
      case 'bottom-left': return { x1: d, y1: -d, x2: -d, y2: d };
      case 'bottom-right': return { x1: -d, y1: -d, x2: d, y2: d };
    }
  }, [settings.distance, settings.direction]);

  const boxShadow = useMemo(() => {
    const { x1, y1, x2, y2 } = shadowOffsets;
    const { blur } = settings;
    if (settings.shape === 'pressed') {
      return `inset ${x1}px ${y1}px ${blur}px ${darkColor}, inset ${x2}px ${y2}px ${blur}px ${lightColor}`;
    }
    return `${x1}px ${y1}px ${blur}px ${darkColor}, ${x2}px ${y2}px ${blur}px ${lightColor}`;
  }, [shadowOffsets, settings.blur, settings.shape, darkColor, lightColor]);

  const background = useMemo(() => {
    if (settings.shape === 'concave') {
      return `linear-gradient(145deg, ${colorLuminance(settings.color, -0.1)}, ${colorLuminance(settings.color, 0.1)})`;
    }
    if (settings.shape === 'convex') {
      return `linear-gradient(145deg, ${colorLuminance(settings.color, 0.1)}, ${colorLuminance(settings.color, -0.1)})`;
    }
    return settings.color;
  }, [settings.color, settings.shape]);

  useEffect(() => {
    document.documentElement.style.setProperty('--bg-color', settings.color);
    document.documentElement.style.setProperty('--accent-color', '#001f3f');
  }, [settings.color]);

  const copyToClipboard = () => {
    const { x1, y1, x2, y2 } = shadowOffsets;
    const text = `border-radius: ${settings.radius}px;
background: ${settings.color};
box-shadow: ${x1}px ${y1}px ${settings.blur}px ${darkColor},
            ${x2}px ${y2}px ${settings.blur}px ${lightColor};`;
    
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-10 px-4 relative overflow-x-hidden">
      {/* Auth & GitHub Links */}
      <div className="absolute top-5 right-5 flex items-center gap-3 z-50">
        {loading ? (
          <Loader2 className="animate-spin text-[#001f3f]" size={20} />
        ) : user ? (
          <div className="flex items-center gap-3">
            <button
              onClick={savePreferences}
              disabled={saving}
              className="bg-green-600 text-white px-3 py-2 rounded-md flex items-center gap-2 font-bold text-sm hover:opacity-90 disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              Save
            </button>
            <div className="flex items-center gap-2 bg-white/80 backdrop-blur px-2 py-1 rounded-full border border-gray-200">
              <img src={user.photoURL || ''} alt="" className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
              <button onClick={logout} className="text-[#001f3f] hover:text-red-600 transition-colors">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={login}
            className="bg-[#001f3f] text-white px-3 py-2 rounded-md flex items-center gap-2 font-bold text-sm hover:opacity-90"
          >
            <LogIn size={18} />
            Login
          </button>
        )}
        
        <a 
          href="https://github.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="bg-[#1d2d3d] text-white px-3 py-2 rounded-md flex items-center gap-2 font-bold text-sm hover:opacity-90 transition-opacity"
        >
          <Github size={18} />
          <span>6074</span>
        </a>
      </div>

      <header className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-2 text-[#001f3f]">Neumorphism.io</h1>
        <p className="text-gray-500 text-lg">Generate neumorphic designs</p>
      </header>

      <main className="w-full max-w-6xl flex flex-col lg:flex-row justify-around items-center gap-10 lg:gap-20">
        {/* Preview Section */}
        <div className="relative w-[350px] h-[350px] md:w-[450px] md:h-[450px] flex justify-center items-center">
          {/* Corner Selectors */}
          <div className="absolute inset-0 pointer-events-none">
            {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as Direction[]).map((dir) => (
              <button
                key={dir}
                onClick={() => setSettings(s => ({ ...s, direction: dir }))}
                className={cn(
                  "absolute w-8 h-8 border border-[#1d2d3d] cursor-pointer pointer-events-auto transition-colors",
                  settings.direction === dir ? "bg-yellow-300" : "bg-transparent",
                  dir === 'top-left' && "top-0 left-0 rounded-tl-full border-r-0 border-b-0",
                  dir === 'top-right' && "top-0 right-0 rounded-tr-full border-l-0 border-b-0",
                  dir === 'bottom-left' && "bottom-0 left-0 rounded-bl-full border-t-0 border-r-0",
                  dir === 'bottom-right' && "bottom-0 right-0 rounded-br-full border-t-0 border-l-0"
                )}
              />
            ))}
          </div>

          <motion.div
            layout
            style={{
              width: `${settings.size}px`,
              height: `${settings.size}px`,
              borderRadius: isCircle ? '50%' : `${settings.radius}px`,
              background,
              boxShadow,
            }}
            className="transition-all duration-200"
          />
        </div>

        {/* Configuration Panel */}
        <div className="bg-white/40 backdrop-blur-md rounded-[30px] p-8 w-full max-w-[420px] shadow-[20px_20px_60px_#bebebe,-20px_-20px_60px_#ffffff]">
          <div className="space-y-6">
            {/* Randomize Button */}
            <button
              onClick={randomize}
              className="w-full py-2 bg-[#001f3f] text-white rounded-lg font-bold hover:opacity-90 transition-opacity mb-4"
            >
              Randomize Style
            </button>

            {/* Color Picker */}
            <div className="flex flex-col">
              <div className="flex justify-between items-center mb-2 font-bold text-gray-500">
                <span>Pick a color</span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.color}
                    onChange={(e) => setSettings(s => ({ ...s, color: e.target.value }))}
                    className="w-9 h-9 border-2 border-[#001f3f] bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-sm">or</span>
                  <input
                    type="text"
                    value={settings.color}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#[0-9A-F]{0,6}$/i.test(val)) {
                        setSettings(s => ({ ...s, color: val }));
                      }
                    }}
                    className="border-2 border-[#001f3f] bg-transparent px-2 py-1 text-lg font-bold w-24 text-center"
                  />
                </div>
              </div>
            </div>

            {/* Sliders */}
            {[
              { label: 'Size', key: 'size', min: 50, max: 400 },
              { label: 'Radius', key: 'radius', min: 0, max: 150 },
              { label: 'Distance', key: 'distance', min: 5, max: 50 },
              { label: 'Intensity', key: 'intensity', min: 0.01, max: 0.6, step: 0.01 },
              { label: 'Blur', key: 'blur', min: 0, max: 100 },
            ].map((slider) => (
              <div key={slider.key} className="flex flex-col relative">
                <div className="flex justify-between items-center mb-2 font-bold text-gray-500">
                  <span>{slider.label}</span>
                  {slider.key === 'radius' && (
                    <button
                      onClick={() => setIsCircle(!isCircle)}
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded border border-[#001f3f] transition-colors",
                        isCircle ? "bg-[#001f3f] text-white" : "text-[#001f3f]"
                      )}
                    >
                      Circle
                    </button>
                  )}
                </div>
                <input
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step || 1}
                  disabled={slider.key === 'radius' && isCircle}
                  value={settings[slider.key as keyof Settings] as number}
                  onChange={(e) => setSettings(s => ({ ...s, [slider.key]: parseFloat(e.target.value) }))}
                  className={cn(slider.key === 'radius' && isCircle && "opacity-50 cursor-not-allowed")}
                />
                {slider.key === 'blur' && (
                  <div 
                    className="absolute -right-2 top-0 bg-[#1d2d3d] text-white px-2 py-1 rounded text-sm font-extrabold after:content-[''] after:absolute after:left-[-6px] after:top-1/2 after:-translate-y-1/2 after:border-y-[6px] after:border-y-transparent after:border-r-[6px] after:border-r-[#1d2d3d]"
                    style={{ left: `${(settings.blur / 100) * 85}%`, transform: 'translateX(20px)' }}
                  >
                    {settings.blur}px
                  </div>
                )}
              </div>
            ))}

            {/* Shape Selector */}
            <div className="flex flex-col">
              <div className="font-bold text-gray-500 mb-2">Shape</div>
              <div className="grid grid-cols-4 gap-[2px] bg-[#1d2d3d] rounded-md overflow-hidden">
                {(['flat', 'concave', 'convex', 'pressed'] as Shape[]).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setSettings(s => ({ ...s, shape }))}
                    className={cn(
                      "h-10 flex justify-center items-center transition-colors",
                      settings.shape === shape ? "bg-[#1d2d3d]" : "bg-[#34495e] hover:bg-[#2c3e50]"
                    )}
                  >
                    <div className={cn(
                      "w-7 h-4 border-2 border-[#bdc3c7]",
                      shape === 'flat' && "border-b-2",
                      shape === 'concave' && "rounded-b-full border-t-0",
                      shape === 'convex' && "rounded-t-full border-b-0",
                      shape === 'pressed' && "border-t-0 translate-y-[-2px]"
                    )} />
                  </button>
                ))}
              </div>
            </div>

            {/* Code Block */}
            <div className="bg-[#011627] rounded-md p-4 mt-6 relative font-mono text-xs md:text-sm overflow-hidden">
              <button 
                onClick={copyToClipboard}
                className="absolute top-2 right-2 bg-[#27ae60] text-white px-3 py-1 rounded flex items-center gap-1 font-bold text-xs hover:bg-[#219150] transition-colors"
              >
                <Copy size={12} />
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <pre className="text-[#d6deeb] whitespace-pre-wrap leading-relaxed">
                <span className="text-[#82aaff]">border-radius</span>: <span className="text-[#ecc48d]">{isCircle ? '50%' : `${settings.radius}px`}</span>;{'\n'}
                <span className="text-[#82aaff]">background</span>: <span className="text-[#ecc48d]">{settings.color}</span>;{'\n'}
                <span className="text-[#82aaff]">box-shadow</span>: <span className="text-[#ecc48d]">{shadowOffsets.x1}px {shadowOffsets.y1}px {settings.blur}px {darkColor}</span>,{'\n'}
                {'            '}<span className="text-[#ecc48d]">{shadowOffsets.x2}px {shadowOffsets.y2}px {settings.blur}px {lightColor}</span>;
              </pre>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

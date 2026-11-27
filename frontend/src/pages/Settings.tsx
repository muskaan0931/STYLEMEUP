import { useState } from 'react';
import { useApp } from '@/store';
import { userProfile } from '@/data';
import { Style, Occasion, ALL_STYLES, ALL_OCCASIONS, COLOR_SWATCHES } from '@/types';
import { SectionHeading } from '@/components/ui';
import {
  User,
  Palette,
  Calendar,
  Cloud,
  Lock,
  Bell,
  Database,
  Check,
  X,
  Save,
} from 'lucide-react';

export default function Settings() {
  const { pushToast } = useApp();
  const [name, setName] = useState(userProfile.name);
  const [email, setEmail] = useState(userProfile.email);
  const [styles, setStyles] = useState<Style[]>(userProfile.preferredStyles);
  const [colors, setColors] = useState<string[]>(userProfile.favoriteColors);
  const [occasions, setOccasions] = useState<Occasion[]>(userProfile.occasions);
  const [climate, setClimate] = useState(userProfile.climate);
  const [privacy, setPrivacy] = useState(userProfile.wardrobePrivacy);
  const [notifs, setNotifs] = useState(userProfile.notifications);

  const colorOptions = Object.keys(COLOR_SWATCHES);

  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const save = () => {
    pushToast('Settings saved', 'success');
  };

  const reset = () => {
    setName(userProfile.name);
    setEmail(userProfile.email);
    setStyles(userProfile.preferredStyles);
    setColors(userProfile.favoriteColors);
    setOccasions(userProfile.occasions);
    setClimate(userProfile.climate);
    setPrivacy(userProfile.wardrobePrivacy);
    setNotifs(userProfile.notifications);
    pushToast('Changes discarded', 'info');
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl">
      <SectionHeading title="Settings" subtitle="Personalize your wardrobe intelligence experience." />

      {/* Profile */}
      <SettingsCard icon={User} title="Profile Details">
        <div className="flex items-center gap-4 mb-5">
          <img src={userProfile.avatar} alt="" className="w-16 h-16 rounded-full object-cover ring-2 ring-white shadow-soft" />
          <div>
            <div className="text-sm font-semibold text-charcoal-700">{userProfile.name}</div>
            <div className="text-xs text-taupe-400">Member since {userProfile.joined}</div>
            <button onClick={() => pushToast('Photo upload (prototype)', 'info')} className="text-xs text-accent-600 hover:text-accent-700 mt-1">
              Change photo
            </button>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="label">Full Name</div>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
          </div>
          <div>
            <div className="label">Email</div>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
          </div>
        </div>
      </SettingsCard>

      {/* Preferred Styles */}
      <SettingsCard icon={Palette} title="Preferred Styles">
        <p className="text-sm text-taupe-400 mb-3">We'll prioritize these when recommending outfits.</p>
        <div className="flex flex-wrap gap-2">
          {ALL_STYLES.map((s) => (
            <button
              key={s}
              onClick={() => toggle(styles, s, setStyles)}
              className={styles.includes(s) ? 'chip-active' : 'chip-default'}
            >
              {styles.includes(s) && <Check className="w-3 h-3" />}
              {s}
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Favorite Colors */}
      <SettingsCard icon={Palette} title="Favorite Colors">
        <p className="text-sm text-taupe-400 mb-3">Colors you love — we'll lean toward these in recommendations.</p>
        <div className="flex flex-wrap gap-2 items-center">
          {colorOptions.map((c) => {
            const active = colors.includes(c);
            return (
              <button
                key={c}
                onClick={() => toggle(colors, c, setColors)}
                className={`flex items-center gap-1.5 chip transition-all ${active ? 'chip-active' : 'chip-default'}`}
              >
                <span className="w-3.5 h-3.5 rounded-full border border-taupe-100" style={{ backgroundColor: COLOR_SWATCHES[c] }} />
                {c}
              </button>
            );
          })}
        </div>
      </SettingsCard>

      {/* Occasions */}
      <SettingsCard icon={Calendar} title="Common Occasions">
        <p className="text-sm text-taupe-400 mb-3">The occasions you dress for most often.</p>
        <div className="flex flex-wrap gap-2">
          {ALL_OCCASIONS.map((o) => (
            <button
              key={o}
              onClick={() => toggle(occasions, o, setOccasions)}
              className={occasions.includes(o) ? 'chip-active' : 'chip-default'}
            >
              {occasions.includes(o) && <Check className="w-3 h-3" />}
              {o}
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Climate */}
      <SettingsCard icon={Cloud} title="Climate & Season Preferences">
        <div className="label">Your Climate</div>
        <select value={climate} onChange={(e) => setClimate(e.target.value)} className="input">
          <option>Temperate — four distinct seasons</option>
          <option>Tropical — warm year-round</option>
          <option>Continental — cold winters, warm summers</option>
          <option>Mediterranean — mild wet winters, dry summers</option>
          <option>Arid — hot and dry</option>
        </select>
      </SettingsCard>

      {/* Privacy */}
      <SettingsCard icon={Lock} title="Wardrobe Privacy">
        <p className="text-sm text-taupe-400 mb-3">Control who can see your wardrobe.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {(['Private', 'Friends', 'Public'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPrivacy(p)}
              className={`card p-4 text-left transition-all ${privacy === p ? 'ring-2 ring-accent-400 border-accent-200' : 'hover:shadow-card'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-charcoal-700">{p}</span>
                {privacy === p && <Check className="w-4 h-4 text-accent-500" />}
              </div>
              <p className="text-xs text-taupe-400">
                {p === 'Private' ? 'Only you can view your wardrobe.' : p === 'Friends' ? 'Approved friends can view.' : 'Anyone with the link can view.'}
              </p>
            </button>
          ))}
        </div>
      </SettingsCard>

      {/* Notifications */}
      <SettingsCard icon={Bell} title="Notification Preferences">
        <div className="space-y-1">
          {[
            { key: 'weeklyDigest' as const, label: 'Weekly wardrobe digest', desc: 'A summary of your wardrobe activity every week.' },
            { key: 'gapAlerts' as const, label: 'Wardrobe gap alerts', desc: 'Get notified when a new gap is detected.' },
            { key: 'outfitIdeas' as const, label: 'Outfit ideas', desc: 'Occasional outfit inspiration from your closet.' },
          ].map((n) => (
            <div className="flex items-center justify-between p-3 rounded-xl2 hover:bg-ivory-200/50 transition-colors">
              <div className="flex-1 pr-4">
                <div className="text-sm font-medium text-charcoal-700">{n.label}</div>
                <div className="text-xs text-taupe-400 mt-0.5">{n.desc}</div>
              </div>
              <Toggle on={notifs[n.key]} onToggle={() => setNotifs({ ...notifs, [n.key]: !notifs[n.key] })} />
            </div>
          ))}
        </div>
      </SettingsCard>

      {/* Account / Data */}
      <SettingsCard icon={Database} title="Account & Data Management">
        <div className="space-y-3">
          <button onClick={() => pushToast('Export started (prototype)', 'info')} className="w-full card p-4 text-left hover:shadow-card transition-all flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-charcoal-700">Export my wardrobe data</div>
              <div className="text-xs text-taupe-400 mt-0.5">Download all your items, outfits, and insights.</div>
            </div>
            <span className="btn-secondary btn-sm">Export</span>
          </button>
          <button onClick={() => pushToast('This is a prototype action', 'info')} className="w-full card p-4 text-left hover:shadow-card transition-all flex items-center justify-between border-error-500/20">
            <div>
              <div className="text-sm font-medium text-error-600">Delete account</div>
              <div className="text-xs text-taupe-400 mt-0.5">Permanently remove your account and wardrobe data.</div>
            </div>
            <span className="btn-ghost btn-sm text-error-600 hover:bg-error-500/5">Delete</span>
          </button>
        </div>
      </SettingsCard>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 sticky bottom-4 bg-ivory-100/90 backdrop-blur p-3 rounded-xl2 border border-taupe-100/70">
        <button onClick={reset} className="btn-ghost">
          <X className="w-4 h-4" /> Cancel
        </button>
        <button onClick={save} className="btn-accent">
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </div>
    </div>
  );
}

function SettingsCard({ icon: Icon, title, children }: { icon: typeof User; title: string; children: React.ReactNode }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-9 h-9 rounded-xl2 bg-ivory-200 flex items-center justify-center">
          <Icon className="w-4 h-4 text-charcoal-600" />
        </div>
        <h3 className="font-serif text-lg font-semibold text-charcoal-700">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${on ? 'bg-sage-500' : 'bg-ivory-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-soft transition-transform duration-200 ${on ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}
